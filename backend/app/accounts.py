"""Application account mapping. Neon Auth owns credentials; FriendSuggest owns profiles."""
import hashlib
import secrets

from database import _connect


def _hash_invite(code: str) -> str:
    return hashlib.sha256(code.strip().encode("utf-8")).hexdigest()


def create_invitation():
    """Create a one-time invitation code. Call only from a trusted admin workflow."""
    code = secrets.token_urlsafe(18)
    with _connect() as connection:
        if "DATABASE_URL" in __import__("os").environ:
            connection.execute(
                "INSERT INTO invitation_codes (code_hash) VALUES (%s)",
                (_hash_invite(code),),
            )
        else:
            connection.execute(
                "INSERT INTO invitation_codes (code_hash) VALUES (?)",
                (_hash_invite(code),),
            )
    return code


def create_or_get_account(auth_subject: str, display_name: str, invitation_code: str):
    """Consume a valid one-time invitation and create a new app-owned profile."""
    name = display_name.strip()
    if not name or len(name) > 60:
        raise ValueError("Display name must contain 1 to 60 characters")
    if not invitation_code.strip():
        raise ValueError("An invitation code is required")

    with _connect() as connection:
        is_postgres = bool(__import__("os").getenv("DATABASE_URL"))
        placeholder = "%s" if is_postgres else "?"
        existing = connection.execute(
            f"SELECT user_id, display_name FROM app_accounts WHERE auth_subject = {placeholder}",
            (auth_subject,),
        ).fetchone()
        if existing:
            return {"user_id": existing[0], "display_name": existing[1]}

        code_hash = _hash_invite(invitation_code)
        # Claim the invitation atomically. The conditional UPDATE serializes
        # competing PostgreSQL/SQLite writers; a loser cannot create an account.
        claimed = connection.execute(
            f"UPDATE invitation_codes SET used_at = CURRENT_TIMESTAMP "
            f"WHERE code_hash = {placeholder} AND used_at IS NULL",
            (code_hash,),
        )
        if claimed.rowcount != 1:
            raise ValueError("Invitation code is invalid or already used")

        # Allocate a fresh ID; seeded demo identities are never reassigned.
        if is_postgres:
            user_id = connection.execute(
                "INSERT INTO users DEFAULT VALUES RETURNING user_id"
            ).fetchone()[0]
        else:
            cursor = connection.execute("INSERT INTO users DEFAULT VALUES")
            user_id = cursor.lastrowid

        connection.execute(
            f"INSERT INTO app_accounts (auth_subject, user_id, display_name) VALUES ({placeholder}, {placeholder}, {placeholder})",
            (auth_subject, user_id, name),
        )
        return {"user_id": user_id, "display_name": name}


def get_account(auth_subject: str):
    is_postgres = bool(__import__("os").getenv("DATABASE_URL"))
    placeholder = "%s" if is_postgres else "?"
    with _connect() as connection:
        row = connection.execute(
            f"SELECT u.user_id, a.display_name FROM app_accounts a JOIN users u ON u.user_id = a.user_id WHERE a.auth_subject = {placeholder}",
            (auth_subject,),
        ).fetchone()
    if not row:
        return None
    return {"user_id": row[0], "display_name": row[1]}


def get_registered_students(exclude_user_id: int):
    """Return real app profiles only; seeded graph demo nodes are not students."""
    is_postgres = bool(__import__("os").getenv("DATABASE_URL"))
    placeholder = "%s" if is_postgres else "?"
    with _connect() as connection:
        rows = connection.execute(
            f"SELECT user_id, display_name FROM app_accounts WHERE user_id <> {placeholder} ORDER BY created_at DESC",
            (exclude_user_id,),
        ).fetchall()
    return [{"user_id": row[0], "display_name": row[1]} for row in rows]
