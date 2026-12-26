def recommend_optimized(social_graph, target_user, stats=None):
    """Recommend non-friends using two-hop graph traversal."""

    direct_friends = social_graph.get_friends(target_user)
    recommendations = {}

    users_examined = 0
    friendship_checks = 0

    for friend in direct_friends:

        for candidate in social_graph.get_friends(friend):

            friendship_checks += 1
            users_examined += 1

            if candidate == target_user or candidate in direct_friends:
                continue

            recommendations[candidate] = (
                recommendations.get(candidate, 0) + 1
            )

    ranked = sorted(
        recommendations.items(),
        key=lambda item: (-item[1], item[0])
    )

    if stats is not None:
        stats["users_examined"] = users_examined
        stats["friendship_checks"] = friendship_checks
        stats["unique_candidates"] = len(recommendations)

    return ranked