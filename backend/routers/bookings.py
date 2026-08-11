"""Bookings: create, list-mine, get-by-id."""
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request

from deps import db, get_current_user, get_current_user_optional
from models import BookingCreate, Booking
from catalog import apply_addons, PROMO_CODES, promo_eligible

router = APIRouter()


@router.post("/bookings", response_model=Booking)
async def create_booking(req: BookingCreate, request: Request):
    user = await get_current_user_optional(request)

    room = await db.rooms.find_one({"room_id": req.room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    check_in = datetime.fromisoformat(req.check_in)
    check_out = datetime.fromisoformat(req.check_out)
    nights = (check_out - check_in).days
    subtotal = room["price_per_night"] * nights
    subtotal += apply_addons(req.add_ons or [], nights=nights, guests=req.guests)

    # Discount
    discount_code = (req.discount_code or "").strip().upper()
    discount_amount = 0.0
    days_ahead = (check_in - datetime.now(timezone.utc).replace(tzinfo=None)).days
    if discount_code and promo_eligible(discount_code, nights=nights, guests=req.guests, days_ahead=days_ahead):
        discount_amount = round(subtotal * PROMO_CODES[discount_code]["rate"], 2)
    else:
        discount_code = ""

    total = max(0.0, round(subtotal - discount_amount, 2))
    booking_doc = {
        "booking_id": f"booking_{uuid.uuid4().hex[:8]}",
        "user_id": user["user_id"] if user else None,
        "room_id": req.room_id,
        "check_in": req.check_in,
        "check_out": req.check_out,
        "guests": req.guests,
        "guest_name": req.guest_name,
        "guest_email": req.guest_email,
        "guest_phone": req.guest_phone,
        "special_requests": req.special_requests or "",
        "add_ons": req.add_ons or [],
        "original_amount": subtotal,
        "discount_code": discount_code,
        "discount_amount": discount_amount,
        "total_amount": total,
        "payment_status": "pending",
        "booking_status": "pending",
        "reference_code": f"PG{uuid.uuid4().hex[:6].upper()}",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.bookings.insert_one(booking_doc)
    return booking_doc


@router.get("/bookings")
async def get_bookings(request: Request):
    user = await get_current_user(request)
    return await db.bookings.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(100)


@router.get("/bookings/{booking_id}")
async def get_booking(booking_id: str):
    booking = await db.bookings.find_one({"booking_id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking
