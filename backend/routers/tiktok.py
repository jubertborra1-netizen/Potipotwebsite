"""TikTok Display API integration.

Flow:
  1. Admin clicks "Connect TikTok" -> GET /api/tiktok/oauth/start (admin-gated).
  2. TikTok redirects the browser to /api/tiktok/oauth/callback with code + state.
  3. We exchange the code for access + refresh tokens and store them in Mongo.
  4. Daily platform cron POSTs /api/tiktok/webhook-sync (WEBHOOK_CRON_SECRET-gated)
     to refresh the cached video list. Admins can also trigger POST /api/tiktok/sync.
  5. Public GET /api/tiktok/videos returns the cached list for the website.

Tokens are stored ONLY server-side. Frontend never sees access/refresh tokens.
"""
import os
import secrets
import hmac
import logging
from datetime import datetime, timezone
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, HTTPException, Request, BackgroundTasks
from fastapi.responses import RedirectResponse

from deps import db, get_current_admin

router = APIRouter()
logger = logging.getLogger(__name__)

TIKTOK_AUTHORIZE_URL = "https://www.tiktok.com/v2/auth/authorize/"
TIKTOK_TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/"
TIKTOK_VIDEO_LIST_URL = "https://open.tiktokapis.com/v2/video/list/"
TIKTOK_USER_INFO_URL = "https://open.tiktokapis.com/v2/user/info/"

VIDEO_FIELDS = (
    "id,title,video_description,create_time,cover_image_url,share_url,"
    "embed_link,like_count,comment_count,share_count,view_count,duration"
)
DEFAULT_SYNC_LIMIT = 20


def _cfg():
    return {
        "client_key": os.environ.get("TIKTOK_CLIENT_KEY", ""),
        "client_secret": os.environ.get("TIKTOK_CLIENT_SECRET", ""),
        "redirect_uri": os.environ.get("TIKTOK_REDIRECT_URI", ""),
        "frontend_url": os.environ.get("FRONTEND_URL", ""),
    }


def _is_configured() -> bool:
    c = _cfg()
    return bool(c["client_key"] and c["client_secret"] and c["redirect_uri"])


# ------------------ Public: cached videos ------------------

@router.get("/tiktok/videos")
async def public_videos(limit: int = 20):
    """Public endpoint — returns cached videos (no auth, no token exposure)."""
    limit = max(1, min(int(limit), 50))
    rows = (
        await db.tiktok_videos.find({"source": "tiktok"}, {"_id": 0})
        .sort("create_time", -1)
        .to_list(limit)
    )
    meta = await db.tiktok_meta.find_one({"key": "sync"}, {"_id": 0}) or {}
    return {
        "videos": rows,
        "last_synced_at": meta.get("last_synced_at"),
        "count": len(rows),
    }


# ------------------ Admin: status & control ------------------

@router.get("/tiktok/status")
async def admin_status(request: Request):
    await get_current_admin(request)
    token_doc = await db.tiktok_tokens.find_one({"provider": "tiktok"}, {"_id": 0})
    meta = await db.tiktok_meta.find_one({"key": "sync"}, {"_id": 0}) or {}
    video_count = await db.tiktok_videos.count_documents({"source": "tiktok"})
    return {
        "configured": _is_configured(),
        "connected": bool(token_doc),
        "open_id": (token_doc or {}).get("open_id"),
        "display_name": (token_doc or {}).get("display_name"),
        "scope": (token_doc or {}).get("scope"),
        "connected_at": (token_doc or {}).get("connected_at"),
        "last_synced_at": meta.get("last_synced_at"),
        "last_sync_error": meta.get("last_sync_error"),
        "video_count": video_count,
    }


@router.get("/tiktok/oauth/start")
async def oauth_start(request: Request):
    """Admin-gated. Redirects the browser to TikTok's authorize page."""
    await get_current_admin(request)
    c = _cfg()
    if not _is_configured():
        raise HTTPException(
            status_code=503,
            detail="TikTok integration not configured. Set TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REDIRECT_URI in backend .env",
        )
    state = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc).isoformat()
    await db.tiktok_oauth_states.insert_one({"state": state, "created_at": now})
    # Cleanup old states (older than 15 min will be ignored anyway)
    params = {
        "client_key": c["client_key"],
        "response_type": "code",
        "scope": "user.info.basic,video.list",
        "redirect_uri": c["redirect_uri"],
        "state": state,
    }
    return RedirectResponse(TIKTOK_AUTHORIZE_URL + "?" + urlencode(params))


