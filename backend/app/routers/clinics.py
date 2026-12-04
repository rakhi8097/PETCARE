from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from app.models.schemas import Clinic
from app.services.places_service import places_service

router = APIRouter(prefix="/api/clinics", tags=["Veterinary Clinics"])

@router.get("", response_model=List[Clinic])
async def get_nearby_clinics(
    lat: Optional[float] = Query(None, description="User latitude coordinates"),
    lng: Optional[float] = Query(None, description="User longitude coordinates"),
    city: Optional[str] = Query(None, description="City or address name"),
    radius_km: float = Query(15.0, description="Search radius in kilometers")
):
    """
    Search nearby veterinary clinics and 24/7 animal hospitals with real distance,
    ratings, contact phone, and Google Maps directions link.
    """
    try:
        clinics = await places_service.find_nearby_clinics(
            lat=lat,
            lng=lng,
            city=city,
            radius_km=radius_km
        )
        return clinics
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Clinic locator error: {str(e)}")
