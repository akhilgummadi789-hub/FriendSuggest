import pytest

import database


def test_coorder_writes_all_friendships_and_is_idempotent(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DATABASE_URL", None)
    monkeypatch.setattr(database, "SQLITE_PATH", tmp_path / "test.db")
    database.initialize_database()

    created = database.save_coorder("ORDER-TEST-0001", [1, 4, 5])

    assert created is True
    assert database.save_coorder("ORDER-TEST-0001", [5, 1, 4]) is False

    with database._connect() as connection:
        friendships = connection.execute(
            "SELECT user_a, user_b FROM friendships ORDER BY user_a, user_b"
        ).fetchall()
        orders = connection.execute(
            "SELECT order_id, participants FROM coorders"
        ).fetchall()

    assert (1, 4) in friendships
    assert (1, 5) in friendships
    assert len(orders) == 1


def test_coorder_rejects_reused_id_with_different_participants(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DATABASE_URL", None)
    monkeypatch.setattr(database, "SQLITE_PATH", tmp_path / "test.db")
    database.initialize_database()

    database.save_coorder("ORDER-TEST-0002", [1, 4])

    with pytest.raises(ValueError, match="already been used"):
        database.save_coorder("ORDER-TEST-0002", [1, 5])

    with database._connect() as connection:
        friendships = connection.execute(
            "SELECT user_a, user_b FROM friendships"
        ).fetchall()

    assert (1, 4) in friendships
    assert (1, 5) not in friendships