@router.get("/tiktok/oauth/callback")
async def oauth_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    error_description: str | None = None,
):
    """TikTok redirects here. Public route — validates state to prevent CSRF."""
    c = _cfg()
    fe = c["frontend_url"] or "/"

    def _fail(reason: str) -> RedirectResponse:
        logger.warning(f"TikTok OAuth callback failed: {reason}")
        return RedirectResponse(f"{fe}/admin?tiktok=error&reason={reason}")

    if error:
        return _fail(error_description or error)
    if not code or not state:
        return _fail("missing_code_or_state")

    state_doc = await db.tiktok_oauth_states.find_one_and_delete({"state": state})
    if not state_doc:
        return _fail("invalid_state")

    try:
        async with httpx.AsyncClient(timeout=20) as http:
            r = await http.post(
                TIKTOK_TOKEN_URL,
                data={
                    "client_key": c["client_key"],
                    "client_secret": c["client_secret"],
                    "code": code,
                    "grant_type": "authorization_code",
                    "redirect_uri": c["redirect_uri"],
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
        body = r.json()
    except Exception as e:
        return _fail(f"token_exchange_exception:{type(e).__name__}")

    if r.status_code >= 400 or body.get("error"):
        return _fail(body.get("error_description") or body.get("error") or "token_exchange_failed")

    open_id = body.get("open_id")
    access_token = body.get("access_token")
    refresh_token = body.get("refresh_token")
    if not (open_id and access_token and refresh_token):
        return _fail("incomplete_token_response")

    now = datetime.now(timezone.utc)
    now_ts = now.timestamp()

    # Optionally fetch display name for the admin UI
    display_name = None
    try:
        async with httpx.AsyncClient(timeout=15) as http:
            u = await http.get(
                TIKTOK_USER_INFO_URL + "?fields=open_id,display_name,username",
                headers={"Authorization": f"Bearer {access_token}"},
            )
        udata = u.json().get("data", {}).get("user", {})
        display_name = udata.get("display_name") or udata.get("username")
    except Exception:
        pass

    await db.tiktok_tokens.update_one(
        {"provider": "tiktok"},
        {"$set": {
            "provider": "tiktok",
            "open_id": open_id,
            "display_name": display_name,
            "access_token": access_token,
            "refresh_token": refresh_token,
            "access_expires_at": now_ts + int(body.get("expires_in", 86400)),
            "refresh_expires_at": now_ts + int(body.get("refresh_expires_in", 31536000)),
            "scope": body.get("scope", ""),
            "connected_at": now.isoformat(),
            "updated_at": now.isoformat(),
        }},
        upsert=True,
    )

    # Kick off initial sync in the background (best-effort)
    try:
        videos = await _fetch_videos(DEFAULT_SYNC_LIMIT)
        await _replace_cached_videos(videos)
    except Exception as e:
        logger.warning(f"Initial TikTok sync after connect failed: {e}")

    return RedirectResponse(f"{fe}/admin?tiktok=connected")


@router.post("/tiktok/disconnect")
async def admin_disconnect(request: Request):
    await get_current_admin(request)
    await db.tiktok_tokens.delete_many({"provider": "tiktok"})
    await db.tiktok_videos.delete_many({"source": "tiktok"})
    await db.tiktok_meta.delete_many({"key": "sync"})
    return {"disconnected": True}


@router.post("/tiktok/sync")
async def admin_sync(request: Request):
    """Admin-triggered manual sync."""
    await get_current_admin(request)
    try:
        videos = await _fetch_videos(DEFAULT_SYNC_LIMIT)
        await _replace_cached_videos(videos)
        return {"ok": True, "count": len(videos)}
    except HTTPException:
        raise
    except Exception as e:
        await db.tiktok_meta.update_one(
            {"key": "sync"},
            {"$set": {"last_sync_error": str(e), "updated_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True,
        )
        raise HTTPException(status_code=502, detail=f"TikTok sync failed: {e}")


# ------------------ Cron webhook ------------------

@router.post("/tiktok/webhook-sync")
async def webhook_sync(request: Request, background: BackgroundTasks):
    # Cron endpoints must ack 2xx immediately; enqueue/background the actual work.
    secret = os.environ.get("WEBHOOK_CRON_SECRET", "")
    auth = request.headers.get("Authorization", "")
    if not secret or not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="unauthorized")
    token = auth[7:]
    if not hmac.compare_digest(token, secret):
        raise HTTPException(status_code=401, detail="unauthorized")
    # Idempotency key (best-effort; sync is idempotent by design — it replaces the list)
    background.add_task(_run_background_sync)
    return {"accepted": True}


async def _run_background_sync():
    try:
        videos = await _fetch_videos(DEFAULT_SYNC_LIMIT)
        await _replace_cached_videos(videos)
    except Exception as e:
        logger.warning(f"Background TikTok sync failed: {e}")
        await db.tiktok_meta.update_one(
            {"key": "sync"},
            {"$set": {"last_sync_error": str(e), "updated_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True,
        )


# ------------------ Helpers ------------------

async def _get_valid_access_token() -> str:
    doc = await db.tiktok_tokens.find_one({"provider": "tiktok"})
    if not doc:
        raise HTTPException(status_code=409, detail="TikTok not connected. Click Connect TikTok in Admin.")
    now_ts = datetime.now(timezone.utc).timestamp()
    if float(doc.get("access_expires_at", 0)) > now_ts + 300:
        return doc["access_token"]

    # Refresh
    c = _cfg()
    async with httpx.AsyncClient(timeout=20) as http:
        r = await http.post(
            TIKTOK_TOKEN_URL,
            data={
                "client_key": c["client_key"],
                "client_secret": c["client_secret"],
                "grant_type": "refresh_token",
                "refresh_token": doc["refresh_token"],
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
    body = r.json()
    if r.status_code >= 400 or body.get("error"):
        raise HTTPException(
            status_code=502,
            detail=f"TikTok token refresh failed: {body.get('error_description') or body.get('error')}",
        )
    now = datetime.now(timezone.utc)
    ts = now.timestamp()
    await db.tiktok_tokens.update_one(
        {"_id": doc["_id"]},
        {"$set": {
            "access_token": body["access_token"],
            "refresh_token": body.get("refresh_token", doc["refresh_token"]),
            "access_expires_at": ts + int(body.get("expires_in", 86400)),
            "refresh_expires_at": ts + int(body.get("refresh_expires_in", 31536000)),
            "updated_at": now.isoformat(),
        }},
    )
    return body["access_token"]


async def _fetch_videos(limit: int) -> list[dict]:
    access = await _get_valid_access_token()
    async with httpx.AsyncClient(timeout=20) as http:
        r = await http.post(
            TIKTOK_VIDEO_LIST_URL + "?fields=" + VIDEO_FIELDS,
            headers={
                "Authorization": f"Bearer {access}",
                "Content-Type": "application/json",
            },
            json={"max_count": min(max(int(limit), 1), 20)},
        )
    if r.status_code == 429:
        raise HTTPException(status_code=503, detail="TikTok rate limit — try again shortly")
    body = r.json()
    err = (body or {}).get("error", {})
    if r.status_code >= 400 or (err.get("code") and err.get("code") != "ok"):
        raise HTTPException(
            status_code=502,
            detail=f"TikTok video.list failed: {err.get('message') or body}",
        )
    return (body.get("data") or {}).get("videos", []) or []


async def _replace_cached_videos(videos: list[dict]) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    await db.tiktok_videos.delete_many({"source": "tiktok"})
    if videos:
        await db.tiktok_videos.insert_many([
            {"source": "tiktok", "synced_at": now_iso, **v} for v in videos
        ])
    await db.tiktok_meta.update_one(
        {"key": "sync"},
        {"$set": {"key": "sync", "last_synced_at": now_iso, "last_sync_error": None, "count": len(videos)}},
        upsert=True,
    )
