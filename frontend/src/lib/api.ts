import {
  Pet,
  PetCreate,
  MedicalRecord,
  MedicalRecordCreate,
  Vaccination,
  VaccinationCreate,
  DetectionResult,
  VideoDetectionSummary,
  ChatResponse,
  ChatMessage,
  Clinic,
  Reminder
} from './types';

function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    if (protocol === 'http:' && hostname) {
      return `http://${hostname}:8000`;
    }
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
}

const API_BASE_URL = getApiBaseUrl();

// ================= PET API =================
export async function getPets(species?: string): Promise<Pet[]> {
  try {
    const url = species ? `${API_BASE_URL}/api/pets?species=${encodeURIComponent(species)}` : `${API_BASE_URL}/api/pets`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch pets');
    return await res.json();
  } catch (error) {
    console.warn('[API] Backend unreachable, using fallback seed pets:', error);
    return getFallbackPets();
  }
}

export async function getPetById(id: string): Promise<Pet | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/pets/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    const pets = getFallbackPets();
    return pets.find((p) => p.id === id) || null;
  }
}

export async function createPet(pet: PetCreate): Promise<Pet> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/pets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pet),
    });
    if (!res.ok) throw new Error('Failed to create pet');
    return await res.json();
  } catch (error) {
    const newPet: Pet = {
      ...pet,
      id: `pet-local-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    return newPet;
  }
}

export async function updatePet(id: string, updates: Partial<Pet>): Promise<Pet> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/pets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update pet');
    return await res.json();
  } catch (error) {
    const pet = await getPetById(id);
    return { ...pet, ...updates } as Pet;
  }
}

export async function deletePet(id: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/pets/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.warn('[API] Delete pet offline:', error);
  }
}

// ================= MEDICAL RECORDS API =================
export async function getMedicalRecords(petId?: string, recordType?: string): Promise<MedicalRecord[]> {
  try {
    const params = new URLSearchParams();
    if (petId) params.append('pet_id', petId);
    if (recordType) params.append('record_type', recordType);
    const res = await fetch(`${API_BASE_URL}/api/medical-records?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch medical records');
    return await res.json();
  } catch (error) {
    console.warn('[API] Using fallback medical records:', error);
    let records = getFallbackMedicalRecords();
    if (petId) records = records.filter(r => r.pet_id === petId);
    if (recordType) records = records.filter(r => r.record_type === recordType);
    return records;
  }
}

export async function createMedicalRecord(record: MedicalRecordCreate): Promise<MedicalRecord> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/medical-records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    if (!res.ok) throw new Error('Failed to create medical record');
    return await res.json();
  } catch (error) {
    return {
      ...record,
      id: `rec-local-${Date.now()}`,
      created_at: new Date().toISOString()
    };
  }
}

export async function deleteMedicalRecord(id: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/medical-records/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.warn('[API] Delete medical record offline:', error);
  }
}

// ================= VACCINATIONS API =================
export async function getVaccinations(petId?: string, status?: string): Promise<Vaccination[]> {
  try {
    const params = new URLSearchParams();
    if (petId) params.append('pet_id', petId);
    if (status) params.append('status', status);
    const res = await fetch(`${API_BASE_URL}/api/vaccinations?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch vaccinations');
    return await res.json();
  } catch (error) {
    console.warn('[API] Using fallback vaccinations:', error);
    let list = getFallbackVaccinations();
    if (petId) list = list.filter(v => v.pet_id === petId);
    if (status) list = list.filter(v => v.status === status);
    return list;
  }
}

export async function createVaccination(vac: VaccinationCreate): Promise<Vaccination> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/vaccinations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vac),
    });
    if (!res.ok) throw new Error('Failed to create vaccination');
    return await res.json();
  } catch (error) {
    return {
      ...vac,
      id: `vac-local-${Date.now()}`,
      created_at: new Date().toISOString()
    };
  }
}

export async function updateVaccination(id: string, updates: Partial<Vaccination>): Promise<Vaccination> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/vaccinations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update vaccination');
    return await res.json();
  } catch (error) {
    return { id, ...updates } as Vaccination;
  }
}

export async function deleteVaccination(id: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/vaccinations/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.warn('[API] Delete vaccination offline:', error);
  }
}

// ================= COMPUTER VISION API =================
export async function detectAnimalAndBreed(options: { file?: File; base64?: string }): Promise<DetectionResult> {
  const formData = new FormData();
  if (options.file) {
    formData.append('file', options.file);
  } else if (options.base64) {
    formData.append('image_base64', options.base64);
  } else {
    throw new Error('Please provide an image file or base64 frame.');
  }

  const res = await fetch(`${API_BASE_URL}/api/vision/detect`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    throw new Error('Computer vision inference failed');
  }
  return await res.json();
}

export async function detectVideoFrames(file: File): Promise<VideoDetectionSummary> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE_URL}/api/vision/detect-video`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error('Video frame detection failed');
  return await res.json();
}

// ================= AI CHAT ASSISTANT API =================
export async function sendChatMessage(
  message: string,
  petId?: string,
  chatHistory: ChatMessage[] = []
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      pet_id: petId,
      chat_history: chatHistory,
    }),
  });

  if (!res.ok) throw new Error('Chat service error');
  return await res.json();
}

