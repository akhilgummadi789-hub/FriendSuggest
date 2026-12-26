
import tracemalloc
import random
import time
import statistics

from app.graph import SocialGraph
from app.naive import recommend_naive
from app.optimized import recommend_optimized


def measure_peak_memory(func, social, target_user):
    """Measure peak additional Python memory used by an algorithm."""

    tracemalloc.start()

    try:
        result = func(social, target_user)
        current, peak = tracemalloc.get_traced_memory()
    finally:
        tracemalloc.stop()

    return result, peak / 1024


def generate_graph(num_users, num_edges, seed=42):
    """Generate a random undirected social graph."""

    random.seed(seed)

    social = SocialGraph()

    for user_id in range(1, num_users + 1):
        social.add_user(user_id)

    edges_added = 0

    while edges_added < num_edges:
        user_a, user_b = random.sample(
            range(1, num_users + 1), 2
        )

        if user_b not in social.get_friends(user_a):
            social.add_friendship(user_a, user_b)
            edges_added += 1

    return social


def benchmark_target(social, target_user):
    """Measure execution time, operation counts, and peak memory."""

    # Measure execution time without statistics overhead
    start = time.perf_counter()
    naive_result = recommend_naive(social, target_user)
    naive_time = time.perf_counter() - start

    start = time.perf_counter()
    optimized_result = recommend_optimized(social, target_user)
    optimized_time = time.perf_counter() - start

    # Collect operation statistics separately
    naive_stats = {}
    optimized_stats = {}

    recommend_naive(social, target_user, naive_stats)
    recommend_optimized(social, target_user, optimized_stats)

    # Measure peak additional memory separately
    _, naive_memory_kb = measure_peak_memory(
        recommend_naive, social, target_user
    )

    _, optimized_memory_kb = measure_peak_memory(
        recommend_optimized, social, target_user
    )

    return {
        "target_user": target_user,

        "naive_time_ms": naive_time * 1000,
        "optimized_time_ms": optimized_time * 1000,

        "naive_users_examined": naive_stats["users_examined"],
        "optimized_entries_examined": optimized_stats["users_examined"],

        "naive_friendship_checks": naive_stats["friendship_checks"],
        "optimized_friendship_traversals": optimized_stats["friendship_checks"],

        "naive_unique_candidates": naive_stats["unique_candidates"],
        "optimized_unique_candidates": optimized_stats["unique_candidates"],

        "naive_peak_memory_kb": naive_memory_kb,
        "optimized_peak_memory_kb": optimized_memory_kb,

        "results_match": naive_result == optimized_result
    }


def run_benchmark(
    num_users,
    num_edges,
    num_targets=100,
    repetitions=5
):
    """Run repeated benchmarks on the same generated graph."""

    print(
        f"\nGenerating graph: {num_users} users, "
        f"{num_edges} friendships"
    )

    social = generate_graph(num_users, num_edges)

    naive_times = []
    optimized_times = []

    naive_users = []
    optimized_entries = []

    naive_friendship_checks = []
    optimized_friendship_traversals = []

    naive_candidates = []
    optimized_candidates = []

    naive_memory = []
    optimized_memory = []

    all_results_match = True

    random.seed(100)

    target_users = random.sample(
        list(social.graph.keys()),
        min(num_targets, num_users)
    )

    for repetition in range(repetitions):
        print(f"Repetition {repetition + 1}/{repetitions}")

        for target_user in target_users:

            result = benchmark_target(social, target_user)

            naive_times.append(result["naive_time_ms"])
            optimized_times.append(result["optimized_time_ms"])

            naive_users.append(result["naive_users_examined"])
            optimized_entries.append(result["optimized_entries_examined"])

            naive_friendship_checks.append(
                result["naive_friendship_checks"]
            )

            optimized_friendship_traversals.append(
                result["optimized_friendship_traversals"]
            )

            naive_candidates.append(
                result["naive_unique_candidates"]
            )

            optimized_candidates.append(
                result["optimized_unique_candidates"]
            )

            naive_memory.append(result["naive_peak_memory_kb"])
            optimized_memory.append(result["optimized_peak_memory_kb"])

            if not result["results_match"]:
                all_results_match = False

    return {
        "users": num_users,
        "friendships": num_edges,
        "targets_per_repetition": len(target_users),
        "repetitions": repetitions,
        "total_runs": len(naive_times),

        "naive_avg_ms": statistics.mean(naive_times),
        "optimized_avg_ms": statistics.mean(optimized_times),

        "naive_avg_users_examined": statistics.mean(naive_users),
        "optimized_avg_entries_examined": statistics.mean(
            optimized_entries
        ),

        "naive_avg_friendship_checks": statistics.mean(
            naive_friendship_checks
        ),

        "optimized_avg_friendship_traversals": statistics.mean(
            optimized_friendship_traversals
        ),

        "naive_avg_unique_candidates": statistics.mean(
            naive_candidates
        ),

        "optimized_avg_unique_candidates": statistics.mean(
            optimized_candidates
        ),

        "naive_avg_peak_memory_kb": statistics.mean(naive_memory),
        "optimized_avg_peak_memory_kb": statistics.mean(optimized_memory),

        "results_match": all_results_match
    }
