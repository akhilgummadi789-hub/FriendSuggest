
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
