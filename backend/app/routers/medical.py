from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import MedicalRecord, MedicalRecordCreate
from app.services.db_service import db_service

router = APIRouter(prefix="/api/medical-records", tags=["Medical Records"])


@router.get("", response_model=List[MedicalRecord])
def get_medical_records(
    pet_id: Optional[str] = Query(None, description="Filter by pet ID"),
    record_type: Optional[str] = Query(None, description="Filter by record category"),
):
    """Retrieve medical history logs with optional filtering by pet and category."""
    return db_service.list_medical_records(pet_id=pet_id, record_type=record_type)


@router.get("/{record_id}", response_model=MedicalRecord)
def get_medical_record_by_id(record_id: str):
    """Retrieve a single medical record."""
    rec = db_service.get_medical_record(record_id)
    if rec:
        return rec
    raise HTTPException(status_code=404, detail="Medical record not found.")


@router.post("", response_model=MedicalRecord, status_code=201)
def create_medical_record(record_in: MedicalRecordCreate):
    """Log a new medical consultation, diagnosis, or prescription."""
    return db_service.create_medical_record(record_in.model_dump())


@router.delete("/{record_id}", status_code=204)
def delete_medical_record(record_id: str):
    """Delete a medical record."""
    if db_service.delete_medical_record(record_id):
        return
    raise HTTPException(status_code=404, detail="Medical record not found.")
