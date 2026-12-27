"""Database persistence for FriendSuggest.

Uses PostgreSQL when DATABASE_URL is configured (Render/production).
Falls back to SQLite for local development.
"""
import os
import sqlite3
from pathlib import Path

DATABASE_URL = os.getenv("DATABASE_URL")
SQLITE_PATH = Path(__file__).resolve().parent / "friendsuggest.db"


def _connect():
    if DATABASE_URL:
        import psycopg
        return psycopg.connect(DATABASE_URL)
    return sqlite3.connect(SQLITE_PATH)


def initialize_database():
    with _connect() as connection:
        if DATABASE_URL:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    user_id INTEGER PRIMARY KEY
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS friendships (
                    user_a INTEGER NOT NULL REFERENCES users(user_id),
                    user_b INTEGER NOT NULL REFERENCES users(user_id),
                    PRIMARY KEY (user_a, user_b),
                    CHECK (user_a < user_b)
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS coorders (
                    order_id TEXT PRIMARY KEY,
                    participants TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS app_accounts (
                    auth_subject TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL UNIQUE REFERENCES users(user_id),
                    display_name TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS invitation_codes (
                    code_hash TEXT PRIMARY KEY,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    used_at TIMESTAMPTZ
                )
            """)
            connection.execute("CREATE SEQUENCE IF NOT EXISTS users_user_id_seq")
            connection.execute("SELECT setval('users_user_id_seq', GREATEST(COALESCE((SELECT MAX(user_id) FROM users), 0) + 1, 7), false)")
            connection.execute("ALTER TABLE users ALTER COLUMN user_id SET DEFAULT nextval('users_user_id_seq')")
            count = connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            if count == 0:
                with connection.cursor() as cursor:
                    cursor.executemany(
                        "INSERT INTO users (user_id) VALUES (%s) ON CONFLICT DO NOTHING",
                        [(i,) for i in range(1, 7)]
                    )
                    cursor.executemany(
                        """INSERT INTO friendships (user_a, user_b)
                           VALUES (%s, %s) ON CONFLICT DO NOTHING""",
                        [(1, 2), (1, 3), (2, 4), (3, 4),
                         (2, 5), (3, 5), (2, 6), (3, 6)]
                    )
        else:
            connection.execute("PRAGMA foreign_keys = ON")
            connection.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    user_id INTEGER PRIMARY KEY
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS friendships (
                    user_a INTEGER NOT NULL,
                    user_b INTEGER NOT NULL,
                    PRIMARY KEY (user_a, user_b),
                    FOREIGN KEY (user_a) REFERENCES users(user_id),
                    FOREIGN KEY (user_b) REFERENCES users(user_id)
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS coorders (
                    order_id TEXT PRIMARY KEY,
                    participants TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS app_accounts (
                    auth_subject TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL UNIQUE REFERENCES users(user_id),
                    display_name TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)
            connection.execute("""
                CREATE TABLE IF NOT EXISTS invitation_codes (
                    code_hash TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    used_at TEXT
                )
            """)
            count = connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            if count == 0:
                connection.executemany(
                    "INSERT INTO users (user_id) VALUES (?)",
                    [(i,) for i in range(1, 7)]
                )
                connection.executemany(
                    "INSERT INTO friendships (user_a, user_b) VALUES (?, ?)",
                    [(1, 2), (1, 3), (2, 4), (3, 4),
                     (2, 5), (3, 5), (2, 6), (3, 6)]
                )


def load_graph():
    from app.graph import SocialGraph

    graph = SocialGraph()
    with _connect() as connection:
        users = connection.execute("SELECT user_id FROM users").fetchall()
        friendships = connection.execute(
            "SELECT user_a, user_b FROM friendships"
        ).fetchall()

    for (user_id,) in users:
        graph.add_user(user_id)
    for user_a, user_b in friendships:
        graph.add_friendship(user_a, user_b)
    return graph


def save_friendship(user_a, user_b):
    first, second = sorted((user_a, user_b))
    with _connect() as connection:
        if DATABASE_URL:
            connection.execute(
                """INSERT INTO friendships (user_a, user_b)
                   VALUES (%s, %s) ON CONFLICT DO NOTHING""",
                (first, second)
            )
        else:
            connection.execute(
                """INSERT OR IGNORE INTO friendships (user_a, user_b)
                   VALUES (?, ?)""",
                (first, second)
            )


def save_coorder(order_id, participants):
    """Atomically record one simulated order and its friendship edges.

    Returns False for an identical retry, True for a newly recorded order.
    Raises ValueError if an order ID is reused with different participants.
    """
    import json

    normalized = sorted(set(participants))
    if len(normalized) < 2:
        raise ValueError("A co-order requires at least two distinct participants")
    participant_json = json.dumps(normalized, separators=(",", ":"))

    with _connect() as connection:
        if DATABASE_URL:
            inserted = connection.execute(
                """INSERT INTO coorders (order_id, participants)
                   VALUES (%s, %s) ON CONFLICT (order_id) DO NOTHING
                   RETURNING order_id""",
                (order_id, participant_json)
            ).fetchone()
            existing = connection.execute(
                "SELECT participants FROM coorders WHERE order_id = %s",
                (order_id,)
            ).fetchone()
        else:
            inserted = connection.execute(
                """INSERT OR IGNORE INTO coorders (order_id, participants)
                   VALUES (?, ?)""",
                (order_id, participant_json)
            ).rowcount == 1
            existing = connection.execute(
                "SELECT participants FROM coorders WHERE order_id = ?",
                (order_id,)
            ).fetchone()

        if existing is None or existing[0] != participant_json:
            raise ValueError("This order ID has already been used for a different group")

        if not inserted:
            return False

        edges = [(min(normalized[0], user_id), max(normalized[0], user_id))
                 for user_id in normalized[1:]]
        if DATABASE_URL:
            with connection.cursor() as cursor:
                cursor.executemany(
                    """INSERT INTO friendships (user_a, user_b)
                       VALUES (%s, %s) ON CONFLICT DO NOTHING""",
                    edges
                )
        else:
            connection.executemany(
                """INSERT OR IGNORE INTO friendships (user_a, user_b)
                   VALUES (?, ?)""",
                edges
            )

    return True
