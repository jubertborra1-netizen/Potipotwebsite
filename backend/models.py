"""Pydantic request / response models."""
from typing import List, Optional
from pydantic import BaseModel, Field, EmailStr


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    user_id: str
    email: str
    name: str
    role: str
    created_at: str


class Room(BaseModel):
    room_id: str
    name: str
    description: str
    capacity: int
    price_per_night: float
    amenities: List[str]
    images: List[str]
    available: bool = True
    area_sqm: Optional[int] = None
    base_pax: Optional[int] = None  # base pax covered by the nightly rate; None → auto (2 for small/mid, capacity for ≥10)


class BookingCreate(BaseModel):
    room_id: str
    check_in: str
    check_out: str
    guests: int
    guest_name: str
    guest_email: EmailStr
    guest_phone: str
    special_requests: Optional[str] = ""
    add_ons: Optional[List[str]] = []
    discount_code: Optional[str] = ""


class Booking(BaseModel):
    booking_id: str
    user_id: Optional[str] = None
    room_id: str
    check_in: str
    check_out: str
    guests: int
    guest_name: str
    guest_email: str
    guest_phone: str
    special_requests: str
    add_ons: List[str]
    original_amount: float = 0.0
    discount_code: str = ""
    discount_amount: float = 0.0
    total_amount: float
    payment_status: str
    booking_status: str
    reference_code: str
    created_at: str


class CheckoutRequest(BaseModel):
    booking_id: str
    origin_url: str


class QuoteCheckoutRequest(BaseModel):
    """Stripe checkout for team building / customized quotes (no booking record required)."""
    amount: float = Field(gt=0)
    currency: str = "php"
    description: str
    customer_email: Optional[EmailStr] = None
    origin_url: str
    metadata: Optional[dict] = None


class ContactRequest(BaseModel):
    name: str
    email: EmailStr
    phone: str
    message: str


class GoogleAuthSession(BaseModel):
    session_id: str


class RoleUpdate(BaseModel):
    role: str  # "admin" or "user"


class RoomUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    capacity: Optional[int] = None
    area_sqm: Optional[int] = None
    price_per_night: Optional[float] = None
    amenities: Optional[List[str]] = None
    available: Optional[bool] = None


class ReviewCreate(BaseModel):
    room_id: str
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=1000)
    guest_name: Optional[str] = None
