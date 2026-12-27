def mutual_count(social_graph, target_user, candidate):
    """Return the number of friends shared by two users."""

    if target_user == candidate:
        return 0

    target_friends = social_graph.get_friends(target_user)
    candidate_friends = social_graph.get_friends(candidate)

    return len(target_friends.intersection(candidate_friends))


def recommend_naive(social_graph, target_user, stats=None):
    """Recommend non-friends using a full graph scan."""

    direct_friends = social_graph.get_friends(target_user)
    recommendations = {}

    users_examined = 0
    friendship_checks = 0

    for candidate in social_graph.graph.keys():

        users_examined += 1

        if candidate == target_user or candidate in direct_friends:
            continue

        target_friends = social_graph.get_friends(target_user)
        candidate_friends = social_graph.get_friends(candidate)

        mutual = target_friends.intersection(candidate_friends)

        friendship_checks += min(len(target_friends), len(candidate_friends))

        count = len(mutual)

        if count > 0:
            recommendations[candidate] = count

    ranked = sorted(
        recommendations.items(),
        key=lambda item: (-item[1], item[0])
    )

    if stats is not None:
        stats["users_examined"] = users_examined
        stats["friendship_checks"] = friendship_checks
        stats["unique_candidates"] = len(recommendations)

    return ranked