"""Neon Managed Auth JWT verification for protected API routes."""
import os
from functools import lru_cache
from urllib.parse import urlparse

import jwt
from fastapi import Header, HTTPException
from jwt import PyJWKClient, PyJWTError

AUTH_BASE_URL = os.getenv("NEON_AUTH_BASE_URL", "").rstrip("/")
JWKS_URL = os.getenv("NEON_AUTH_JWKS_URL", "").strip()


def _auth_origin() -> str:
    """Return the JWT issuer origin from Neon Auth's full base URL."""
    parsed = urlparse(AUTH_BASE_URL)
    if parsed.scheme != "https" or not parsed.netloc:
        raise RuntimeError("NEON_AUTH_BASE_URL must be a valid HTTPS URL")
    return f"{parsed.scheme}://{parsed.netloc}"


@lru_cache(maxsize=1)
def _jwks_client():
    if not JWKS_URL:
        raise RuntimeError("NEON_AUTH_JWKS_URL is not configured")
    return PyJWKClient(JWKS_URL, cache_keys=True)


def require_auth(authorization: str | None = Header(default=None)) -> dict:
    """Validate a Neon-issued EdDSA JWT and return its claims."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    token = authorization[7:].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")

    if not AUTH_BASE_URL or not JWKS_URL:
        raise HTTPException(status_code=503, detail="Authentication is not configured")

    try:
        signing_key = _jwks_client().get_signing_key_from_jwt(token)
        # Managed Better Auth verification requires a valid signature and issuer.
        # Do not require an audience claim: Neon-issued tokens may omit aud.
        issuer = _auth_origin()
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["EdDSA"],
            issuer=issuer,
            options={"require": ["exp", "iss", "sub"], "verify_aud": False},
        )
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail="Authentication is not configured") from error
    except PyJWTError as error:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token") from error

    if not isinstance(claims.get("sub"), str) or not claims["sub"].strip():
        raise HTTPException(status_code=401, detail="Invalid authentication subject")
    return claims
