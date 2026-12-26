
def get_mutual_friends(social_graph, target_user, candidate):
    """Return the IDs of users who are friends with both users."""

    target_friends = social_graph.get_friends(target_user)
    candidate_friends = social_graph.get_friends(candidate)

    return sorted(target_friends.intersection(candidate_friends))
