
import time
from types import SimpleNamespace
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from app.core import auth


SUPABASE_URL = "https://test.supabase.co"


@pytest.fixture
def signing_keys(monkeypatch):
    private_key = ec.generate_private_key(ec.SECP256R1())

    fake_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda token: SimpleNamespace(
            key=private_key.public_key()
        )
    )

    monkeypatch.setattr(
        auth,
        "get_jwks_client",
        lambda url: fake_client
    )

    return private_key


def make_token(private_key, **overrides):
    now = int(time.time())

    claims = {
        "sub": str(uuid4()),
        "email": "test@example.com",
        "role": "authenticated",
        "aud": "authenticated",
        "iss": f"{SUPABASE_URL}/auth/v1",
        "iat": now,
        "exp": now + 3600
    }

    claims.update(overrides)

    return jwt.encode(
        claims,
        private_key,
        algorithm="ES256",
        headers={"kid": "test-key"}
    )


def test_valid_token(signing_keys):
    user_id = str(uuid4())

    token = make_token(signing_keys, sub=user_id)

    user = auth.verify_local(token, SUPABASE_URL)

    assert str(user.id) == user_id
    assert user.email == "test@example.com"


def test_expired_token(signing_keys):
    token = make_token(
        signing_keys,
        exp=int(time.time()) - 60
    )

    with pytest.raises(jwt.ExpiredSignatureError):
        auth.verify_local(token, SUPABASE_URL)


def test_wrong_issuer(signing_keys):
    token = make_token(
        signing_keys,
        iss="https://another-project.supabase.co/auth/v1"
    )

    with pytest.raises(jwt.InvalidIssuerError):
        auth.verify_local(token, SUPABASE_URL)


def test_wrong_audience(signing_keys):
    token = make_token(
        signing_keys,
        aud="incorrect"
    )

    with pytest.raises(jwt.InvalidAudienceError):
        auth.verify_local(token, SUPABASE_URL)


def test_invalid_role(signing_keys):
    token = make_token(
        signing_keys,
        role="anon"
    )

    with pytest.raises(ValueError):
        auth.verify_local(token, SUPABASE_URL)


def test_forged_signature(signing_keys):
    attacker_key = ec.generate_private_key(ec.SECP256R1())

    token = make_token(attacker_key)

    with pytest.raises(jwt.InvalidSignatureError):
        auth.verify_local(token, SUPABASE_URL)


def test_invalid_user_id(signing_keys):
    token = make_token(
        signing_keys,
        sub="invalid-user-id"
    )

    with pytest.raises(ValueError):
        auth.verify_local(token, SUPABASE_URL)
