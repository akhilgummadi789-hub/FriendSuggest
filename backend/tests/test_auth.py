import time
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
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


ORIGIN = "https://example.neon.tech"


@pytest.fixture
def sign(monkeypatch):
    """Sign tokens with a throwaway key that stands in for Neon's JWKS."""
    key = Ed25519PrivateKey.generate()
    jwks = SimpleNamespace(
        get_signing_key_from_jwt=lambda token: SimpleNamespace(key=key.public_key())
    )
    monkeypatch.setattr(auth, "AUTH_BASE_URL", f"{ORIGIN}/neondb/auth")
    monkeypatch.setattr(auth, "JWKS_URL", f"{ORIGIN}/neondb/auth/.well-known/jwks.json")
    monkeypatch.setattr(auth, "_jwks_client", lambda: jwks)

    def _sign(signing_key=key, **overrides):
        claims = {"sub": "user-1", "iss": ORIGIN, "exp": time.time() + 900}
        claims.update(overrides)
        return "Bearer " + jwt.encode(claims, signing_key, algorithm="EdDSA")

    return _sign


def test_valid_neon_token_without_audience_is_accepted(sign):
    assert auth.require_auth(sign())["sub"] == "user-1"


def test_valid_neon_token_with_audience_claim_is_accepted(sign):
    assert auth.require_auth(sign(aud="some-audience"))["sub"] == "user-1"


@pytest.mark.parametrize(
    "overrides",
    [
        {"exp": 1},
        {"iss": "https://other.example"},
        {"signing_key": Ed25519PrivateKey.generate()},
    ],
    ids=["expired", "wrong-issuer", "wrong-key"],
)
def test_bad_token_is_rejected(sign, overrides):
    with pytest.raises(HTTPException) as error:
        auth.require_auth(sign(**overrides))
    assert error.value.status_code == 401


def test_rejection_log_gives_reason_without_token_or_user(sign, caplog):
    header = sign(iss="https://other.example", email="person@example.com")
    with pytest.raises(HTTPException):
        auth.require_auth(header)
    assert "InvalidIssuerError" in caplog.text
    assert "https://other.example" in caplog.text
    assert header.split()[1] not in caplog.text
    assert "person@example.com" not in caplog.text
