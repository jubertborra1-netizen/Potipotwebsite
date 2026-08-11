"""Rooms: list, get, availability."""
from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, HTTPException

from deps import db
from models import Room
from catalog import ROOMS_SEED

router = APIRouter()

# Canonical display order — mirrors ROOMS_SEED in catalog.py.
_ROOM_ORDER = {r["room_id"]: idx for idx, r in enumerate(ROOMS_SEED)}


@router.get("/rooms", response_model=List[Room])
async def get_rooms():
    rooms = await db.rooms.find({}, {"_id": 0}).to_list(100)
    rooms.sort(key=lambda r: _ROOM_ORDER.get(r.get("room_id"), 9999))
    return rooms


@router.get("/rooms/{room_id}", response_model=Room)
async def get_room(room_id: str):
    room = await db.rooms.find_one({"room_id": room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room


@router.get("/rooms/{room_id}/availability")
async def get_room_availability(room_id: str):
    """List of already-booked date strings (YYYY-MM-DD) for this room."""
    room = await db.rooms.find_one({"room_id": room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    cursor = db.bookings.find(
        {"room_id": room_id, "booking_status": {"$ne": "cancelled"}},
        {"_id": 0, "check_in": 1, "check_out": 1, "payment_status": 1},
    )
    blocked = set()
    async for b in cursor:
        try:
            ci = datetime.fromisoformat(b["check_in"]).date()
            co = datetime.fromisoformat(b["check_out"]).date()
        except (ValueError, KeyError):
            continue
        cur = ci
        while cur < co:
            blocked.add(cur.isoformat())
            cur = cur + timedelta(days=1)
    return {"room_id": room_id, "blocked_dates": sorted(blocked)}
