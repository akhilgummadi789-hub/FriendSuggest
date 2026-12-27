import json
import os
import re
import secrets
import hmac
from pathlib import Path

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from app.optimized import recommend_optimized
from app.demo import build_demo_graph
from app.recommendations import get_mutual_friends
from database import initialize_database, load_graph, save_coorder
from app.auth import require_auth
from app.accounts import create_or_get_account, get_account, get_registered_students, create_invitation


class CoOrderRequest(BaseModel):
    participant_ids: list[int] = Field(min_length=1, max_length=20)
    order_id: str = Field(min_length=8, max_length=80)

    @field_validator("order_id")
    @classmethod
    def validate_order_id(cls, value):
        if not re.fullmatch(r"[A-Za-z0-9_-]+", value):
            raise ValueError("order_id may contain only letters, numbers, hyphens, and underscores")
        return value

    @field_validator("participant_ids")
    @classmethod
    def validate_unique_participants(cls, value):
        if len(value) != len(set(value)):
            raise ValueError("participant_ids must not contain duplicates")
        return value


app = FastAPI(
    title="FriendSuggest API",
    description="A social graph-based friend recommendation system",
    version="1.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://friend-suggest-psi.vercel.app",
        "https://friend-suggest-git-feat-neon-auth-foundation-avengers-bac1.vercel.app",
    ],
    # Vercel generates a unique hostname for each preview deployment.
    allow_origin_regex=r"https://friend-suggest-[a-z0-9-]+-avengers-bac1\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

initialize_database()
social = load_graph()
demo_social = build_demo_graph()


@app.get("/")
def home():
    return {"message": "FriendSuggest API is running", "version": app.version}


class ProfileBootstrapRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=60)
    invitation_code: str = Field(min_length=8, max_length=100)


def current_account(claims: dict = Depends(require_auth)):
    account = get_account(claims["sub"])
    if not account:
        raise HTTPException(status_code=403, detail="Complete your invited campus profile first")
    return account


@app.post("/admin/invitations")
def issue_invitation(x_admin_secret: str | None = Header(default=None)):
    """Issue a one-time invitation. Protect this endpoint with an out-of-band admin secret."""
    configured_secret = os.getenv("ADMIN_INVITE_SECRET", "")
    if not configured_secret:
        raise HTTPException(status_code=503, detail="Invitation administration is not configured")
    if not x_admin_secret or not hmac.compare_digest(x_admin_secret, configured_secret):
        raise HTTPException(status_code=403, detail="Admin access denied")
    return {"invitation_code": create_invitation(), "uses": 1}


@app.get("/me")
def get_me(account: dict = Depends(current_account)):
    return account


@app.post("/me/profile")
def bootstrap_profile(request: ProfileBootstrapRequest, claims: dict = Depends(require_auth)):
    try:
        account = create_or_get_account(claims["sub"], request.display_name, request.invitation_code)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    social.add_user(account["user_id"])
    return account


@app.get("/demo/users")
def get_demo_users():
    """Public synthetic/demo graph IDs for the assignment walkthrough."""
    return {"users": sorted(demo_social.graph.keys())}


@app.get("/demo/recommendations/{user_id}")
def get_demo_recommendations(user_id: int):
    """Run the real two-hop recommender against a demo graph user."""
    if user_id not in demo_social.graph:
        raise HTTPException(status_code=404, detail="Demo user not found")
    results = recommend_optimized(demo_social, user_id)
    return {
        "user_id": user_id,
        "algorithm": "two-hop BFS + mutual-friend count",
        "recommendations": [
            {"user_id": candidate, "mutual_count": mutual_count}
            for candidate, mutual_count in results
        ],
    }


@app.get("/recommendations/me")
def get_my_recommendations(account: dict = Depends(current_account)):
    user_id = account["user_id"]
    # Only recommend real registered app accounts. The graph also contains
    # seeded algorithm-demo users, which must never appear as campus students.
    registered = get_registered_students(user_id)
    profiles_by_id = {student["user_id"]: student["display_name"] for student in registered}
    results = recommend_optimized(social, user_id)
    recommendations = []
    for candidate, mutual_count in results:
        if candidate == user_id or candidate not in profiles_by_id:
            continue
        mutual_friends = [
            profiles_by_id[friend_id]
            for friend_id in get_mutual_friends(social, user_id, candidate)
            if friend_id in profiles_by_id
        ]
        recommendations.append({
            "user_id": candidate,
            "display_name": profiles_by_id[candidate],
            "mutual_count": len(mutual_friends),
            "mutual_friends": mutual_friends,
            "recommendation_type": "mutual_friends",
        })
    return {"user_id": user_id, "recommendations": recommendations}


@app.get("/users")
def get_users(account: dict = Depends(current_account)):
    return {"users": sorted(social.graph.keys())}


@app.get("/users/me/friends")
def get_my_friends(account: dict = Depends(current_account)):
    user_id = account["user_id"]
    return {"user_id": user_id, "friends": sorted(social.get_friends(user_id))}


@app.post("/coorders/complete")
def complete_coorder(request: CoOrderRequest, account: dict = Depends(current_account)):
    actor_id = account["user_id"]
    participants = [actor_id, *request.participant_ids]
    if len(participants) != len(set(participants)):
        raise HTTPException(status_code=400, detail="The current user cannot also appear in participant_ids")
    missing = sorted(set(participants) - social.graph.keys())
    if missing:
        raise HTTPException(status_code=404, detail={"message": "One or more users do not exist", "user_ids": missing})
    try:
        created = save_coorder(request.order_id, participants)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    if created:
        for participant_id in request.participant_ids:
            social.add_friendship(actor_id, participant_id)
    return {
        "message": "Co-order completed and friendships created" if created else "Co-order already processed",
        "order_id": request.order_id,
        "user_id": actor_id,
        "participant_ids": request.participant_ids,
        "already_processed": not created,
    }


@app.get("/benchmark")
def get_benchmark_results():
    benchmark_file = Path(__file__).parent.parent / "benchmark_results.json"
    if not benchmark_file.exists():
        raise HTTPException(status_code=404, detail="Benchmark results not found")
    with open(benchmark_file, "r", encoding="utf-8") as file:
        results = json.load(file)
    return {"datasets": results}
