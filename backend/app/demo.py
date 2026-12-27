from app.graph import SocialGraph


def build_demo_graph():
    """Create a small, deterministic graph used only by the public walkthrough.

    This graph is intentionally separate from the persisted campus graph so
    public demo endpoints never expose real account IDs or friendships.
    """
    graph = SocialGraph()
    for user_id in range(1, 8):
        graph.add_user(user_id)

    for user_a, user_b in [
        (1, 2), (1, 3),
        (2, 4), (3, 4),
        (2, 5), (3, 5),
        (2, 6), (3, 6),
    ]:
        graph.add_friendship(user_a, user_b)

    # User 7 is intentionally isolated for the empty-result walkthrough.
    return graph
