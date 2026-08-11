"""Startup tasks: seed admin, indexes, room seed, credentials file, Stripe config."""
import os
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path

import stripe

from deps import db, hash_password, verify_password
from catalog import ROOMS_SEED, GALLERIES, RETIRED_ROOM_IDS
from catalog_menu import seeded_items as _menu_seeded_items


async def run_startup() -> None:
    # --- Head/Leader admin ---
    LEADER_EMAIL = "jubertborra1@gmail.com"
    LEADER_PASSWORD = os.environ.get("LEADER_PASSWORD", "PotipotAdmin2026!")
    LEADER_NAME = "Jubert Borra"

    existing_leader = await db.users.find_one({"email": LEADER_EMAIL}, {"_id": 0})
    if existing_leader is None:
        await db.users.insert_one({
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": LEADER_EMAIL,
            "password_hash": hash_password(LEADER_PASSWORD),
            "name": LEADER_NAME,
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    else:
        update = {"role": "admin"}
        if not verify_password(LEADER_PASSWORD, existing_leader.get("password_hash", "")):
            update["password_hash"] = hash_password(LEADER_PASSWORD)
        await db.users.update_one({"email": LEADER_EMAIL}, {"$set": update})

    # --- Additional resort admins (same admin role, same shared password) ---
    ADDITIONAL_ADMINS = [
        ("potipotgateway@gmail.com", "Potipot Gateway"),
        ("colemercy23@gmail.com",    "Mercy Cole"),
    ]
    for email, name in ADDITIONAL_ADMINS:
        existing = await db.users.find_one({"email": email}, {"_id": 0})
        if existing is None:
            await db.users.insert_one({
                "user_id": f"user_{uuid.uuid4().hex[:12]}",
                "email": email,
                "password_hash": hash_password(LEADER_PASSWORD),
                "name": name,
                "role": "admin",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        else:
            update = {"role": "admin"}
            if not verify_password(LEADER_PASSWORD, existing.get("password_hash", "")):
                update["password_hash"] = hash_password(LEADER_PASSWORD)
            await db.users.update_one({"email": email}, {"$set": update})

    # --- Legacy demo admin (keep if exists, don't create new) ---
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@potipotgateway.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email}, {"_id": 0})
    if existing is None:
        await db.users.insert_one({
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    # --- Indexes ---
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.bookings.create_index("booking_id", unique=True)
    await db.rooms.create_index("room_id", unique=True)

    # --- test_credentials.md ---
    credentials_content = f"""# Test Credentials

## Head / Leader Admin (primary)
- Email: jubertborra1@gmail.com
- Password: PotipotAdmin2026!
- Role: admin

## Legacy Demo Admin
- Email: {admin_email}
- Password: {admin_password}
- Role: admin

## API Endpoints
- Login: POST /api/auth/login
- Register: POST /api/auth/register
- Get Current User: GET /api/auth/me
- Google Auth Session: POST /api/auth/google/session
- Google Auth Callback: GET /api/auth/google/callback
- List users (admin): GET /api/admin/users
- Change user role (admin): PATCH /api/admin/users/{{user_id}}/role
"""
    Path("/app/memory").mkdir(exist_ok=True)
    Path("/app/memory/test_credentials.md").write_text(credentials_content)

    # --- Stripe (Flow B: BYOK, PH not supported for claimable sandbox) ---
    stripe.api_key = os.environ.get("STRIPE_SECRET_KEY", "sk_test_emergent")
    logging.info("Stripe configured with shared sandbox key (Flow B).")

    # --- Seed rooms (only on insert; admin edits persist) ---
    for room in ROOMS_SEED:
        await db.rooms.update_one(
            {"room_id": room["room_id"]},
            {"$setOnInsert": room},
            upsert=True,
        )

    # --- Force-sync canonical fields for rooms whose spec changed since first insert.
    # Uses $set so admin edits to *other* fields still persist; only the listed keys are overwritten.
    ROOM_FIELD_SYNC = {
        "room_riverside_attic": {
            "name": "Attic 2",
            "capacity": 25,
            "price_per_night": 20000.0,
            "area_sqm": 120,
            "description": "Located on the third floor, this spacious private room is ideal for families and groups. Features 3 bathrooms with views of the river, garden, and basketball court. Good for 20 guests at ₱20,000, with extra guests charged ₱500/person. Breakfast not included. No kitchen. Cooking is not allowed.",
            "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "River View", "Elevated View", "Cable TV"],
            "base_pax": 20,
        },
        "room_riverside_jpg": {
            "name": "JPG 1-4",
            "description": "Located on the ground floor with river and garden views and private bathrooms. JPG1 has a private patio, while JPG2–4 share a spacious living room. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "price_per_night": 3500.0,
            "capacity": 6,
        },
        "room_beachfront_attic_suite": {
            "name": "Attic 1 – Family Room",
            "description": "Located on the third floor of our Beachfront Villa with access via the second floor. This family room features one couple's room, one spacious room, a private bathroom, and a partial sea view. Minimum of 10 guests, accommodates up to 13 guests. Extra guests beyond 10: ₱500/person. No kitchen. Cooking is not allowed.",
            "price_per_night": 10000.0,
            "capacity": 13,
            "base_pax": 10,
        },
        "room_riverside_dkb": {
            "name": "DKB 1-5",
            "description": "Located on the second floor with river and garden views, private bathrooms, and a shared balcony. DKB5 includes a private balcony. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "capacity": 6,
        },
        "room_loghouse_upper": {
            "name": "Log House B1, B2, B3 & B8",
            "description": "Located on the second floor with a garden view and shared balcony. B1 & B8 have private bathrooms, while B2 & B3 share a bathroom. Minimum of 2 guests, accommodates up to 4 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "capacity": 4,
            "area_sqm": 24,
            "price_per_night": 2800.0,
        },
        "room_loghouse_lower": {
            "name": "Log House B4, B5, B6 & B7",
            "description": "Located on the ground floor with a garden view, private bathroom, and access to a shared living room. Minimum of 2 guests, accommodates up to 4 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "capacity": 4,
            "area_sqm": 24,
            "price_per_night": 2800.0,
        },
        "room_beachfront_2nd": {
            "name": "A Rooms (A2-A5)",
            "description": "Located on the second floor of our Beachfront Villa, the A Rooms feature a private bathroom, a private balcony, and access to a spacious shared balcony overlooking the sea. Minimum occupancy is 2 guests and can accommodate up to 6 guests. Extra guests beyond 2 are charged ₱800 per person, inclusive of breakfast. No kitchen is available, and cooking is not allowed.",
            "capacity": 6,
        },
        "room_wsh_villa": {
            "name": "WSH Villa",
            "description": "Private Stone House WSH Villa — multi-room stay with king bed, full kitchen, dining area and spacious living room. Ideal for small groups who want a whole-house experience. Base 2 pax at ₱4,500 with breakfast; extra pax +₱800/head up to 6 total.",
            "capacity": 6,
            "price_per_night": 4500.0,
        },
        "room_riverside_suite": {
            "name": "Riverview Suite",
            "description": "Located on the ground floor, just across the bridge and a 2-minute walk to the beachfront. Features 3 spacious bedrooms, each with a private bathroom, a living room, a fully equipped kitchen, fish deck, and karaoke area. Good for 20 guests, accommodates up to 25 guests. Extra guests beyond 20: ₱500/person.",
            "capacity": 25,
            "price_per_night": 18000.0,
            "base_pax": 20,
        },
        "room_japanese_style": {
            "name": "Japanese-Inspired Room",
            "description": "Located on the ground floor, this room features a private bathroom and is just steps from the beachfront. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "capacity": 6,
        },
        "room_wsh_villa_suite": {
            "name": "WSH Suite",
            "description": "Located on the ground floor, this suite features 2 bedrooms, a living room, dining area, and private bathrooms for each bedroom. Minimum of 7 guests, accommodates up to 10 guests. Extra guests beyond 7: ₱800/person, inclusive of breakfast. Cooking is not allowed.",
            "capacity": 10,
            "base_pax": 7,
            "price_per_night": 10000.0,
        },
        "room_wsh_3": {
            "name": "WSH 3",
            "description": "Located on the second floor, these Deluxe Rooms offer a pool view, private bathroom, and shared balcony, just a short walk to the beach and restaurant. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "capacity": 6,
            "price_per_night": 4400.0,
        },
        "room_wsh_4": {
            "name": "WSH 4",
            "description": "Located on the second floor, these Deluxe Rooms offer a pool view, private bathroom, and shared balcony, just a short walk to the beach and restaurant. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
            "capacity": 6,
            "price_per_night": 4400.0,
        },
    }
    for room_id, fields in ROOM_FIELD_SYNC.items():
        await db.rooms.update_one({"room_id": room_id}, {"$set": fields})

    # --- Retire merged/removed rooms ---
    if RETIRED_ROOM_IDS:
        await db.rooms.delete_many({"room_id": {"$in": RETIRED_ROOM_IDS}})

    # --- Strip bed-type entries from every room's amenities (idempotent) ---
    BED_AMENITIES = ["Queen Bed", "King Bed", "Double Bed", "Twin Bed", "Multiple Beds", "Single Bed"]
    await db.rooms.update_many(
        {},
        {"$pull": {"amenities": {"$in": BED_AMENITIES}}},
    )

    # --- Sync curated 720p image galleries ---
    for room_id, images in GALLERIES.items():
        await db.rooms.update_one(
            {"room_id": room_id},
            {"$set": {"images": images}},
        )

    # --- Seed restaurant / meals / bar menu items ($setOnInsert; admin edits persist) ---
    await db.menu_items.create_index("item_id", unique=True)
    for item in _menu_seeded_items():
        await db.menu_items.update_one(
            {"item_id": item["item_id"]},
            {"$setOnInsert": item},
            upsert=True,
        )
