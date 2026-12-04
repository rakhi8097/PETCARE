import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import MedicalRecord, MedicalRecordCreate
from app.data.seed_data import SEED_MEDICAL_RECORDS

router = APIRouter(prefix="/api/medical-records", tags=["Medical Records"])

medical_records_db: List[dict] = [r.copy() for r in SEED_MEDICAL_RECORDS]

@router.get("", response_model=List[MedicalRecord])
def get_medical_records(
    pet_id: Optional[str] = Query(None, description="Filter by pet ID"),
    record_type: Optional[str] = Query(None, description="Filter by record category")
):
    """Retrieve medical history logs with optional filtering by pet and category."""
    records = medical_records_db
    if pet_id:
        records = [r for r in records if r["pet_id"] == pet_id]
    if record_type:
        records = [r for r in records if r["record_type"].lower() == record_type.lower()]
    # Chronological sort: newest first
    return sorted(records, key=lambda r: str(r["visit_date"]), reverse=True)

@router.get("/{record_id}", response_model=MedicalRecord)
def get_medical_record_by_id(record_id: str):
    """Retrieve a single medical record."""
    for r in medical_records_db:
        if r["id"] == record_id:
            return r
    raise HTTPException(status_code=404, detail="Medical record not found.")

@router.post("", response_model=MedicalRecord, status_code=201)
def create_medical_record(record_in: MedicalRecordCreate):
    """Log a new medical consultation, diagnosis, or prescription."""
    new_record = record_in.model_dump()
    new_record["id"] = str(uuid.uuid4())
    new_record["created_at"] = datetime.now()
    new_record["updated_at"] = datetime.now()
    medical_records_db.insert(0, new_record)
    return new_record

@router.delete("/{record_id}", status_code=204)
def delete_medical_record(record_id: str):
    """Delete a medical record."""
    for idx, r in enumerate(medical_records_db):
        if r["id"] == record_id:
            medical_records_db.pop(idx)
            return
    raise HTTPException(status_code=404, detail="Medical record not found.")
