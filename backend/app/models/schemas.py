from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import date, datetime

# ----------------- PET SCHEMAS -----------------
class PetBase(BaseModel):
    name: str = Field(..., example="Max")
    species: str = Field(..., example="Dog")
    breed: str = Field(..., example="Golden Retriever")
    age_years: int = Field(0, ge=0, example=3)
    age_months: int = Field(0, ge=0, le=11, example=2)
    weight_kg: float = Field(0.0, ge=0.0, example=31.5)
    gender: str = Field("unknown", example="male")
    is_neutered: bool = Field(False, example=True)
    photo_url: Optional[str] = Field(None, example="https://images.unsplash.com/photo-1552053831-71594a27632d")
    microchip_id: Optional[str] = None
    allergies: List[str] = Field(default_factory=list, example=["Chicken by-products", "Pollen"])
    health_notes: Optional[str] = Field(None, example="Energetic, prone to mild ear infections.")

class PetCreate(PetBase):
    pass

class PetUpdate(BaseModel):
    name: Optional[str] = None
    species: Optional[str] = None
    breed: Optional[str] = None
    age_years: Optional[int] = None
    age_months: Optional[int] = None
    weight_kg: Optional[float] = None
    gender: Optional[str] = None
    is_neutered: Optional[bool] = None
    photo_url: Optional[str] = None
    microchip_id: Optional[str] = None
    allergies: Optional[List[str]] = None
    health_notes: Optional[str] = None

class Pet(PetBase):
    id: str
    user_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

# ----------------- MEDICAL RECORD SCHEMAS -----------------
class PrescriptionItem(BaseModel):
    medicine: str
    dosage: str
    frequency: str
    days: int

class MedicalRecordBase(BaseModel):
    pet_id: str
    record_type: str = Field("vet_visit", example="vet_visit") # vet_visit, diagnosis, prescription, surgery, lab_test, allergy_note, weight_log
    title: str = Field(..., example="Annual Comprehensive Wellness Exam")
    visit_date: date = Field(default_factory=date.today)
    clinic_name: Optional[str] = Field(None, example="Metro Vet Specialty Hospital")
    veterinarian_name: Optional[str] = Field(None, example="Dr. Sarah Jenkins")
    diagnosis: Optional[str] = None
    treatment: Optional[str] = None
    prescriptions: List[Dict[str, Any]] = Field(default_factory=list)
    weight_at_visit_kg: Optional[float] = None
    notes: Optional[str] = None
    attachment_urls: List[str] = Field(default_factory=list)

class MedicalRecordCreate(MedicalRecordBase):
    pass

class MedicalRecord(MedicalRecordBase):
    id: str
    user_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

# ----------------- VACCINATION & MEDICATION SCHEMAS -----------------
class VaccinationBase(BaseModel):
    pet_id: str
    vaccine_name: str = Field(..., example="Rabies (3-Year Booster)")
    category: str = Field("vaccination", example="vaccination") # vaccination, medication, deworming, flea_tick
    administered_date: Optional[date] = None
    next_due_date: date
    status: str = Field("upcoming", example="upcoming") # completed, upcoming, overdue
    batch_number: Optional[str] = None
    veterinarian: Optional[str] = None
    clinic_name: Optional[str] = None
    reminder_days_before: int = 3
    reminder_sent: bool = False
    notes: Optional[str] = None
    disease_targeted: Optional[str] = None
    due_date: Optional[date] = None

class VaccinationCreate(VaccinationBase):
    pass

class VaccinationUpdate(BaseModel):
    vaccine_name: Optional[str] = None
    category: Optional[str] = None
    administered_date: Optional[date] = None
    next_due_date: Optional[date] = None
    status: Optional[str] = None
    batch_number: Optional[str] = None
    veterinarian: Optional[str] = None
    clinic_name: Optional[str] = None
    reminder_days_before: Optional[int] = None
    reminder_sent: Optional[bool] = None
    notes: Optional[str] = None

class Vaccination(VaccinationBase):
    id: str
    user_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

# ----------------- COMPUTER VISION SCHEMAS -----------------
class BoundingBox(BaseModel):
    ymin: float # Normalized 0.0 - 1.0 or pixel
    xmin: float
    ymax: float
    xmax: float
    label: str
    confidence: float

class BreedProbability(BaseModel):
    breed: str
    species: str
    confidence: float # 0.0 - 1.0
    temperament: Optional[str] = None
    origin: Optional[str] = None
    care_tips: Optional[str] = None
    hypoallergenic: Optional[bool] = False

class DetectionResult(BaseModel):
    detected: bool
    animal_count: int
    detected_species: List[str]
    primary_species: Optional[str] = None
    primary_breed: Optional[str] = None
    primary_confidence: float = 0.0
    top_breeds: List[BreedProbability] = Field(default_factory=list)
    bounding_boxes: List[BoundingBox] = Field(default_factory=list)
    image_width: int = 0
    image_height: int = 0
    processing_time_ms: float = 0.0
    model_info: str = "Teachable Machine MobileNetV2 (23-Class High Accuracy)"
    is_simulated: bool = False

class FrameDetection(BaseModel):
    timestamp_sec: float
    frame_index: int
    animal_count: int
    species: List[str]
    primary_breed: Optional[str]
    confidence: float

class VideoDetectionSummary(BaseModel):
    total_frames_sampled: int
    duration_seconds: float
    detections_by_frame: List[FrameDetection]
    aggregate_primary_breed: Optional[str]
    aggregate_species: Optional[str]
    average_confidence: float
    max_animals_in_single_frame: int

# ----------------- AI CHATBOT SCHEMAS -----------------
class ChatMessage(BaseModel):
    role: str # user, assistant, system
    content: str
    created_at: Optional[datetime] = None

class ChatRequest(BaseModel):
    pet_id: Optional[str] = None
    message: str = Field(..., example="What food is best for my pet and how much exercise does it need daily?")
    chat_history: List[ChatMessage] = Field(default_factory=list)

class RetrievedSource(BaseModel):
    title: str
    source_type: str
    score: float
    snippet: str

class ChatResponse(BaseModel):
    reply: str
    pet_context_used: Optional[Dict[str, Any]] = None
    disclaimer: str = "Notice: AI guidance is for general informational and pet care purposes only. It does not replace professional veterinary examination, diagnosis, or prescription medical treatment."
    suggested_followups: List[str] = Field(default_factory=list)
    retrieved_sources: List[RetrievedSource] = Field(default_factory=list)
    rag_engine: Optional[str] = None

# ----------------- CLINICS FINDER SCHEMAS -----------------
class Clinic(BaseModel):
    id: str
    name: str
    address: str
    distance_km: float
    rating: float
    review_count: int
    is_emergency_24x7: bool
    phone: str
    open_now: bool
    opening_hours: Optional[str] = None
    latitude: float
    longitude: float
    google_maps_url: str
    services: List[str] = Field(default_factory=list)
    photo_url: Optional[str] = None

class ClinicSearchRequest(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    city: Optional[str] = None
    radius_km: float = 15.0

# ----------------- REMINDER & FCM SCHEMAS -----------------
class Reminder(BaseModel):
    id: str
    pet_id: str
    pet_name: str
    vaccine_id: Optional[str] = None
    title: str
    message: str
    due_date: date
    category: str # vaccination, medication, vet_visit
    status: str # pending, upcoming, overdue, sent
    days_left: int

class FCMNotificationRequest(BaseModel):
    token: str
    title: str
    body: str
    data: Optional[Dict[str, str]] = None

class FCMNotificationResponse(BaseModel):
    success: bool
    message: str
    sent_to: Optional[str] = None
