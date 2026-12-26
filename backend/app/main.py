
import json
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.graph import SocialGraph
from app.optimized import recommend_optimized
from app.recommendations import get_mutual_friends


class CoOrderRequest(BaseModel):
    user_a: int
    user_b: int
    order_id: str


app = FastAPI(
    title="FriendSuggest API",
    description="A social graph-based recommendation system",
    version="1.0.0"
)

# Allow the local React/Vite frontend to access this API.
app.add_middleware(
    CORSMiddleware,
   allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://friend-suggest-psi.vercel.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create our graph
social = SocialGraph()

# Add sample friendships
social.add_friendship(1, 2)
social.add_friendship(1, 3)
social.add_friendship(2, 4)
social.add_friendship(3, 4)
social.add_friendship(2, 5)
social.add_friendship(3, 5)
social.add_friendship(2, 6)
social.add_friendship(3, 6)


@app.get("/")
def home():
    return {"message": "FriendSuggest API is running"}


@app.get("/recommendations/{user_id}")
def get_recommendations(user_id: int):
    if user_id not in social.graph:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    results = recommend_optimized(social, user_id)
    recommendations = []

    for candidate, mutual_count in results:
        mutual_friends = get_mutual_friends(
            social, user_id, candidate
        )

        recommendations.append({
            "user_id": candidate,
            "mutual_count": mutual_count,
            "mutual_friends": mutual_friends
        })

    return {
        "user_id": user_id,
        "recommendations": recommendations
    }


@app.get("/users")
def get_users():
    return {
        "users": sorted(social.graph.keys())
    }


@app.get("/users/{user_id}/friends")
def get_user_friends(user_id: int):
    if user_id not in social.graph:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    friends = sorted(social.get_friends(user_id))

    return {
        "user_id": user_id,
        "friends": friends
    }


@app.post("/coorders/complete")
def complete_coorder(request: CoOrderRequest):
    user_a = request.user_a
    user_b = request.user_b

    if user_a not in social.graph or user_b not in social.graph:
        raise HTTPException(
            status_code=404,
            detail="One or both users do not exist"
        )

    if user_a == user_b:
        raise HTTPException(
            status_code=400,
            detail="A user cannot be friends with themselves"
        )

    if user_b in social.get_friends(user_a):
        return {
            "message": "Users are already friends",
            "user_a": user_a,
            "user_b": user_b
        }

    social.add_friendship(user_a, user_b)

    return {
        "message": "Co-order completed and friendship created",
        "order_id": request.order_id,
        "user_a": user_a,
        "user_b": user_b
    }


@app.get("/benchmark")
def get_benchmark_results():
    benchmark_file = (
        Path(__file__).parent.parent / "benchmark_results.json"
    )

    if not benchmark_file.exists():
        raise HTTPException(
            status_code=404,
            detail="Benchmark results not found"
        )

    with open(benchmark_file, "r") as file:
        results = json.load(file)

    return {
        "datasets": results
    }
