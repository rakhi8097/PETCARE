'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Pet, PetCreate, MedicalRecord, MedicalRecordCreate, Vaccination } from '@/lib/types';
import { getPets, updatePet, getMedicalRecords, createMedicalRecord, deleteMedicalRecord, getVaccinations } from '@/lib/api';
import { MedicalRecordModal } from '@/components/MedicalRecordModal';
import { AddPetModal } from '@/components/AddPetModal';

function MedicalContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get('petId');

  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(initialPetId || null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [activeTab, setActiveTab] = useState<'medical' | 'vaccines'>('medical');
  const [healthNotesExpanded, setHealthNotesExpanded] = useState(false);
  const [isFavorited, setIsFavorited] = useState(true);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPetModalOpen, setEditPetModalOpen] = useState(false);
  const [photoError, setPhotoError] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const petList = await getPets();
        setPets(petList);
        if (!selectedPetId && petList.length > 0) {
          setSelectedPetId(petList[0].id);
        }
      } catch (e) {
        console.error('Failed to fetch pets:', e);
      }
    }
    init();
  }, [initialPetId]);

  useEffect(() => {
    setPhotoError(false);
    if (selectedPetId) {
      loadPetDetails();
    }
  }, [selectedPetId]);

  async function handleUpdatePet(petData: PetCreate) {
    if (!selectedPet) return;
    const updated = await updatePet(selectedPet.id, petData);
    setPets(pets.map((p) => (p.id === updated.id ? updated : p)));
    setPhotoError(false);
    window.dispatchEvent(new Event('petcare:data-updated'));
  }

  async function loadPetDetails() {
    setLoading(true);
    try {
      const [medData, vacData] = await Promise.all([
        getMedicalRecords(selectedPetId || undefined),
        getVaccinations(selectedPetId || undefined),
      ]);
      setRecords(medData);
      setVaccines(vacData);
    } catch (err) {
      console.error('Failed to load records:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateRecord(recordData: MedicalRecordCreate) {
    const created = await createMedicalRecord(recordData);
    setRecords([created, ...records]);
  }

  async function handleDeleteRecord(recordId: string) {
    if (confirm('Delete this medical record entry?')) {
      await deleteMedicalRecord(recordId);
      setRecords(records.filter((r) => r.id !== recordId));
    }
  }

  const selectedPet = pets.find((p) => p.id === selectedPetId) || pets[0];
  const overdueVaccinesCount = vaccines.filter((v) => v.status === 'overdue').length;

  return (
    <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-28 flex flex-col gap-6">
      {/* Contextual Top Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to Home"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-ink border-2 border-ink border-b-4 transition-transform active:translate-y-0.5"
          >
            <span className="material-symbols-outlined text-xl">chevron_left</span>
          </Link>
          <div>
            <h1 className="font-headline font-black text-xl md:text-2xl text-ink">Pet Profile &amp; Medical History</h1>
            <p className="font-body text-xs text-light-on-surface-variant hidden sm:block">
              Comprehensive health passport and clinical consultation logs
            </p>
          </div>
        </div>

        {/* Pet Switcher dropdown */}
        <div className="flex items-center gap-2">
          <label className="font-headline text-xs font-bold text-light-on-surface-variant hidden sm:inline">
            Active Pet:
          </label>
          <select
            value={selectedPetId || ''}
            onChange={(e) => setSelectedPetId(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-white text-ink border-2 border-ink border-b-4 text-xs font-headline font-bold focus:outline-none shadow-sm cursor-pointer"
          >
            {pets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.species} · {p.breed})
              </option>
            ))}
          </select>
        </div>
      </header>

      {selectedPet ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Pet Profile, Badges, 2x2 Stats & Actions (5 Cols on Desktop) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Pet Photo / Illustration Banner */}
            <div className="relative rounded-2xl bg-pastel-lilac border-2 border-ink border-b-4 overflow-hidden shadow-sm">
              {selectedPet.photo_url && !photoError ? (
                <img
                  src={selectedPet.photo_url}
                  alt={selectedPet.name}
                  onError={() => setPhotoError(true)}
                  className="w-full h-64 md:h-72 object-cover"
                />
              ) : (
                <div className="w-full h-64 md:h-72 flex flex-col items-center justify-center bg-pastel-yellow text-ink">
                  <span className="material-symbols-outlined text-7xl text-brand-orange">pets</span>
                  <span className="font-headline text-base font-bold mt-2">{selectedPet.name}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setEditPetModalOpen(true)}
                aria-label="Edit pet profile and photo"
                title="Edit pet profile & photo"
                className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-white/95 border-2 border-ink flex items-center gap-1 text-xs font-headline font-bold text-ink hover:bg-pastel-yellow transition-transform active:translate-y-0.5 shadow-md"
              >
                <span className="material-symbols-outlined text-sm">edit</span>
                <span>Edit Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFavorited(!isFavorited)}
                aria-label="Save favorite pet"
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white border-2 border-ink flex items-center justify-center text-light-error transition-transform active:translate-y-0.5 shadow-md"
              >
                <span
                  className="material-symbols-outlined text-2xl"
                  style={isFavorited ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  favorite
                </span>
              </button>
            </div>

            {/* Title, Breed & Health Status */}
            <section className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline font-black text-2xl md:text-3xl text-ink leading-tight">
                  {selectedPet.name}
                </h2>
                <p className="font-body text-xs md:text-sm text-light-on-surface-variant flex items-center gap-1 font-medium">
                  <span className="material-symbols-outlined text-base text-brand-orange">verified</span>
                  {selectedPet.species} · {selectedPet.breed}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border-2 border-ink font-headline text-xs font-bold shadow-sm ${
                    overdueVaccinesCount > 0 ? 'bg-pastel-pink text-light-error' : 'bg-white text-ink'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm text-brand-orange" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {overdueVaccinesCount > 0 ? 'warning' : 'star'}
                  </span>
                  {overdueVaccinesCount > 0 ? `${overdueVaccinesCount} Due` : 'Up to Date'}
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant">
                  {selectedPet.microchip_id ? `Chip #${selectedPet.microchip_id}` : 'No Microchip ID'}
                </span>
              </div>
            </section>

            {/* 2x2 Pastel Stat Grid */}
            <section aria-label="Pet key attributes" className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-pastel-pink text-ink border-2 border-ink border-b-4 p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white border border-ink flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xl text-ink">calendar_month</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-body text-xs text-light-on-surface-variant font-medium">Age</span>
                  <span className="font-headline font-bold text-sm md:text-base text-ink">
                    {selectedPet.age_years > 0 ? `${selectedPet.age_years} Year ` : ''}{selectedPet.age_months} Mo
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-pastel-peach text-ink border-2 border-ink border-b-4 p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white border border-ink flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xl text-ink">pets</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-body text-xs text-light-on-surface-variant font-medium">Breed</span>
                  <span className="font-headline font-bold text-sm md:text-base text-ink truncate">{selectedPet.breed}</span>
                </div>
              </div>

              <div className="rounded-xl bg-pastel-lavender text-ink border-2 border-ink border-b-4 p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white border border-ink flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xl text-ink">
                    {selectedPet.gender.toLowerCase() === 'female' ? 'female' : 'male'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-body text-xs text-light-on-surface-variant font-medium">Sex</span>
                  <span className="font-headline font-bold text-sm md:text-base text-ink capitalize">{selectedPet.gender}</span>
                </div>
              </div>

              <div className="rounded-xl bg-pastel-lilac text-ink border-2 border-ink border-b-4 p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white border border-ink flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xl text-ink">monitor_weight</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-body text-xs text-light-on-surface-variant font-medium">Weight</span>
                  <span className="font-headline font-bold text-sm md:text-base text-ink">{selectedPet.weight_kg} Kg</span>
                </div>
              </div>
            </section>

            {/* Expandable About & Health Notes */}
            <section className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 flex flex-col gap-2 shadow-sm">
              <button
                type="button"
                onClick={() => setHealthNotesExpanded(!healthNotesExpanded)}
                className="flex items-center justify-between w-full text-left"
              >
                <h3 className="font-headline font-bold text-sm text-ink">About &amp; Clinical Notes</h3>
                <span className="material-symbols-outlined text-xl text-ink">
                  {healthNotesExpanded ? 'expand_less' : 'expand_more'}
                </span>
              </button>
              <p className="font-body text-xs text-light-on-surface-variant">
                {selectedPet.health_notes ||
                  'Calm friendly companion. Likes outdoor play, routine veterinary wellness checks, and well-balanced nutrition.'}
              </p>
              {healthNotesExpanded && (
                <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-1.5 animate-in fade-in duration-100">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-headline text-xs font-bold text-ink">Allergies:</span>
                    {selectedPet.allergies && selectedPet.allergies.length > 0 ? (
                      selectedPet.allergies.map((all, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-full bg-pastel-pink border border-ink text-[11px] font-bold">
                          {all}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-light-on-surface-variant">None recorded.</span>
                    )}
                  </div>
                  <p className="font-body text-xs text-light-on-surface-variant">
                    Current Status: Up to date on mandatory inoculations. Neutered: {selectedPet.is_neutered ? 'Yes' : 'No'}.
                  </p>
                </div>
              )}
            </section>

            {/* Primary & Secondary Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-xs md:text-sm font-bold transition-transform active:translate-y-0.5 shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">medical_services</span>
                <span>Log Medical Record</span>
              </button>

              <Link
                href={`/chat?petId=${selectedPet.id}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-white text-ink border-2 border-ink border-b-4 font-headline text-xs md:text-sm font-bold transition-transform active:translate-y-0.5 shadow-sm hover:bg-pastel-yellow"
              >
                <span className="material-symbols-outlined text-lg text-brand-orange">auto_awesome</span>
                <span>Ask AI About {selectedPet.name}</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Segmented Tabs (Medical Records vs Vaccinations) (7 Cols on Desktop) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Tab Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-full bg-light-surface-container border-2 border-ink">
              <button
                type="button"
                onClick={() => setActiveTab('medical')}
                className={`py-2.5 px-4 rounded-full font-headline text-xs md:text-sm font-bold transition-all ${
                  activeTab === 'medical'
                    ? 'bg-brand-orange text-on-brand-orange border border-ink shadow-sm'
                    : 'text-light-on-surface-variant hover:text-ink'
                }`}
              >
                Medical History ({records.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('vaccines')}
                className={`py-2.5 px-4 rounded-full font-headline text-xs md:text-sm font-bold transition-all ${
                  activeTab === 'vaccines'
                    ? 'bg-brand-orange text-on-brand-orange border border-ink shadow-sm'
                    : 'text-light-on-surface-variant hover:text-ink'
                }`}
              >
                Vaccines Timeline ({vaccines.length})
              </button>
            </div>

            {/* Tab 1: Medical History Records */}
            {activeTab === 'medical' && (
              <div className="flex flex-col gap-3.5">
                {records.length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-2xl border-2 border-ink shadow-sm">
                    <span className="material-symbols-outlined text-4xl text-brand-orange mb-1">clinical_notes</span>
                    <p className="font-headline text-sm font-bold text-ink">No medical records logged yet.</p>
                    <p className="font-body text-xs text-light-on-surface-variant mt-1">
                      Tap &quot;Log Medical Record&quot; to record vet consultations, prescriptions, or clinical notes.
                    </p>
                  </div>
                ) : (
                  records.map((rec) => (
                    <article
                      key={rec.id}
                      className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col gap-3 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-pastel-mint border border-ink uppercase">
                              {rec.record_type.replace('_', ' ')}
                            </span>
                            <span className="font-mono text-xs text-light-on-surface-variant font-medium">
                              {rec.visit_date}
                            </span>
                          </div>
                          <h4 className="font-headline font-bold text-base text-ink mt-1.5">{rec.title}</h4>
                        </div>
                        <button
                          onClick={() => handleDeleteRecord(rec.id)}
                          className="p-1.5 rounded-full text-light-error hover:bg-pastel-pink border border-transparent hover:border-ink transition-colors"
                          title="Delete Record"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>

                      {rec.diagnosis && (
                        <div className="p-3 rounded-xl bg-light-surface-container border border-ink flex flex-col gap-1">
                          <span className="font-headline text-xs font-bold text-ink">Clinical Diagnosis</span>
                          <p className="font-body text-xs text-ink">{rec.diagnosis}</p>
                        </div>
                      )}

                      {rec.treatment && (
                        <div className="p-3 rounded-xl bg-pastel-yellow/50 border border-ink flex flex-col gap-1">
                          <span className="font-headline text-xs font-bold text-ink">Treatment Provided</span>
                          <p className="font-body text-xs text-ink">{rec.treatment}</p>
                        </div>
                      )}

                      {rec.prescriptions && rec.prescriptions.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                          <span className="font-headline text-xs font-bold text-ink">Prescribed Medications</span>
                          <div className="flex flex-wrap gap-2">
                            {rec.prescriptions.map((rx, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1 rounded-full bg-pastel-lavender border border-ink text-xs font-body text-ink"
                              >
                                {rx.medicine} ({rx.dosage} · {rx.frequency})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between text-xs font-body text-light-on-surface-variant">
                        <span>{rec.clinic_name || 'Belagavi Vet Clinic'}</span>
                        <span>{rec.veterinarian_name || 'Dr. Sneha Patil, BVSc'}</span>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {/* Tab 2: Vaccination Timeline */}
            {activeTab === 'vaccines' && (
              <div className="flex flex-col gap-3.5">
                {vaccines.length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-2xl border-2 border-ink shadow-sm">
                    <span className="material-symbols-outlined text-4xl text-brand-orange mb-1">vaccines</span>
                    <p className="font-headline text-sm font-bold text-ink">No vaccinations recorded for this pet.</p>
                  </div>
                ) : (
                  vaccines.map((v) => (
                    <article
                      key={v.id}
                      className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col gap-2.5 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-headline font-bold text-base text-ink">{v.vaccine_name}</h4>
                        <span
                          className={`px-3 py-0.5 rounded-full border border-ink text-xs font-bold capitalize ${
                            v.status === 'completed'
                              ? 'bg-success-container text-on-success-container'
                              : v.status === 'overdue'
                              ? 'bg-pastel-pink text-light-error'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {v.status}
                        </span>
                      </div>
                      <p className="font-body text-xs text-light-on-surface-variant">
                        {v.disease_targeted ? `Targets: ${v.disease_targeted}` : 'Routine immunization'}
                      </p>
                      <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between text-xs font-mono text-light-on-surface-variant">
                        <span>Due: {v.due_date || v.next_due_date}</span>
                        <span>{v.clinic_name || 'Belgaum Veterinary Hospital'}</span>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-white rounded-2xl border-2 border-ink">
          <p className="font-headline text-xs font-bold text-ink">No pets found. Create one from the Dashboard.</p>
        </div>
      )}

      {/* Modal */}
      {selectedPet && (
        <>
          <MedicalRecordModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            onSubmit={handleCreateRecord}
            pets={pets}
            defaultPetId={selectedPet.id}
          />
          <AddPetModal
            isOpen={editPetModalOpen}
            onClose={() => setEditPetModalOpen(false)}
            onSubmit={handleUpdatePet}
            initialData={selectedPet}
          />
        </>
      )}
    </div>
  );
}

export default function MedicalPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-headline font-bold">Loading pet records...</div>}>
      <MedicalContent />
    </Suspense>
  );
}
