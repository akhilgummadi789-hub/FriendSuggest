
from app.graph import SocialGraph
from app.naive import recommend_naive
from app.optimized import recommend_optimized


def test_algorithms_return_same_results():
    social = SocialGraph()

    social.add_friendship(1, 2)
    social.add_friendship(1, 3)
    social.add_friendship(2, 4)
    social.add_friendship(3, 4)
    social.add_friendship(2, 5)
    social.add_friendship(3, 5)

    naive_result = recommend_naive(social, 1)
    optimized_result = recommend_optimized(social, 1)

    assert naive_result == optimized_result


def test_assignment_exercise_two_hop_boundary_and_tie_breaking():
    social = SocialGraph()
    edges = [
        (1, 2), (1, 3), (2, 4), (2, 5), (3, 5), (3, 6),
        (4, 7), (5, 7), (6, 8),
    ]
    for left, right in edges:
        social.add_friendship(left, right)

    expected = [(4, 1), (5, 2), (6, 1)]
    # Candidate 5 has two mutual friends and ranks first.
    expected = [(5, 2), (4, 1), (6, 1)]
    assert recommend_naive(social, 1) == expected
    assert recommend_optimized(social, 1) == expected
    assert 7 not in dict(expected)
    assert 8 not in dict(expected)
