export interface Pet {
  id: string;
  user_id?: string;
  name: string;
  species: string;
  breed: string;
  age_years: number;
  age_months: number;
  weight_kg: number;
  gender: 'male' | 'female' | 'unknown';
  is_neutered: boolean;
  photo_url?: string;
  microchip_id?: string;
  allergies: string[];
  health_notes?: string;
  created_at?: string;
  updated_at?: string;
}

export type PetCreate = Omit<Pet, 'id' | 'created_at' | 'updated_at'>;

export interface MedicalRecord {
  id: string;
  pet_id: string;
  user_id?: string;
  record_type: 'vet_visit' | 'diagnosis' | 'prescription' | 'surgery' | 'lab_test' | 'allergy_note' | 'weight_log';
  title: string;
  visit_date: string;
  clinic_name?: string;
  veterinarian_name?: string;
  diagnosis?: string;
  treatment?: string;
  prescriptions?: Array<{
    medicine: string;
    dosage: string;
    frequency: string;
    days: number;
  }>;
  weight_at_visit_kg?: number;
  notes?: string;
  attachment_urls?: string[];
  created_at?: string;
}

export type MedicalRecordCreate = Omit<MedicalRecord, 'id' | 'created_at'>;

export interface Vaccination {
  id: string;
  pet_id: string;
  user_id?: string;
  vaccine_name: string;
  category: 'vaccination' | 'medication' | 'deworming' | 'flea_tick';
  disease_targeted?: string;
  administered_date?: string;
  due_date?: string;
  next_due_date: string;
  status: 'completed' | 'upcoming' | 'overdue';
  batch_number?: string;
  veterinarian?: string;
  clinic_name?: string;
  reminder_days_before?: number;
  reminder_sent?: boolean;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export type VaccinationCreate = Omit<Vaccination, 'id'>;

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label: string;
  confidence: number;
}

export interface BreedProbability {
  breed: string;
  species: string;
  confidence: number;
  temperament?: string;
  origin?: string;
  care_tips?: string;
  hypoallergenic?: boolean;
}

export interface DetectionResult {
  detected: boolean;
  animal_count: number;
  detected_species: string[];
  primary_species?: string;
  primary_breed?: string;
  primary_confidence: number;
  top_breeds: BreedProbability[];
  bounding_boxes: BoundingBox[];
  image_width: number;
  image_height: number;
  processing_time_ms: number;
  model_info: string;
  is_simulated: boolean;
}

export interface FrameDetection {
  timestamp_sec: number;
  frame_index: number;
  animal_count: number;
  species: string[];
  primary_breed?: string;
  confidence: number;
}

export interface VideoDetectionSummary {
  total_frames_sampled: number;
  duration_seconds: number;
  detections_by_frame: FrameDetection[];
  aggregate_primary_breed?: string;
  aggregate_species?: string;
  average_confidence: number;
  max_animals_in_single_frame: number;
}

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at?: string;
}

export interface RetrievedSource {
  title: string;
  source_type: string;
  score: number;
  snippet: string;
}

export interface ChatResponse {
  reply: string;
  pet_context_used?: any;
  disclaimer: string;
  suggested_followups: string[];
  retrieved_sources?: RetrievedSource[];
  rag_engine?: string;
}

export interface Clinic {
  id: string;
  name: string;
  address: string;
  distance_km: number;
  rating: number;
  review_count: number;
  is_emergency_24x7: boolean;
  phone: string;
  open_now: boolean;
  opening_hours?: string;
  latitude: number;
  longitude: number;
  google_maps_url: string;
  services: string[];
  photo_url?: string;
}

export interface Reminder {
  id: string;
  pet_id: string;
  pet_name: string;
  vaccine_id?: string;
  title: string;
  message: string;
  due_date: string;
  category: string;
  status: 'pending' | 'urgent' | 'overdue' | 'scheduled' | 'sent';
  days_left: number;
}