// ================= CLINICS FINDER API =================
export async function getNearbyClinics(lat?: number, lng?: number, city?: string, radiusKm: number = 15): Promise<Clinic[]> {
  try {
    const params = new URLSearchParams();
    if (lat !== undefined) params.append('lat', lat.toString());
    if (lng !== undefined) params.append('lng', lng.toString());
    if (city) params.append('city', city);
    params.append('radius_km', radiusKm.toString());

    const res = await fetch(`${API_BASE_URL}/api/clinics?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch clinics');
    return await res.json();
  } catch (error) {
    console.warn('[API] Using fallback clinics directory:', error);
    return getFallbackClinics(lat, lng);
  }
}

// ================= REMINDERS API =================
export async function getReminders(): Promise<Reminder[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/reminders`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch reminders');
    return await res.json();
  } catch (error) {
    console.warn('[API] Using fallback reminders:', error);
    return getFallbackReminders();
  }
}

export async function sendTestNotification(token: string, title: string, body: string) {
  const res = await fetch(`${API_BASE_URL}/api/reminders/send-test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, title, body }),
  });
  return await res.json();
}

// ================= CLIENT-SIDE FALLBACK SEED DATA =================
function getFallbackPets(): Pet[] {
  return [
    {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Max',
      species: 'Dog',
      breed: 'Golden Retriever',
      age_years: 3,
      age_months: 2,
      weight_kg: 31.5,
      gender: 'male',
      is_neutered: true,
      photo_url: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=600&q=80',
      allergies: ['Chicken by-products', 'Pollen'],
      health_notes: 'Energetic, prone to mild ear canal moisture during humid months.',
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Luna',
      species: 'Cat',
      breed: 'Siamese',
      age_years: 2,
      age_months: 6,
      weight_kg: 4.2,
      gender: 'female',
      is_neutered: true,
      photo_url: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80',
      allergies: ['Fish oil additives'],
      health_notes: 'Indoor companion, vocal and inquisitive. Regular dental care advised.',
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      name: 'Rocky',
      species: 'Dog',
      breed: 'German Shepherd',
      age_years: 1,
      age_months: 4,
      weight_kg: 28.0,
      gender: 'male',
      is_neutered: false,
      photo_url: 'https://images.unsplash.com/photo-1589941013453-ec89f33b5455?auto=format&fit=crop&w=600&q=80',
      allergies: [],
      health_notes: 'High stamina, currently completing obedience training. Hip screen normal.',
    }
  ];
}

function getFallbackMedicalRecords(): MedicalRecord[] {
  return [
    {
      id: 'rec-001',
      pet_id: '11111111-1111-1111-1111-111111111111',
      record_type: 'vet_visit',
      title: 'Annual Comprehensive Wellness Exam',
      visit_date: '2026-09-28',
      clinic_name: 'Metro Vet Specialty Hospital',
      veterinarian_name: 'Dr. Sarah Jenkins, DVM',
      diagnosis: 'Healthy adult canine. Mild ear canal erythema.',
      treatment: 'Ear flush and topical antifungal drops applied.',
      prescriptions: [{ medicine: 'Otomax Drops', dosage: '4 drops twice daily', frequency: 'BID', days: 7 }],
      weight_at_visit_kg: 31.2,
      notes: 'Follow up if head shaking continues.',
    },
    {
      id: 'rec-002',
      pet_id: '11111111-1111-1111-1111-111111111111',
      record_type: 'allergy_note',
      title: 'Dietary Hypersensitivity Consultation',
      visit_date: '2026-07-30',
      clinic_name: 'Companion Animal Health Center',
      veterinarian_name: 'Dr. Rajiv Menon',
      diagnosis: 'Food allergy to commercial chicken meal.',
      treatment: 'Transitioned to novel hydrolyzed salmon diet.',
      weight_at_visit_kg: 30.8,
      notes: 'Skin itching decreased noticeably.',
    }
  ];
}

function getFallbackVaccinations(): Vaccination[] {
  return [
    {
      id: 'vac-001',
      pet_id: '11111111-1111-1111-1111-111111111111',
      vaccine_name: 'DHPP Core Vaccine (Distemper, Parvo)',
      category: 'vaccination',
      administered_date: '2025-11-20',
      next_due_date: '2026-11-20',
      status: 'overdue',
      batch_number: 'DHPP-771B',
      veterinarian: 'Dr. Sarah Jenkins',
      clinic_name: 'Metro Vet Specialty Hospital',
    },
    {
      id: 'vac-002',
      pet_id: '11111111-1111-1111-1111-111111111111',
      vaccine_name: 'Rabies (3-Year Booster)',
      category: 'vaccination',
      administered_date: '2026-01-15',
      next_due_date: '2027-01-15',
      status: 'upcoming',
      batch_number: 'RB-9842X',
      veterinarian: 'Dr. Sarah Jenkins',
      clinic_name: 'Metro Vet Specialty Hospital',
    }
  ];
}

function getFallbackClinics(lat?: number, lng?: number): Clinic[] {
  return [
    {
      id: 'clinic-01',
      name: 'Metro Veterinary Emergency & Specialty Hospital',
      address: '452 Grand Boulevard, Healthcare District',
      distance_km: 1.8,
      rating: 4.9,
      review_count: 342,
      is_emergency_24x7: true,
      phone: '+1 (555) 019-2831',
      open_now: true,
      latitude: lat || 37.7749,
      longitude: lng || -122.4194,
      google_maps_url: 'https://maps.google.com/?q=Metro+Veterinary+Hospital',
      services: ['24/7 Trauma Care', 'Radiology / CT Scan', 'Soft Tissue Surgery', 'ICU Intensive Care'],
      photo_url: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'clinic-02',
      name: 'Companion Animal Wellness & Surgical Center',
      address: '120 Elmwood Avenue, Westside',
      distance_km: 3.4,
      rating: 4.8,
      review_count: 218,
      is_emergency_24x7: false,
      phone: '+1 (555) 024-8841',
      open_now: true,
      latitude: (lat || 37.7833) + 0.01,
      longitude: (lng || -122.4167) + 0.01,
      google_maps_url: 'https://maps.google.com/?q=Companion+Animal+Wellness+Center',
      services: ['Vaccinations & Wellness', 'Dental Cleaning', 'Digital X-Ray', 'Microchipping'],
      photo_url: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80'
    }
  ];
}

function getFallbackReminders(): Reminder[] {
  return [
    {
      id: 'rem-01',
      pet_id: '11111111-1111-1111-1111-111111111111',
      pet_name: 'Max',
      title: '🚨 Overdue: DHPP Core Vaccine',
      message: "Max's DHPP Core Vaccine is past due. Schedule an appointment at Metro Vet promptly.",
      due_date: '2026-11-20',
      category: 'vaccination',
      status: 'overdue',
      days_left: -7,
    },
    {
      id: 'rem-02',
      pet_id: '22222222-2222-2222-2222-222222222222',
      pet_name: 'Luna',
      title: '⏰ Due Soon: Rabies Booster',
      message: "Luna's annual Rabies vaccine is due in 15 days.",
      due_date: '2026-12-12',
      category: 'vaccination',
      status: 'urgent',
      days_left: 15,
    }
  ];
}
