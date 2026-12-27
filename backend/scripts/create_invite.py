"""Generate a one-time campus invitation code from a trusted backend environment.

Run from the backend directory with DATABASE_URL configured:
    python -m scripts.create_invite
"""
from app.accounts import create_invitation

if __name__ == "__main__":
    print(create_invitation())
