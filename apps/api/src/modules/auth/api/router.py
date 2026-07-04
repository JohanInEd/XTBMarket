"""Auth HTTP routes: register, login, token (OAuth2 form), refresh, logout."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from ..application.schemas import (
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
    UserRead,
)
from ..application.service import AuthService, IssuedTokens
from .deps import get_auth_service

router = APIRouter(prefix="/auth", tags=["auth"])

ServiceDep = Annotated[AuthService, Depends(get_auth_service)]


def _as_response(tokens: IssuedTokens) -> TokenResponse:
    return TokenResponse(
        access_token=tokens.access_token,
        refresh_token=tokens.refresh_token,
        expires_in=tokens.expires_in,
    )


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new account",
)
async def register(data: RegisterRequest, service: ServiceDep) -> UserRead:
    user = await service.register(data)
    return UserRead.from_user(user)


@router.post("/login", response_model=TokenResponse, summary="Log in (JSON)")
async def login(data: LoginRequest, service: ServiceDep) -> TokenResponse:
    user = await service.authenticate(data.email, data.password)
    return _as_response(await service.issue_tokens(user))


@router.post(
    "/token",
    response_model=TokenResponse,
    summary="OAuth2 password flow (used by Swagger 'Authorize')",
)
async def token(
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    service: ServiceDep,
) -> TokenResponse:
    user = await service.authenticate(form.username, form.password)
    return _as_response(await service.issue_tokens(user))


@router.post("/refresh", response_model=TokenResponse, summary="Rotate refresh token")
async def refresh(data: RefreshRequest, service: ServiceDep) -> TokenResponse:
    return _as_response(await service.rotate(data.refresh_token))


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Revoke a refresh token",
)
async def logout(data: RefreshRequest, service: ServiceDep) -> None:
    await service.logout(data.refresh_token)
