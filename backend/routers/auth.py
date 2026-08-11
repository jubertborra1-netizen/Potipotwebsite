"""Auth routes: register, login, logout, me, Google OAuth session."""
import json
import logging
import urllib.request
import uuid
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, HTTPException, Request, Response

from deps import (
    db, hash_password, verify_password,
    create_access_token, create_refresh_token,
    get_current_user,
)
from models import RegisterRequest, LoginRequest, GoogleAuthSession

router = APIRouter()


def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=True, samesite="none", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="none", max_age=604800, path="/")


@router.post("/auth/register")
async def register(req: RegisterRequest, response: Response):
    email = req.email.lower()
    if await db.users.find_one({"email": email}, {"_id": 0}):
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": email,
        "password_hash": hash_password(req.password),
        "name": req.name,
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    _set_auth_cookies(response, create_access_token(user_id, email), create_refresh_token(user_id))
    return {"user_id": user_id, "email": email, "name": req.name, "role": "user", "created_at": user_doc["created_at"]}


@router.post("/auth/login")
async def login(req: LoginRequest, response: Response):
    email = req.email.lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    _set_auth_cookies(
        response,
        create_access_token(user["user_id"], email),
        create_refresh_token(user["user_id"]),
    )
    user.pop("password_hash", None)
    return user


@router.get("/auth/me")
async def get_me(request: Request):
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session:
            expires_at = session["expires_at"]
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at >= datetime.now(timezone.utc):
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                if user:
                    user.pop("password_hash", None)
                    return user
    user = await get_current_user(request)
    return user


@router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out successfully"}


@router.post("/auth/google/session")
async def google_session(req: GoogleAuthSession, response: Response):
    """Exchange Google OAuth session_id for user data (Emergent-managed OAuth)."""
    try:
        http_req = urllib.request.Request(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": req.session_id},
        )
        with urllib.request.urlopen(http_req) as resp:
            data = json.load(resp)

        email = data["email"].lower()
        user = await db.users.find_one({"email": email}, {"_id": 0})

        if not user:
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            user_doc = {
                "user_id": user_id,
                "email": email,
                "name": data.get("name", email.split("@")[0]),
                "role": "user",
                "picture": data.get("picture", ""),
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            await db.users.insert_one(user_doc)
            user = user_doc

        session_token = data["session_token"]
        await db.user_sessions.insert_one({
            "user_id": user["user_id"],
            "session_token": session_token,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc),
        })
        response.set_cookie(
            key="session_token", value=session_token,
            httponly=True, secure=True, samesite="none",
            max_age=604800, path="/",
        )
        user.pop("password_hash", None)
        return user
    except Exception as e:
        logging.error(f"Google auth error: {e}")
        raise HTTPException(status_code=400, detail=f"Google authentication failed: {e}")
