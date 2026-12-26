
from app.graph import SocialGraph
from app.naive import recommend_naive


def test_excludes_target_and_existing_friends():
    social = SocialGraph()

    social.add_friendship(1, 2)
    social.add_friendship(1, 3)
    social.add_friendship(2, 4)

    result = recommend_naive(social, 1)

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

    result = recommend_naive(social, 1)

    assert result == [(4, 2)]


def test_excludes_users_with_no_mutual_friends():
    social = SocialGraph()

    social.add_friendship(1, 2)
    social.add_friendship(3, 4)

    result = recommend_naive(social, 1)

    assert result == []

def test_ranking_order():
    social = SocialGraph()

    # Target user 1 has friends 2, 3, 4, 5
    social.add_friendship(1, 2)
    social.add_friendship(1, 3)
    social.add_friendship(1, 4)
    social.add_friendship(1, 5)

    # User 8 has 4 mutual friends
    social.add_friendship(2, 8)
    social.add_friendship(3, 8)
    social.add_friendship(4, 8)
    social.add_friendship(5, 8)

    # User 12 has 4 mutual friends
    social.add_friendship(2, 12)
    social.add_friendship(3, 12)
    social.add_friendship(4, 12)
    social.add_friendship(5, 12)

    # User 3 is already a direct friend, so it cannot be recommended.
    result = recommend_naive(social, 1)

    assert result == [(8, 4), (12, 4)]
