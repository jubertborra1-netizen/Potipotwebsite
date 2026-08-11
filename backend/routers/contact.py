"""Contact form submission."""
import os
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks

from deps import db, send_email
from models import ContactRequest

router = APIRouter()


@router.post("/contact")
async def submit_contact(req: ContactRequest, background_tasks: BackgroundTasks):
    await db.contact_messages.insert_one({
        "name": req.name,
        "email": req.email,
        "phone": req.phone,
        "message": req.message,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    if os.getenv('SENDGRID_API_KEY'):
        background_tasks.add_task(
            send_email,
            req.email,
            "Thank you for contacting Potipot Gateway Resort",
            f"<p>Dear {req.name},</p><p>Thank you for reaching out. We'll get back to you soon!</p>",
        )

    return {"message": "Thank you for contacting us! We'll get back to you soon."}
