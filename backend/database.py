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
