import os
from typing import List
from pydantic import BaseModel
from dotenv import load_dotenv

# Load .env if present (resolve relative to backend root)
_ENV_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
load_dotenv(_ENV_PATH)


def _parse_cors_origins() -> List[str]:
    raw = os.getenv("CORS_ORIGINS", "")
    origins = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    if frontend_url:
        origins.append(frontend_url)
    if raw:
        for item in raw.split(","):
            cleaned = item.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
    return origins


class Settings(BaseModel):
    PROJECT_NAME: str = "AI-Powered Smart Pet Care and Management System"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    PORT: int = int(os.getenv("PORT", 8000))
    HOST: str = os.getenv("HOST", "0.0.0.0")

    # CORS
    CORS_ORIGINS: List[str] = _parse_cors_origins()
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "")

    # Grok (xAI) API
    GROK_API_KEY: str = os.getenv("GROK_API_KEY", "")
    GROK_BASE_URL: str = os.getenv("GROK_BASE_URL", "https://api.x.ai/v1")
    GROK_MODEL: str = os.getenv("GROK_MODEL", "grok-2-latest")

    # Legacy fallback
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # External APIs
    GOOGLE_MAPS_API_KEY: str = os.getenv("GOOGLE_MAPS_API_KEY", "")
    MAPBOX_ACCESS_TOKEN: str = os.getenv("MAPBOX_ACCESS_TOKEN", "")

    # Supabase (Auth + PostgreSQL)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_ANON_KEY: str = os.getenv("SUPABASE_ANON_KEY", "")
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    SUPABASE_DB_URL: str = os.getenv("SUPABASE_DB_URL", "")

    # Hugging Face Breed Classifier
    HF_BREED_MODEL: str = os.getenv("HF_BREED_MODEL", "firstoff/animalmind-breed-classifier")

    # Server-Side Vision API (Strictly private backend use only)
    VISION_API_KEY: str = os.getenv("VISION_API_KEY", "")
    VISION_BASE_URL: str = os.getenv("VISION_BASE_URL", "https://api.groq.com/openai/v1")
    VISION_MODEL: str = os.getenv("VISION_MODEL", "qwen/qwen3.8-27b")

    # Firebase Cloud Messaging
    FCM_SERVER_KEY: str = os.getenv("FCM_SERVER_KEY", "")
    FIREBASE_CREDENTIALS_PATH: str = os.getenv("FIREBASE_CREDENTIALS_PATH", "")


settings = Settings()
