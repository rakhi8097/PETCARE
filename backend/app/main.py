import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import pets, medical, vaccinations, vision, chat, clinics, reminders

@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"🐾 [Backend] Starting {settings.PROJECT_NAME} v{settings.VERSION}")
    print(f"🐾 [Backend] Groq RAG API Key configured: {'YES' if bool(settings.GROK_API_KEY) else 'NO (using offline RAG)'}")
    print(f"🐾 [Backend] Vision API Key configured: {'YES' if bool(settings.VISION_API_KEY) else 'NO (using local MobileNetV2)'}")
    print(f"🐾 [Backend] Map Key configured: {'YES' if bool(settings.MAPBOX_ACCESS_TOKEN or settings.GOOGLE_MAPS_API_KEY) else 'NO (using curated fallback)'}")
    print(f"🐾 [Backend] FCM Server Key configured: {'YES' if bool(settings.FCM_SERVER_KEY) else 'NO (using fallback)'}")
    yield
    print(f"🐾 [Backend] Shutting down.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Full-stack AI Pet Care & Management REST API providing computer vision identification, profile-aware pet care guidance, nearby clinic discovery, and automated vaccination reminders.",
    lifespan=lifespan
)

# Enable CORS for Next.js frontend (local dev, LAN mobile, and Vercel production deployments)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if settings.ENVIRONMENT == "production" else ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app|http://localhost:\d+|http://127\.0\.0\.1:\d+|http://(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+:\d+",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(pets.router)
app.include_router(medical.router)
app.include_router(vaccinations.router)
app.include_router(vision.router)
app.include_router(chat.router)
app.include_router(clinics.router)
app.include_router(reminders.router)

@app.get("/")
def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs_url": "/docs",
        "endpoints": [
            "/api/pets",
            "/api/medical-records",
            "/api/vaccinations",
            "/api/vision/detect",
            "/api/chat",
            "/api/clinics",
            "/api/reminders"
        ]
    }

@app.get("/health")
@app.get("/api/v1/health")
def health_check():
    return {
        "status": "healthy",
        "timestamp": os.getenv("CURRENT_TIME", "")
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
