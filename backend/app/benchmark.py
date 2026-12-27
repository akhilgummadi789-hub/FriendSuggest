import bisect
import random
import statistics
import time
import tracemalloc

from app.graph import SocialGraph
from app.naive import recommend_naive
from app.optimized import recommend_optimized


def measure_peak_memory(func, social, target_user):
    """Measure peak additional Python memory used by an algorithm."""
    tracemalloc.start()
    try:
        func(social, target_user)
        _, peak = tracemalloc.get_traced_memory()
    finally:
        tracemalloc.stop()
    return peak / 1024


def generate_graph(num_users, num_edges, seed=42):
    """Generate a sparse graph with hubs and disconnected communities.

    Each community is connected internally by a ring, then receives extra
    edges sampled with a fixed Zipf-like rank bias. This creates a skewed
    degree distribution while preventing edges between communities.
    """
    if num_users < 2:
        raise ValueError("num_users must be at least 2")
    max_edges = num_users * (num_users - 1) // 2
    if not num_users - 1 <= num_edges <= max_edges:
        raise ValueError("num_edges must be between num_users-1 and complete-graph size")

    rng = random.Random(seed)
    social = SocialGraph()
    for user_id in range(1, num_users + 1):
        social.add_user(user_id)

    community_count = min(50, max(5, num_users // 1000))
    community_count = min(community_count, max(1, num_users // 2))
    base_size, remainder = divmod(num_users, community_count)
    communities = []
    next_user = 1

    for index in range(community_count):
        size = base_size + (1 if index < remainder else 0)
        members = list(range(next_user, next_user + size))
        next_user += size
        communities.append(members)

    # A ring makes every vertex part of its community's component.
    existing_edges = 0
    for members in communities:
        if len(members) < 2:
            continue
        for i, user in enumerate(members):
            other = members[(i + 1) % len(members)]
            if other not in social.get_friends(user):
                social.add_friendship(user, other)
                existing_edges += 1

    if num_edges < existing_edges:
        raise ValueError("num_edges is too small for the requested connected communities")

    remaining = num_edges - existing_edges
    community_edge_budgets = [remaining // community_count] * community_count
    for i in range(remaining % community_count):
        community_edge_budgets[i] += 1

    for members, edge_budget in zip(communities, community_edge_budgets):
        # Static rank weights create a small number of hubs and many low-degree nodes.
        weights = [1.0 / ((rank + 1) ** 0.8) for rank in range(len(members))]
        cumulative = []
        running = 0.0
        for weight in weights:
            running += weight
            cumulative.append(running)

        def pick_member():
            position = bisect.bisect_left(cumulative, rng.random() * running)
            return members[min(position, len(members) - 1)]

        added = 0
        attempts = 0
        max_attempts = max(1000, edge_budget * 30)
        while added < edge_budget and attempts < max_attempts:
            attempts += 1
            left, right = pick_member(), pick_member()
            if left == right or right in social.get_friends(left):
                continue
            social.add_friendship(left, right)
            added += 1

        if added != edge_budget:
            raise RuntimeError("Could not generate the requested number of unique edges")

    return social


def benchmark_target(social, target_user):
    """Time each implementation once while collecting operation counters."""
    naive_stats, optimized_stats = {}, {}

    start = time.perf_counter()
    naive_result = recommend_naive(social, target_user, naive_stats)
    naive_time = (time.perf_counter() - start) * 1000

    start = time.perf_counter()
    optimized_result = recommend_optimized(social, target_user, optimized_stats)
    optimized_time = (time.perf_counter() - start) * 1000

    return {
        "naive_time_ms": naive_time,
        "optimized_time_ms": optimized_time,
        "naive_users_examined": naive_stats["users_examined"],
        "optimized_adjacency_entries_examined": optimized_stats["adjacency_entries_examined"],
        "naive_friendship_checks": naive_stats["friendship_checks"],
        "optimized_friendship_traversals": optimized_stats["friendship_traversals"],
        "naive_unique_candidates": naive_stats["unique_candidates"],
        "optimized_unique_candidates": optimized_stats["unique_candidates"],
        "results_match": naive_result == optimized_result,
    }


def run_benchmark(num_users, num_edges, num_targets=100, repetitions=5):
    """Run repeated trials against one generated graph and a fixed target sample."""
    social = generate_graph(num_users, num_edges)
    rng = random.Random(100)
    target_users = rng.sample(list(social.graph), min(num_targets, num_users))
    samples = [benchmark_target(social, target) for _ in range(repetitions) for target in target_users]

    # Peak allocation is measured once on a representative sampled target per
    # algorithm. Repeating tracemalloc for all 500 timing trials materially
    # distorts latency and makes the largest assignment graph unnecessarily slow.
    memory_target = target_users[0]
    naive_peak_memory_kb = measure_peak_memory(recommend_naive, social, memory_target)
    optimized_peak_memory_kb = measure_peak_memory(recommend_optimized, social, memory_target)

    def avg(key):
        return statistics.mean(item[key] for item in samples)

    return {
        "users": num_users,
        "friendships": num_edges,
        "graph_model": "disconnected communities with Zipf-like hub-biased edges",
        "targets_per_repetition": len(target_users),
        "repetitions": repetitions,
        "total_runs": len(samples),
        "peak_memory_sample_targets": 1,
        "peak_memory_method": "tracemalloc on first sampled target; timing excludes memory tracing",
        "naive_avg_ms": avg("naive_time_ms"),
        "optimized_avg_ms": avg("optimized_time_ms"),
        "naive_avg_users_examined": avg("naive_users_examined"),
        "optimized_avg_adjacency_entries_examined": avg("optimized_adjacency_entries_examined"),
        "naive_avg_friendship_checks": avg("naive_friendship_checks"),
        "optimized_avg_friendship_traversals": avg("optimized_friendship_traversals"),
        "naive_avg_unique_candidates": avg("naive_unique_candidates"),
        "optimized_avg_unique_candidates": avg("optimized_unique_candidates"),
        "naive_peak_memory_kb": naive_peak_memory_kb,
        "optimized_peak_memory_kb": optimized_peak_memory_kb,
        "results_match": all(item["results_match"] for item in samples),
    }
