"""FastAPI application entry point.
Thin composition layer — all business logic lives in routers/, deps.py, catalog.py, startup.py.
"""
import os
import logging
from pathlib import Path

from fastapi import FastAPI, APIRouter
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from deps import client
from startup import run_startup
from routers import auth, rooms, bookings, admin, payments, contact, reviews, menu, tiktok

# ===== App =====
app = FastAPI()

# All API routes under /api
api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(rooms.router)
api_router.include_router(bookings.router)
api_router.include_router(admin.router)
api_router.include_router(payments.router)
api_router.include_router(contact.router)
api_router.include_router(reviews.router)
api_router.include_router(menu.router)
api_router.include_router(tiktok.router)
app.include_router(api_router)

# Static assets (room photos) at /api/static/*
STATIC_DIR = ROOT_DIR / "static"
STATIC_DIR.mkdir(exist_ok=True)
app.mount("/api/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ.get('FRONTEND_URL', 'http://localhost:3000')],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def _on_startup():
    await run_startup()


@app.on_event("shutdown")
async def _on_shutdown():
    client.close()
