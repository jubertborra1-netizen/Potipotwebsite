"""Room reviews: list, create, aggregate."""
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request

from deps import db, get_current_user
from models import ReviewCreate

router = APIRouter()


@router.get("/reviews/{room_id}")
async def list_reviews(room_id: str):
    reviews = await db.reviews.find({"room_id": room_id, "approved": True}, {"_id": 0}).sort("created_at", -1).to_list(50)
    if not reviews:
        return {"room_id": room_id, "avg_rating": 0, "count": 0, "reviews": []}
    avg = sum(r["rating"] for r in reviews) / len(reviews)
    return {"room_id": room_id, "avg_rating": round(avg, 1), "count": len(reviews), "reviews": reviews}


@router.post("/reviews")
async def create_review(payload: ReviewCreate, request: Request):
    room = await db.rooms.find_one({"room_id": payload.room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    guest_name = payload.guest_name or "Guest"
    try:
        user = await get_current_user(request)
        guest_name = user.get("name") or guest_name
    except HTTPException:
        pass
    doc = {
        "review_id": f"rev_{uuid.uuid4().hex[:10]}",
        "room_id": payload.room_id,
        "rating": payload.rating,
        "comment": payload.comment,
        "guest_name": guest_name,
        "approved": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.reviews.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.get("/reviews-summary/all")
async def all_review_summaries():
    """Aggregate {room_id: {avg_rating, count}} for the rooms list."""
    pipeline = [
        {"$match": {"approved": True}},
        {"$group": {"_id": "$room_id", "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}},
    ]
    result = {}
    async for row in db.reviews.aggregate(pipeline):
        result[row["_id"]] = {"avg_rating": round(row["avg"], 1), "count": row["count"]}
    return result
