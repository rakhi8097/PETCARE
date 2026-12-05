from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import Pet, PetCreate, PetUpdate
from app.services.db_service import db_service

router = APIRouter(prefix="/api/pets", tags=["Pets"])


@router.get("", response_model=List[Pet])
def get_all_pets(species: Optional[str] = Query(None, description="Filter by species (e.g. Dog, Cat)")):
    """List all registered pet profiles, optionally filtered by species."""
    return db_service.list_pets(species=species)


@router.get("/{pet_id}", response_model=Pet)
def get_pet_by_id(pet_id: str):
    """Retrieve details of a single pet profile."""
    pet = db_service.get_pet(pet_id)
    if pet:
        return pet
    raise HTTPException(status_code=404, detail="Pet profile not found.")


@router.post("", response_model=Pet, status_code=201)
def create_pet(pet_in: PetCreate):
    """Register a new pet profile (including optional photo URL or uploaded data URL)."""
    return db_service.create_pet(pet_in.model_dump())


@router.put("/{pet_id}", response_model=Pet)
def update_pet(pet_id: str, pet_update: PetUpdate):
    """Update existing pet profile details."""
    updated = db_service.update_pet(pet_id, pet_update.model_dump(exclude_unset=True))
    if updated:
        return updated
    raise HTTPException(status_code=404, detail="Pet profile not found.")


@router.delete("/{pet_id}", status_code=204)
def delete_pet(pet_id: str):
    """Remove a pet profile."""
    if db_service.delete_pet(pet_id):
        return
    raise HTTPException(status_code=404, detail="Pet profile not found.")
