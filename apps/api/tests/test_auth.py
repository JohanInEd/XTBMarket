"""End-to-end auth + profile flow over the ASGI app."""

from __future__ import annotations

from httpx import AsyncClient

PREFIX = "/api/v1"
CREDS = {"email": "investor@example.com", "password": "s3cret-pass"}


async def _register(client: AsyncClient, **overrides) -> None:
    payload = {**CREDS, "full_name": "Test Investor", **overrides}
    resp = await client.post(f"{PREFIX}/auth/register", json=payload)
    assert resp.status_code == 201, resp.text


async def test_register_returns_user_with_default_role(client: AsyncClient) -> None:
    resp = await client.post(
        f"{PREFIX}/auth/register", json={**CREDS, "full_name": "Ana"}
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["email"] == CREDS["email"]
    assert body["roles"] == ["user"]
    assert body["is_active"] is True
    assert "id" in body


async def test_duplicate_email_conflicts(client: AsyncClient) -> None:
    await _register(client)
    resp = await client.post(f"{PREFIX}/auth/register", json=CREDS)
    assert resp.status_code == 409
    assert resp.headers["content-type"].startswith("application/problem+json")


async def test_login_and_access_protected_route(client: AsyncClient) -> None:
    await _register(client)

    login = await client.post(f"{PREFIX}/auth/login", json=CREDS)
    assert login.status_code == 200, login.text
    tokens = login.json()
    assert tokens["token_type"] == "bearer"
    assert tokens["expires_in"] > 0

    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    me = await client.get(f"{PREFIX}/users/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == CREDS["email"]


async def test_login_wrong_password_is_401(client: AsyncClient) -> None:
    await _register(client)
    resp = await client.post(
        f"{PREFIX}/auth/login", json={**CREDS, "password": "wrong-pass"}
    )
    assert resp.status_code == 401


async def test_me_requires_auth(client: AsyncClient) -> None:
    resp = await client.get(f"{PREFIX}/users/me")
    assert resp.status_code == 401


async def test_refresh_rotates_and_invalidates_old_token(client: AsyncClient) -> None:
    await _register(client)
    tokens = (await client.post(f"{PREFIX}/auth/login", json=CREDS)).json()
    old_refresh = tokens["refresh_token"]

    rotated = await client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": old_refresh}
    )
    assert rotated.status_code == 200
    assert rotated.json()["refresh_token"] != old_refresh

    # The old refresh token must no longer be accepted (rotation).
    reused = await client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": old_refresh}
    )
    assert reused.status_code == 401


async def test_profile_defaults_and_update(client: AsyncClient) -> None:
    await _register(client)
    tokens = (await client.post(f"{PREFIX}/auth/login", json=CREDS)).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    got = await client.get(f"{PREFIX}/users/me/profile", headers=headers)
    assert got.status_code == 200
    assert got.json()["risk_profile"] == "moderate"

    updated = await client.put(
        f"{PREFIX}/users/me/profile",
        headers=headers,
        json={"risk_profile": "aggressive", "preferred_horizon": "long"},
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["risk_profile"] == "aggressive"
    assert body["preferred_horizon"] == "long"


async def test_health_endpoints(client: AsyncClient) -> None:
    assert (await client.get("/health")).json() == {"status": "ok"}
    ready = await client.get("/health/ready")
    assert "checks" in ready.json()
