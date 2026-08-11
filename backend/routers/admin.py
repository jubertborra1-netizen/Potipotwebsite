"""Admin: bookings, users, contact messages, stats, room CRUD."""
from fastapi import APIRouter, HTTPException, Request

from deps import db, get_current_admin
from models import RoleUpdate, RoomUpdate

router = APIRouter()


@router.get("/admin/bookings")
async def admin_list_bookings(request: Request):
    await get_current_admin(request)
    bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    room_names = {r["room_id"]: r["name"] async for r in db.rooms.find({}, {"_id": 0, "room_id": 1, "name": 1})}
    for b in bookings:
        b["room_name"] = room_names.get(b.get("room_id"), b.get("room_id"))
    return bookings


@router.patch("/admin/bookings/{booking_id}")
async def admin_update_booking(booking_id: str, payload: dict, request: Request):
    await get_current_admin(request)
    allowed = {k: v for k, v in payload.items() if k in {"booking_status", "payment_status"}}
    if not allowed:
        raise HTTPException(status_code=400, detail="No updatable fields provided")
    result = await db.bookings.update_one({"booking_id": booking_id}, {"$set": allowed})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {"updated": True, **allowed}


@router.get("/admin/contact-messages")
async def admin_list_contact_messages(request: Request):
    await get_current_admin(request)
    return await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@router.get("/admin/users")
async def admin_list_users(request: Request):
    await get_current_admin(request)
    return await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(500)


@router.patch("/admin/users/{user_id}/role")
async def admin_update_user_role(user_id: str, payload: RoleUpdate, request: Request):
    admin = await get_current_admin(request)
    if payload.role not in {"admin", "user"}:
        raise HTTPException(status_code=400, detail="Role must be 'admin' or 'user'")
    target = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target["email"] == "jubertborra1@gmail.com" and payload.role != "admin":
        raise HTTPException(status_code=403, detail="Cannot demote the head admin")
    if admin["user_id"] == user_id and payload.role != "admin":
        remaining = await db.users.count_documents({"role": "admin", "user_id": {"$ne": user_id}})
        if remaining == 0:
            raise HTTPException(status_code=400, detail="Cannot demote yourself — you are the last admin")
    await db.users.update_one({"user_id": user_id}, {"$set": {"role": payload.role}})
    return {"user_id": user_id, "role": payload.role}


@router.get("/admin/stats")
async def admin_stats(request: Request):
    await get_current_admin(request)
    total_bookings = await db.bookings.count_documents({})
    paid = await db.bookings.count_documents({"payment_status": "paid"})
    pending = await db.bookings.count_documents({"payment_status": "pending"})
    total_messages = await db.contact_messages.count_documents({})
    revenue = 0.0
    async for b in db.bookings.find({"payment_status": "paid"}, {"_id": 0, "total_amount": 1}):
        revenue += float(b.get("total_amount") or 0)
    return {
        "total_bookings": total_bookings,
        "paid_bookings": paid,
        "pending_bookings": pending,
        "total_contact_messages": total_messages,
        "total_revenue_php": round(revenue, 2),
    }


@router.patch("/admin/rooms/{room_id}")
async def admin_update_room(room_id: str, payload: RoomUpdate, request: Request):
    await get_current_admin(request)
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No updatable fields provided")
    result = await db.rooms.update_one({"room_id": room_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Room not found")
    return await db.rooms.find_one({"room_id": room_id}, {"_id": 0})


# ------------------ Head-admin-only: Stripe mock toggle ------------------
HEAD_ADMIN_EMAIL = "jubertborra1@gmail.com"


async def _require_head_admin(request):
    admin = await get_current_admin(request)
    if (admin.get("email") or "").lower() != HEAD_ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Head admin only")
    return admin


@router.get("/admin/mock-stripe")
async def admin_get_mock_stripe_status(request: Request):
    await get_current_admin(request)  # any admin can view
    import os as _os
    override = await db.settings.find_one({"key": "mock_stripe"}, {"_id": 0})
    return {
        "env_default": _os.environ.get("MOCK_STRIPE", "").lower() in {"1", "true", "yes"},
        "runtime_override": None if override is None else bool(override.get("value")),
        "effective": (override["value"] if override and isinstance(override.get("value"), bool)
                      else _os.environ.get("MOCK_STRIPE", "").lower() in {"1", "true", "yes"}),
    }


@router.post("/admin/mock-stripe")
async def admin_toggle_mock_stripe(payload: dict, request: Request):
    """Head-admin-only. Body: {"enabled": true|false|null}. null clears the override (falls back to env)."""
    await _require_head_admin(request)
    enabled = payload.get("enabled")
    if enabled is None:
        await db.settings.delete_one({"key": "mock_stripe"})
        return {"runtime_override": None, "message": "Override cleared — using env default"}
    if not isinstance(enabled, bool):
        raise HTTPException(status_code=400, detail="`enabled` must be true, false, or null")
    await db.settings.update_one(
        {"key": "mock_stripe"},
        {"$set": {"key": "mock_stripe", "value": enabled}},
        upsert=True,
    )
    return {"runtime_override": enabled, "message": f"MOCK_STRIPE runtime override set to {enabled}"}
