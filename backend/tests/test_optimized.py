
from app.graph import SocialGraph
from app.optimized import recommend_optimized


def test_excludes_target_and_existing_friends():
    social = SocialGraph()

    social.add_friendship(1, 2)
    social.add_friendship(1, 3)
    social.add_friendship(2, 4)

    result = recommend_optimized(social, 1)

    recommended_users = [user_id for user_id, count in result]

    assert 1 not in recommended_users
    assert 2 not in recommended_users
    assert 3 not in recommended_users


def test_counts_multiple_mutual_friends():
    social = SocialGraph()

    social.add_friendship(1, 2)
    social.add_friendship(1, 3)
    social.add_friendship(2, 4)
    social.add_friendship(3, 4)

    result = recommend_optimized(social, 1)

    assert result == [(4, 2)]


def test_excludes_users_with_no_mutual_friends():
    social = SocialGraph()

    social.add_friendship(1, 2)
    social.add_friendship(3, 4)

    result = recommend_optimized(social, 1)

    assert result == []
