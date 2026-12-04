import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import Pet, PetCreate, PetUpdate
from app.data.seed_data import SEED_PETS

router = APIRouter(prefix="/api/pets", tags=["Pets"])

# In-memory storage seeded with default pets
pets_db: List[dict] = [p.copy() for p in SEED_PETS]

@router.get("", response_model=List[Pet])
def get_all_pets(species: Optional[str] = Query(None, description="Filter by species (e.g. Dog, Cat)")):
    """List all registered pet profiles, optionally filtered by species."""
    if species:
        return [p for p in pets_db if p["species"].lower() == species.lower()]
    return pets_db

@router.get("/{pet_id}", response_model=Pet)
def get_pet_by_id(pet_id: str):
    """Retrieve details of a single pet profile."""
    for pet in pets_db:
        if pet["id"] == pet_id:
            return pet
    raise HTTPException(status_code=404, detail="Pet profile not found.")

@router.post("", response_model=Pet, status_code=201)
def create_pet(pet_in: PetCreate):
    """Register a new pet profile."""
    new_pet = pet_in.model_dump()
    new_pet["id"] = str(uuid.uuid4())
    new_pet["created_at"] = datetime.now()
    new_pet["updated_at"] = datetime.now()
    pets_db.insert(0, new_pet)
    return new_pet

@router.put("/{pet_id}", response_model=Pet)
def update_pet(pet_id: str, pet_update: PetUpdate):
    """Update existing pet profile details."""
    for idx, pet in enumerate(pets_db):
        if pet["id"] == pet_id:
            update_data = pet_update.model_dump(exclude_unset=True)
            for k, v in update_data.items():
                if v is not None:
                    pet[k] = v
            pet["updated_at"] = datetime.now()
            pets_db[idx] = pet
            return pet
    raise HTTPException(status_code=404, detail="Pet profile not found.")

@router.delete("/{pet_id}", status_code=204)
def delete_pet(pet_id: str):
    """Remove a pet profile."""
    for idx, pet in enumerate(pets_db):
        if pet["id"] == pet_id:
            pets_db.pop(idx)
            return
    raise HTTPException(status_code=404, detail="Pet profile not found.")
