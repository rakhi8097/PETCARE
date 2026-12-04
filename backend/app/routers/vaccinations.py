import uuid
from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import Vaccination, VaccinationCreate, VaccinationUpdate
from app.data.seed_data import SEED_VACCINATIONS

router = APIRouter(prefix="/api/vaccinations", tags=["Vaccinations"])

vaccinations_db: List[dict] = [v.copy() for v in SEED_VACCINATIONS]

@router.get("", response_model=List[Vaccination])
def get_vaccinations(
    pet_id: Optional[str] = Query(None, description="Filter by pet ID"),
    status: Optional[str] = Query(None, description="Filter by status (upcoming, completed, overdue)")
):
    """Retrieve vaccination and recurring medication records with status indicators."""
    today = date.today()
    results = []

    for v in vaccinations_db:
        # Dynamically evaluate overdue status if not completed
        due_date = v["next_due_date"]
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)

        if v.get("status") != "completed":
            if due_date < today:
                v["status"] = "overdue"
            else:
                v["status"] = "upcoming"

        if pet_id and v["pet_id"] != pet_id:
            continue
        if status and v["status"].lower() != status.lower():
            continue

        results.append(v)

    # Sort upcoming/overdue by nearest due date
    return sorted(results, key=lambda x: str(x["next_due_date"]))

@router.post("", response_model=Vaccination, status_code=201)
def create_vaccination(vac_in: VaccinationCreate):
    """Register a new vaccination schedule or medication reminder."""
    new_vac = vac_in.model_dump()
    new_vac["id"] = str(uuid.uuid4())
    new_vac["created_at"] = datetime.now()
    new_vac["updated_at"] = datetime.now()
    vaccinations_db.append(new_vac)
    return new_vac

@router.put("/{vac_id}", response_model=Vaccination)
def update_vaccination(vac_id: str, vac_update: VaccinationUpdate):
    """Update vaccination details (e.g., mark as completed, set booster date)."""
    for idx, v in enumerate(vaccinations_db):
        if v["id"] == vac_id:
            update_data = vac_update.model_dump(exclude_unset=True)
            for k, val in update_data.items():
                if val is not None:
                    v[k] = val
            v["updated_at"] = datetime.now()
            vaccinations_db[idx] = v
            return v
    raise HTTPException(status_code=404, detail="Vaccination record not found.")

@router.delete("/{vac_id}", status_code=204)
def delete_vaccination(vac_id: str):
    """Remove a vaccination record."""
    for idx, v in enumerate(vaccinations_db):
        if v["id"] == vac_id:
            vaccinations_db.pop(idx)
            return
    raise HTTPException(status_code=404, detail="Vaccination record not found.")
