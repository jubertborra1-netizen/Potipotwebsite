"""Booking calculation catalogs — kept in sync with frontend/src/lib/catalogs.js."""
from typing import Dict, List, Any

IMG = "/api/static/rooms"

# per_night=True → price × nights × guests
# per_guest=True → price × guests (one-time)
# neither → flat one-time price
ADD_ON_CATALOG: Dict[str, Dict[str, Any]] = {
    # Stay extras
    "breakfast":      {"label": "Daily Breakfast for All Guests", "price": 350.0,   "per_night": True},
    "island_tour":    {"label": "Potipot Island Boat Tour",       "price": 1500.0,  "per_night": False},
    "extra_bed":      {"label": "Extra Bed / Mattress",           "price": 500.0,   "per_night": False},
    # Activities & entertainment
    "karaoke":        {"label": "Karaoke",                        "price": 1500.0,  "per_night": False},
    "bonfire":        {"label": "Bonfire",                        "price": 1000.0,  "per_night": False},
    "massage":        {"label": "Full Body Massage",              "price": 700.0,   "per_guest": True},
    "manicure":       {"label": "Manicure (external therapist)",  "price": 100.0,   "per_guest": True},
    "pedicure":       {"label": "Pedicure (external therapist)",  "price": 100.0,   "per_guest": True},
    "conference":     {"label": "Conference Room (8 hrs)",        "price": 8000.0,  "per_night": False},
    "mobile_bar":     {"label": "Mobile Bar (4 hrs unli shots)",  "price": 250.0,   "per_guest": True},
    "live_band":      {"label": "Live Band (8:30 PM – 1:00 AM)",  "price": 17500.0, "per_night": False},
    "dj":             {"label": "DJ (2 hrs)",                     "price": 12000.0, "per_night": False},
    "fire_dancing":   {"label": "Fire Dancing (2 sets)",          "price": 12000.0, "per_night": False},
}


def apply_addons(add_ons: List[str], nights: int, guests: int) -> float:
    """Return the total add-on cost given a list of add-on keys."""
    total = 0.0
    for key in add_ons or []:
        item = ADD_ON_CATALOG.get(key)
        if not item:
            continue
        if item.get("per_night"):
            total += item["price"] * nights * guests
        elif item.get("per_guest"):
            total += item["price"] * guests
        else:
            total += item["price"]
    return total


# Room seed data — 7 rooms.
ROOMS_SEED: List[Dict[str, Any]] = [
    {
        "room_id": "room_loghouse_upper",
        "name": "Log House B1, B2, B3 & B8",
        "description": "Located on the second floor with a garden view and shared balcony. B1 & B8 have private bathrooms, while B2 & B3 share a bathroom. Minimum of 2 guests, accommodates up to 4 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 4, "area_sqm": 24, "price_per_night": 2800.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Pets Allowed"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_loghouse_lower",
        "name": "Log House B4, B5, B6 & B7",
        "description": "Located on the ground floor with a garden view, private bathroom, and access to a shared living room. Minimum of 2 guests, accommodates up to 4 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 4, "area_sqm": 24, "price_per_night": 2800.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Pets Allowed"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_beachfront_attic_suite",
        "name": "Attic 1 – Family Room",
        "description": "Located on the third floor of our Beachfront Villa, Attic 1 is a spacious family room with access through the second floor. Minimum occupancy is 10 guests and can accommodate up to 13 guests. Extra guests beyond 10 are charged ₱500 per person. The room features a private bathroom and offers a cozy space with a partial sea view. No kitchen is available, and cooking is not allowed.",
        "capacity": 13, "area_sqm": 22, "price_per_night": 10000.0,
        "base_pax": 10,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Ocean View", "Beach Access"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_riverside_dkb",
        "name": "DKB 1-5",
        "description": "Located on the second floor with river and garden views, private bathrooms, and a shared balcony. DKB5 includes a private balcony. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 6, "area_sqm": 22, "price_per_night": 3500.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "River View"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_riverside_jpg",
        "name": "JPG Ground Floor",
        "description": "Riverside JPG ground-floor room — modern interior with a queen bed, wooden dresser, sliding doors and warm ambient lighting. Cozy and quiet, perfect for couples.",
        "capacity": 2, "area_sqm": 18, "price_per_night": 3500.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "River View"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_riverside_suite",
        "name": "Riverview Suite",
        "description": "Located on the ground floor, just across the bridge and a 2-minute walk to the beachfront. Features 3 spacious bedrooms, each with a private bathroom, a living room, a fully equipped kitchen, fish deck, and karaoke area. Good for 20 guests, accommodates up to 25 guests. Extra guests beyond 20: ₱500/person.",
        "capacity": 25, "area_sqm": 140, "price_per_night": 18000.0,
        "base_pax": 20,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Kitchen", "Living Area", "River View", "Cable TV"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_beachfront_2nd",
        "name": "A Rooms (A2-A5)",
        "description": "Located on the second floor, these rooms feature a private bathroom, private balcony, and access to a shared sea-view balcony. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 6, "area_sqm": 25, "price_per_night": 3500.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Beach Access"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_big_house_a_2nd",
        "name": "Big House 2nd Floor A",
        "description": "Second-floor room of Big House A — a beachfront-facing unit with warm hardwood floors, canopy queen bed and stroll-down access to the shore. Cozy for couples or a small family.",
        "capacity": 5, "area_sqm": 25, "price_per_night": 3500.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Beach Access"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_wsh_villa_suite",
        "name": "WSH Suite",
        "description": "Located on the ground floor, this suite features 2 bedrooms, a living room, dining area, and private bathrooms for each bedroom. Minimum of 7 guests, accommodates up to 10 guests. Extra guests beyond 7: ₱800/person, inclusive of breakfast. Cooking is not allowed.",
        "capacity": 10, "area_sqm": 120, "price_per_night": 10000.0,
        "base_pax": 7,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Kitchen", "Living Area", "Breakfast Included"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_wsh_3",
        "name": "WSH 3",
        "description": "Located on the second floor, these Deluxe Rooms offer a pool view, private bathroom, and shared balcony, just a short walk to the beach and restaurant. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 6, "area_sqm": 28, "price_per_night": 4400.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Breakfast Included"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_wsh_4",
        "name": "WSH 4",
        "description": "Located on the second floor, these Deluxe Rooms offer a pool view, private bathroom, and shared balcony, just a short walk to the beach and restaurant. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 6, "area_sqm": 28, "price_per_night": 4400.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Breakfast Included"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_riverside_attic",
        "name": "Attic 2 3rd Floor",
        "description": "Third-floor riverside attic ensemble sleeping up to 20 — expansive multi-mat setup under vaulted wooden ceilings with a shared living area, TV lounge and river view. Ideal for large barkada retreats and family reunions.",
        "capacity": 20, "area_sqm": 120, "price_per_night": 18000.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "River View", "Elevated View", "Cable TV"],
        "images": [], "available": True,
    },
    {
        "room_id": "room_japanese_style",
        "name": "Japanese-Inspired Room",
        "description": "Located on the ground floor, this room features a private bathroom and is just steps from the beachfront. Minimum of 2 guests, accommodates up to 6 guests. Extra guests beyond 2: ₱800/person, inclusive of breakfast. No kitchen. Cooking is not allowed.",
        "capacity": 6, "area_sqm": 24, "price_per_night": 3500.0,
        "amenities": ["Air Conditioning", "Wi-Fi", "Hot/Cold Shower", "Cable TV", "Pets Allowed"],
        "images": [], "available": True,
    },
]

