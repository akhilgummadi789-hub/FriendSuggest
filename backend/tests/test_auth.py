import pytest
from fastapi import HTTPException

from app import auth


def test_missing_bearer_token_is_rejected():
    with pytest.raises(HTTPException) as error:
        auth.require_auth(None)
    assert error.value.status_code == 401


def test_empty_bearer_token_is_rejected():
    with pytest.raises(HTTPException) as error:
        auth.require_auth("Bearer   ")
    assert error.value.status_code == 401


def test_auth_origin_uses_origin_not_auth_path(monkeypatch):
    monkeypatch.setattr(
        auth,
        "AUTH_BASE_URL",
        "https://example.neon.tech/neondb/auth",
    )
    assert auth._auth_origin() == "https://example.neon.tech"


def test_non_https_auth_url_is_rejected(monkeypatch):
    monkeypatch.setattr(auth, "AUTH_BASE_URL", "http://example.neon.tech/neondb/auth")
    with pytest.raises(RuntimeError):
        auth._auth_origin()
