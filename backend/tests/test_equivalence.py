from app.graph import SocialGraph
from app.naive import recommend_naive
from app.optimized import recommend_optimized


def test_algorithms_return_same_results():
    social = SocialGraph()
    for edge in [(1, 2), (1, 3), (2, 4), (3, 4), (2, 5), (3, 5)]:
        social.add_friendship(*edge)

    assert recommend_naive(social, 1) == recommend_optimized(social, 1)


def test_assignment_exercise_two_hop_boundary_and_tie_breaking():
    social = SocialGraph()
    edges = [
        (1, 2), (1, 3), (2, 4), (2, 5), (3, 5), (3, 6),
        (4, 7), (5, 7), (6, 8),
    ]
    for edge in edges:
        social.add_friendship(*edge)

    expected = [(5, 2), (4, 1), (6, 1)]
    assert recommend_naive(social, 1) == expected
    assert recommend_optimized(social, 1) == expected
    assert 7 not in dict(expected)
    assert 8 not in dict(expected)


def test_isolated_target_has_no_recommendations():
    social = SocialGraph()
    social.add_user(42)
    social.add_friendship(1, 2)
    assert recommend_naive(social, 42) == []
    assert recommend_optimized(social, 42) == []