# room_id → list of static file paths under /api/static/rooms/
GALLERIES: Dict[str, List[str]] = {
    "room_loghouse_upper":             [f"{IMG}/loghouse/loghouse-2.jpg", f"{IMG}/loghouse/loghouse-upper-1.jpg"],
    "room_loghouse_lower":             [f"{IMG}/loghouse/loghouse-upper-1.jpg", f"{IMG}/loghouse/loghouse-2.jpg"],
    "room_japanese_style":             [f"{IMG}/japanese/japanese-1.jpg"],
    "room_riverside_dkb":              [f"{IMG}/riverside/dkb-1.jpg"],
    "room_riverside_jpg":              [f"{IMG}/riverside/jpg-ground-1.jpg"],
    "room_riverside_suite":            [
        f"{IMG}/riverside/riverside-suite-bedroom.jpg",
        f"{IMG}/riverside/riverside-suite-living.jpg",
        "https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/tsq4muyx_image.webp",
        "https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/p4h36vrn_image.webp",
        "https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/u245emyz_image.webp",
    ],
    "room_beachfront_2nd":             [f"{IMG}/big-house-a/a1-hero.jpg", f"{IMG}/big-house-a/big-house-a-1.jpg"],
    "room_big_house_a_2nd":            [f"{IMG}/big-house-a/big-house-a-1.jpg"],
    "room_wsh_villa_suite":            [f"{IMG}/stone-house/stone-house-1.jpg", f"{IMG}/stone-house/stone-house-2.jpg"],
    "room_wsh_3":                      [f"{IMG}/stone-house/wsh-3.jpg"],
    "room_wsh_4":                      ["https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/d80w4ga6_image.webp"],
    "room_riverside_attic":            [f"{IMG}/riverside-attic/attic2-3f-1.jpg", f"{IMG}/riverside-attic/riverside-attic-1.jpg", f"{IMG}/riverside-attic/riverside-attic-2.jpg"],
    "room_beachfront_attic_suite":     [f"{IMG}/beachfront-attic/beachfront-attic-1.jpg"],
}

# Legacy room_ids that must be removed (merged / retired).
RETIRED_ROOM_IDS: List[str] = [
    "room_wsh_villa_deluxe",             # merged into room_wsh_villa
    "room_wsh_suite_ground",             # merged into room_wsh_villa
    "room_wsh_villa",                    # retired — replaced by WSH Suite / WSH 3 / WSH 4
    "room_beachfront_attic",             # replaced by Attic 1 only
    "room_beachfront_attic_ensemble",    # Attic 2 removed from Beachfront Villa
    "room_loghouse_double",              # replaced by Upper Log House
    "room_loghouse_higher",              # renamed / consolidated into Upper Log House
    "room_riverside_double",             # replaced by DKB Room + JPG Room
]

# Promo codes — kept in sync with frontend PROMO_CODES map.
PROMO_CODES: Dict[str, Dict[str, Any]] = {
    "WELCOME10": {"rate": 0.10, "min_nights": None, "min_guests": None, "min_days_ahead": None},
    "STAY3":     {"rate": 0.20, "min_nights": 3,    "min_guests": None, "min_days_ahead": None},
    "FAMILY15":  {"rate": 0.15, "min_nights": None, "min_guests": 4,    "min_days_ahead": None},
    "EARLY20":   {"rate": 0.20, "min_nights": None, "min_guests": None, "min_days_ahead": 3},
}


def promo_eligible(code: str, nights: int, guests: int, days_ahead: int) -> bool:
    p = PROMO_CODES.get(code)
    if not p:
        return False
    if p["min_nights"] is not None and nights < p["min_nights"]:
        return False
    if p["min_guests"] is not None and guests < p["min_guests"]:
        return False
    if p["min_days_ahead"] is not None and days_ahead < p["min_days_ahead"]:
        return False
    return True

    return True
