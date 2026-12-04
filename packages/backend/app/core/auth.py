import os
from dataclasses import dataclass
from functools import lru_cache
from uuid import UUID

import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, status
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from app.db.supabase import get_supabase_client
from time import perf_counter

bearer_scheme = HTTPBearer()


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID
    email: str | None = None


@lru_cache(maxsize=4)
def get_jwks_client(supabase_url: str):
    return PyJWKClient(
        f"{supabase_url}/auth/v1/.well-known/jwks.json",
        cache_jwk_set=True,
        lifespan=300,
        timeout=5,
    )


def verify_remote(token: str):
    supabase = get_supabase_client()
    response = supabase.auth.get_user(token)

    if response.user is None:
        raise ValueError("No user returned")

    return response.user


def verify_local(token: str, supabase_url: str):
    signing_key = get_jwks_client(
        supabase_url
    ).get_signing_key_from_jwt(token)

    claims = jwt.decode(
        token,
        signing_key.key,
        algorithms=["ES256"],
        audience="authenticated",
        issuer=f"{supabase_url}/auth/v1",
        options={
            "require": ["exp", "iat", "sub", "aud", "iss"]
        },
    )

    if claims.get("role") != "authenticated":
        raise ValueError("Invalid user role")

    return AuthenticatedUser(
        id=UUID(claims["sub"]),
        email=claims.get("email"),
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
):
    token = credentials.credentials
    started = perf_counter()

    try:
        supabase_url = os.getenv(
            "SUPABASE_URL", ""
        ).rstrip("/")

        local_verification = (
            os.getenv("LOCAL_JWT_VERIFICATION", "false")
            .lower() == "true"
        )

        if local_verification and supabase_url:
            header = jwt.get_unverified_header(token)

            if header.get("alg") == "ES256":
                return verify_local(token, supabase_url)

        # Preserve remote verification for legacy tokens
        # and environments without local verification.
        return verify_remote(token)

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    finally:
        elapsed = (perf_counter() - started) * 1000
        print(f"Authentication: {elapsed:.2f} ms")
