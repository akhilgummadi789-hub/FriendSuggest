import json
import re
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from app.optimized import recommend_optimized
from app.recommendations import get_mutual_friends
from database import initialize_database, load_graph, save_coorder


class CoOrderRequest(BaseModel):
    user_id: int = Field(gt=0)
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
        "https://friend-suggest-git-feat-hostel-order-light-ui-avengers-bac1.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

initialize_database()
social = load_graph()


@app.get("/")
def home():
    return {"message": "FriendSuggest API is running", "version": app.version}


@app.get("/recommendations/{user_id}")
def get_recommendations(user_id: int):
    if user_id not in social.graph:
        raise HTTPException(status_code=404, detail="User not found")

    results = recommend_optimized(social, user_id)
    recommendations = []
    for candidate, mutual_count in results:
        mutual_friends = get_mutual_friends(social, user_id, candidate)
        recommendations.append({
            "user_id": candidate,
            "mutual_count": mutual_count,
            "mutual_friends": mutual_friends
        })

    return {"user_id": user_id, "recommendations": recommendations}


@app.get("/users")
def get_users():
    return {"users": sorted(social.graph.keys())}


@app.get("/users/{user_id}/friends")
def get_user_friends(user_id: int):
    if user_id not in social.graph:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user_id": user_id, "friends": sorted(social.get_friends(user_id))}


@app.post("/coorders/complete")
def complete_coorder(request: CoOrderRequest):
    participants = [request.user_id, *request.participant_ids]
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
            social.add_friendship(request.user_id, participant_id)

    return {
        "message": "Co-order completed and friendships created" if created else "Co-order already processed",
        "order_id": request.order_id,
        "user_id": request.user_id,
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
