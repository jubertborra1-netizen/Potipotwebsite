"""Restaurant / All Meals / Bar menu — public list + admin CRUD."""
import uuid
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from deps import db, get_current_admin
from catalog_menu import TABS

router = APIRouter()


# ---------- Models ----------
class MenuItemCreate(BaseModel):
    tab: str = Field(..., description="restaurant | meals | bar")
    section: str = Field(..., min_length=1, max_length=120)
    name: str = Field(..., min_length=1, max_length=200)
    price: float = Field(..., ge=0)
    sort_order: Optional[int] = 0


class MenuItemUpdate(BaseModel):
    tab: Optional[str] = None
    section: Optional[str] = Field(None, min_length=1, max_length=120)
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    price: Optional[float] = Field(None, ge=0)
    sort_order: Optional[int] = None


# ---------- Public: list all menu items ----------
@router.get("/menu-items")
async def list_menu_items():
    """Public. Returns all menu items grouped by tab → section → items."""
    items = await db.menu_items.find({}, {"_id": 0}).to_list(1000)
    items.sort(key=lambda x: (x.get("tab", ""), x.get("section", ""), x.get("sort_order", 0), x.get("name", "")))

    grouped: dict = {}
    for it in items:
        tab = it.get("tab", "restaurant")
        section = it.get("section", "Misc")
        grouped.setdefault(tab, {"label": TABS.get(tab, tab.title()), "sections": {}})
        grouped[tab]["sections"].setdefault(section, []).append(it)

    # Flatten sections dict into ordered list to preserve encounter order.
    out = {}
    for tab, blk in grouped.items():
        out[tab] = {
            "label": blk["label"],
            "sections": [
                {"title": title, "items": items_}
                for title, items_ in blk["sections"].items()
            ],
        }
    return out


# ---------- Admin: create ----------
@router.post("/admin/menu-items")
async def admin_create_menu_item(payload: MenuItemCreate, request: Request):
    await get_current_admin(request)
    if payload.tab not in TABS:
        raise HTTPException(status_code=400, detail=f"tab must be one of {list(TABS.keys())}")
    item = {
        "item_id": f"menu_{uuid.uuid4().hex[:10]}",
        "tab": payload.tab,
        "section": payload.section.strip(),
        "name": payload.name.strip(),
        "price": float(payload.price),
        "sort_order": int(payload.sort_order or 0),
    }
    await db.menu_items.insert_one({**item})
    # remove the mongo-added _id before returning
    item.pop("_id", None)
    return item


# ---------- Admin: update ----------
@router.patch("/admin/menu-items/{item_id}")
async def admin_update_menu_item(item_id: str, payload: MenuItemUpdate, request: Request):
    await get_current_admin(request)
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No updatable fields provided")
    if "tab" in updates and updates["tab"] not in TABS:
        raise HTTPException(status_code=400, detail=f"tab must be one of {list(TABS.keys())}")
    for k in ("section", "name"):
        if k in updates and isinstance(updates[k], str):
            updates[k] = updates[k].strip()
    result = await db.menu_items.update_one({"item_id": item_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return await db.menu_items.find_one({"item_id": item_id}, {"_id": 0})


# ---------- Admin: delete ----------
@router.delete("/admin/menu-items/{item_id}")
async def admin_delete_menu_item(item_id: str, request: Request):
    await get_current_admin(request)
    result = await db.menu_items.delete_one({"item_id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return {"deleted": True, "item_id": item_id}
