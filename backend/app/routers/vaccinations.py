from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import Vaccination, VaccinationCreate, VaccinationUpdate
from app.services.db_service import db_service

router = APIRouter(prefix="/api/vaccinations", tags=["Vaccinations"])


@router.get("", response_model=List[Vaccination])
def get_vaccinations(
    pet_id: Optional[str] = Query(None, description="Filter by pet ID"),
    status: Optional[str] = Query(None, description="Filter by status (upcoming, completed, overdue)"),
):
    """Retrieve vaccination and recurring medication records with status indicators."""
    return db_service.list_vaccinations(pet_id=pet_id, status=status)


@router.post("", response_model=Vaccination, status_code=201)
def create_vaccination(vac_in: VaccinationCreate):
    """Register a new vaccination schedule or medication reminder."""
    return db_service.create_vaccination(vac_in.model_dump())


@router.put("/{vac_id}", response_model=Vaccination)
def update_vaccination(vac_id: str, vac_update: VaccinationUpdate):
    """Update vaccination details (e.g., mark as completed, set booster date)."""
    updated = db_service.update_vaccination(vac_id, vac_update.model_dump(exclude_unset=True))
    if updated:
        return updated
    raise HTTPException(status_code=404, detail="Vaccination record not found.")


@router.delete("/{vac_id}", status_code=204)
def delete_vaccination(vac_id: str):
    """Remove a vaccination record."""
    if db_service.delete_vaccination(vac_id):
        return
    raise HTTPException(status_code=404, detail="Vaccination record not found.")
