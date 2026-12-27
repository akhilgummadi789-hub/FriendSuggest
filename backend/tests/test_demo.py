from app.demo import build_demo_graph
from app.optimized import recommend_optimized


def test_public_demo_graph_is_deterministic_and_contains_isolated_user():
    graph = build_demo_graph()

    assert sorted(graph.graph) == list(range(1, 8))
    assert recommend_optimized(graph, 1) == [(4, 2), (5, 2), (6, 2)]
    assert recommend_optimized(graph, 7) == []


def test_demo_graph_does_not_share_mutable_state_between_calls():
    first = build_demo_graph()
    second = build_demo_graph()

    first.add_friendship(7, 1)
    assert 1 not in second.get_friends(7)
