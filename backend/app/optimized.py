from collections import deque


def recommend_optimized(social_graph, target_user, stats=None):
    """Recommend two-hop non-friends using BFS and mutual-friend counts."""
    direct_friends = social_graph.get_friends(target_user)
    recommendations = {}

    # BFS starts at the target and explores no deeper than distance 2.
    queue = deque((friend, 1) for friend in direct_friends)
    entries_examined = 0

    while queue:
        current_user, depth = queue.popleft()
        if depth == 2:
            continue

        for candidate in social_graph.get_friends(current_user):
            entries_examined += 1
            if candidate == target_user or candidate in direct_friends:
                continue

            recommendations[candidate] = recommendations.get(candidate, 0) + 1
            queue.append((candidate, depth + 1))

    ranked = sorted(
        recommendations.items(),
        key=lambda item: (-item[1], item[0])
    )

    if stats is not None:
        stats["users_examined"] = entries_examined
        stats["friendship_checks"] = entries_examined
        stats["unique_candidates"] = len(recommendations)

    return ranked
