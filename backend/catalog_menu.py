"""Restaurant / All Meals / Bar menu seed.

Kept as an initial `$setOnInsert` seed — once admin edits an item, edits persist.
Frontend fetches from `/api/menu-items` and groups by (tab, section).
"""
from typing import List, Dict, Any

TABS: Dict[str, str] = {
    "restaurant": "Restaurant",
    "meals": "All Meals",
    "bar": "Bar",
}


def _rows(tab: str, section: str, items: List[tuple]) -> List[Dict[str, Any]]:
    return [
        {
            "tab": tab,
            "section": section,
            "name": name,
            "price": float(price),
            "sort_order": i,
        }
        for i, (name, price) in enumerate(items)
    ]


MENU_ITEMS_SEED: List[Dict[str, Any]] = (
    # -------- Restaurant --------
    _rows("restaurant", "All-Day Breakfast", [
        ("Bacon and Egg", 289), ("Burger Steak", 289), ("French Toast & Bacon", 249),
        ("Spanish Omelette", 229), ("Potipot Pancakes", 289), ("Spam and Egg", 249),
        ("Longsilog", 189), ("Tosilog", 189), ("Hotsilog", 169),
        ("Tapsilog", 249), ("Cornsilog", 229),
    ]) +
    _rows("restaurant", "Appetizer", [
        ("French Fries", 149), ("Cheese Sticks", 149), ("Dynamite Chili", 219),
        ("Fish and Chips", 330), ("Onion Rings", 189),
    ]) +
    _rows("restaurant", "Pasta", [
        ("Carbonara", 249), ("Vegetable Lumpia", 220),
        ("Seafood Linguini", 249), ("Spaghetti", 249),
    ]) +
    _rows("restaurant", "Sandwiches", [
        ("Ham and Cheese Melt", 229), ("Grilled Cheese Burger", 249),
        ("Savor's Ultimate Clubhouse", 249),
    ]) +
    _rows("restaurant", "Noodles", [
        ("Pansit Bihon", 289), ("Pansit Bihon-Canton", 320), ("Seafood Pansit Canton", 320),
    ]) +
    _rows("restaurant", "Soup", [
        ("Crab and Corn", 129), ("Cream of Mushroom", 129),
    ]) +
    # -------- All Meals --------
    _rows("meals", "Chicken Entrees", [
        ("Buffalo Wings", 550), ("Lola's Fried Chicken", 580), ("Tinolang Manok", 550),
    ]) +
    _rows("meals", "À la Carte Meals", [
        ("Fried Chicken", 289), ("Chicken Fingers", 259), ("Breaded Porkchop", 259),
        ("Beef Espagnole", 349), ("Potipot Boodle", 1799),
    ]) +
    _rows("meals", "Pork Entrees", [
        ("Bicol Express", 550), ("Grilled Liempo", 450), ("Lechon Kawali", 550),
        ("Pork Sinigang", 650), ("Crispy Pata", 700), ("Pork Adobo", 600),
        ("Pork Sisig", 399), ("Pork Nilaga", 650),
    ]) +
    _rows("meals", "Beef Entrees", [
        ("Bistik Tagalog", 550), ("Bulalo", 650), ("Caldereta", 699),
        ("Kare-Kare", 650), ("Sinigang Beef Ribs", 650), ("Beef Nilaga", 650),
        ("Beef Stir-Fry", 650),
    ]) +
    _rows("meals", "Seafood", [
        ("Grilled Pusit", 500), ("Fish Fillet ala Pobre", 650), ("Buttered Shrimp", 650),
        ("Sinigang na Hipon", 650), ("Fresh Crab (per kg)", 180),
    ]) +
    _rows("meals", "Vegetables", [
        ("Chopsuey", 430), ("Ensaladang Talong", 220), ("Ginataang Gulay", 330),
        ("Pinakbet na Gulay", 330), ("Steamed Vegetables", 220),
    ]) +
    _rows("meals", "Rice", [
        ("Steamed Rice", 30), ("Garlic Rice", 35),
        ("Bowl of Steamed Rice", 150), ("Bowl of Garlic Rice", 175),
    ]) +
    _rows("meals", "Pizza", [
        ("Hawaiian Delight", 440), ("All Cheese", 440),
        ("Cheesy Bacon", 440), ("Savor's Ultimate", 495),
    ]) +
    # -------- Bar --------
    _rows("bar", "Milkshake", [
        ("Fresh Fruits in Season", 105), ("Chocolate Milkshake", 99),
        ("Cookies and Cream", 105), ("Cheesy Milkshake", 105), ("Fresh Cucumber", 99),
    ]) +
    _rows("bar", "Dessert", [
        ("Halo-Halo", 120), ("Mais Con Yelo", 75), ("Banana Split", 120),
        ("Leche Flan", 120), ("Sliced Cake", 120), ("Ice Cream", 99),
    ]) +
    _rows("bar", "Pulutan", [
        ("Kinilaw na Isda", 550), ("Spicy Gambas", 550),
        ("Hotdog al Ajillo", 220), ("Chips", 75),
    ]) +
    _rows("bar", "Beverages", [
        ("Soda (Can)", 75), ("Juice (Can)", 75), ("San Mig Light", 85),
        ("San Mig Pilsen", 85), ("Red Horse", 85),
        ("Iced Tea (Pitcher)", 150), ("Fruit Juice (Pitcher)", 150),
    ]) +
    _rows("bar", "Cocktails", [
        ("Potipot Special", 150), ("Tequila Sunrise", 150), ("Blue Lagoon", 150),
        ("Cuba Libre", 150), ("Long Island Iced Tea", 150), ("Shirley Temple", 150),
    ])
)


def _stable_item_id(tab: str, section: str, name: str) -> str:
    """Stable slug so $setOnInsert lands on the same row across restarts."""
    import re
    slug = re.sub(r"[^a-z0-9]+", "-", f"{tab}-{section}-{name}".lower()).strip("-")
    return f"menu_{slug}"


def seeded_items() -> List[Dict[str, Any]]:
    """Adds a stable item_id to each seed row."""
    out = []
    for row in MENU_ITEMS_SEED:
        out.append({
            "item_id": _stable_item_id(row["tab"], row["section"], row["name"]),
            **row,
        })
    return out
