'use client';

import React, { useState, useEffect } from 'react';
import { Pet, VaccinationCreate } from '@/lib/types';

interface VaccineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: VaccinationCreate) => Promise<void>;
  pets: Pet[];
  defaultPetId?: string | null;
}

export function VaccineModal({
  isOpen,
  onClose,
  onSubmit,
  pets,
  defaultPetId,
}: VaccineModalProps) {
  const [petId, setPetId] = useState(defaultPetId || (pets[0]?.id || ''));
  const [vaccineName, setVaccineName] = useState('');
  const [category, setCategory] = useState<VaccinationCreate['category']>('vaccination');
  const [diseaseTargeted, setDiseaseTargeted] = useState('');
  const [administeredDate, setAdministeredDate] = useState(new Date().toISOString().split('T')[0]);

  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
  const [nextDueDate, setNextDueDate] = useState(oneYearFromNow.toISOString().split('T')[0]);

  const [clinicName, setClinicName] = useState('Paws & Claws Vet Clinic, Belagavi');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPetId(defaultPetId || pets[0]?.id || '');
      setVaccineName('');
      setCategory('vaccination');
      setDiseaseTargeted('');
      setAdministeredDate(new Date().toISOString().split('T')[0]);
      const nextYr = new Date();
      nextYr.setFullYear(nextYr.getFullYear() + 1);
      setNextDueDate(nextYr.toISOString().split('T')[0]);
      setNotes('');
      setError(null);
    }
  }, [isOpen, defaultPetId, pets]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!petId) {
      setError('Please select a pet.');
      return;
    }
    if (!vaccineName.trim()) {
      setError('Please provide the vaccine or medication name.');
      return;
    }
    if (!nextDueDate) {
      setError('Please set the next scheduled due date.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        pet_id: petId,
        vaccine_name: vaccineName,
        category,
        disease_targeted: diseaseTargeted || undefined,
        administered_date: administeredDate || undefined,
        due_date: nextDueDate,
        next_due_date: nextDueDate,
        status: 'upcoming',
        clinic_name: clinicName || undefined,
        notes: notes || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule vaccination.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-light-surface rounded-2xl border-2 border-ink border-b-4 shadow-2xl p-6 flex flex-col gap-4 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-ink">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-brand-orange border-2 border-ink flex items-center justify-center text-on-brand-orange">
              <span className="material-symbols-outlined text-xl">vaccines</span>
            </div>
            <div>
              <h2 className="font-headline font-black text-xl text-ink">Schedule Vaccination</h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Configure immunization dates and automated reminders
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white hover:bg-pastel-pink border-2 border-ink flex items-center justify-center transition-transform active:translate-y-0.5"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {error && (
          <div className="p-3 bg-pastel-pink rounded-xl border border-ink text-light-error text-xs font-headline font-bold flex items-center gap-2">
            <span className="material-symbols-outlined text-base">error</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Select Pet *</label>
              <select
                value={petId}
                onChange={(e) => setPetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-headline font-bold text-ink focus:outline-none"
              >
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.species})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-headline font-bold text-ink focus:outline-none"
              >
                <option value="vaccination">Vaccination</option>
                <option value="deworming">Deworming</option>
                <option value="flea_tick">Flea &amp; Tick Prevention</option>
                <option value="medication">Heartworm / Medication</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Vaccine Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Rabies Annual Booster, DHPP, FVRCP"
              value={vaccineName}
              onChange={(e) => setVaccineName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Target Disease</label>
            <input
              type="text"
              placeholder="e.g. Rabies virus, Parvovirus, Distemper"
              value={diseaseTargeted}
              onChange={(e) => setDiseaseTargeted(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Administered Date</label>
              <input
                type="date"
                value={administeredDate}
                onChange={(e) => setAdministeredDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-headline font-bold text-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Next Due Date *</label>
              <input
                type="date"
                required
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-headline font-bold text-ink focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Clinic Name</label>
            <input
              type="text"
              placeholder="e.g. Paws & Claws Vet Clinic"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Administered sub-Q, no adverse reaction observed."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t-2 border-ink">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-white hover:bg-light-surface-container border-2 border-ink text-xs font-headline font-bold text-ink transition-transform active:translate-y-0.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 text-xs font-headline font-bold transition-transform active:translate-y-0.5 disabled:opacity-50"
            >
              {submitting ? 'Scheduling...' : 'Save Vaccination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
