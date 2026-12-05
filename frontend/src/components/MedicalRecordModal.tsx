'use client';

import React, { useState, useEffect } from 'react';
import { Pet, MedicalRecordCreate } from '@/lib/types';

interface MedicalRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (record: MedicalRecordCreate) => Promise<void>;
  pets: Pet[];
  defaultPetId?: string | null;
}

export function MedicalRecordModal({
  isOpen,
  onClose,
  onSubmit,
  pets,
  defaultPetId,
}: MedicalRecordModalProps) {
  const [petId, setPetId] = useState(defaultPetId || (pets[0]?.id || ''));
  const [recordType, setRecordType] = useState<MedicalRecordCreate['record_type']>('vet_visit');
  const [title, setTitle] = useState('');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [clinicName, setClinicName] = useState('Paws & Claws Vet Clinic, Belagavi');
  const [veterinarianName, setVeterinarianName] = useState('Dr. Sneha Patil, BVSc');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [weightAtVisit, setWeightAtVisit] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [prescriptions, setPrescriptions] = useState<
    Array<{ medicine: string; dosage: string; frequency: string; days: number }>
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPetId(defaultPetId || pets[0]?.id || '');
      setRecordType('vet_visit');
      setTitle('');
      setVisitDate(new Date().toISOString().split('T')[0]);
      setDiagnosis('');
      setTreatment('');
      setWeightAtVisit('');
      setNotes('');
      setPrescriptions([]);
      setError(null);
    }
  }, [isOpen, defaultPetId, pets]);

  if (!isOpen) return null;

  function addPrescriptionRow() {
    setPrescriptions([
      ...prescriptions,
      { medicine: '', dosage: '1 tablet', frequency: 'Twice daily', days: 7 },
    ]);
  }

  function removePrescriptionRow(index: number) {
    setPrescriptions(prescriptions.filter((_, i) => i !== index));
  }

  function updatePrescriptionRow(index: number, field: string, val: any) {
    const updated = [...prescriptions];
    (updated[index] as any)[field] = val;
    setPrescriptions(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!petId) {
      setError('Please select a pet.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a consultation or record title.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        pet_id: petId,
        record_type: recordType,
        title,
        visit_date: visitDate,
        clinic_name: clinicName || undefined,
        veterinarian_name: veterinarianName || undefined,
        diagnosis: diagnosis || undefined,
        treatment: treatment || undefined,
        prescriptions: prescriptions.filter((p) => p.medicine.trim().length > 0),
        weight_at_visit_kg: weightAtVisit ? Number(weightAtVisit) : undefined,
        notes: notes || undefined,
        attachment_urls: [],
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save medical log.');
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
              <span className="material-symbols-outlined text-xl">medical_services</span>
            </div>
            <div>
              <h2 className="font-headline font-black text-xl text-ink">Log Medical Record</h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Record clinical visit, diagnosis, or prescription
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 max-h-[70vh] overflow-y-auto pr-1">
          {/* Pet Selection & Date */}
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
                    {p.name} ({p.species} · {p.breed})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Visit Date *</label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-headline font-bold text-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Record Title & Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Record Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Routine Wellness & Dental Checkup"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Record Type</label>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-headline font-bold text-ink focus:outline-none"
              >
                <option value="vet_visit">Vet Consultation</option>
                <option value="diagnosis">Clinical Diagnosis</option>
                <option value="prescription">Prescription / Medication</option>
                <option value="surgery">Surgery / Dental</option>
                <option value="lab_test">Lab / Blood Test</option>
                <option value="allergy_note">Allergy Report</option>
                <option value="weight_log">Weight Log</option>
              </select>
            </div>
          </div>

          {/* Clinic & Veterinarian */}
          <div className="grid grid-cols-2 gap-3">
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
              <label className="block font-headline text-xs font-bold text-ink mb-1">Veterinarian</label>
              <input
                type="text"
                placeholder="e.g. Dr. Sneha Patil, BVSc"
                value={veterinarianName}
                onChange={(e) => setVeterinarianName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Diagnosis & Treatment */}
          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Diagnosis</label>
            <input
              type="text"
              placeholder="e.g. Mild ear dermatitis and slight tartar accumulation"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Treatment / Procedure</label>
            <input
              type="text"
              placeholder="e.g. Ear canal cleaning and topical antibiotic drop administration"
              value={treatment}
              onChange={(e) => setTreatment(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          {/* Weight at Visit */}
          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Weight at Visit (kg)</label>
            <input
              type="number"
              step="0.1"
              placeholder="e.g. 18.4"
              value={weightAtVisit}
              onChange={(e) => setWeightAtVisit(e.target.value ? Number(e.target.value) : '')}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          {/* Prescriptions Section */}
          <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-headline text-xs font-bold text-ink flex items-center gap-1">
                <span className="material-symbols-outlined text-sm text-brand-orange">medication</span>
                Prescribed Medications ({prescriptions.length})
              </span>
              <button
                type="button"
                onClick={addPrescriptionRow}
                className="px-2.5 py-1 rounded-full bg-pastel-lavender border border-ink text-[11px] font-headline font-bold text-ink hover:bg-pastel-yellow transition-transform active:translate-y-0.5"
              >
                + Add Medicine
              </button>
            </div>

            {prescriptions.map((rx, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-light-surface-container border border-ink flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    placeholder="Medicine Name (e.g. Otomax Ear Drops)"
                    value={rx.medicine}
                    onChange={(e) => updatePrescriptionRow(idx, 'medicine', e.target.value)}
                    className="flex-1 px-2.5 py-1 rounded-lg bg-white border border-ink text-xs font-body"
                  />
                  <button
                    type="button"
                    onClick={() => removePrescriptionRow(idx)}
                    className="text-light-error hover:text-ink"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Dosage (e.g. 4 drops)"
                    value={rx.dosage}
                    onChange={(e) => updatePrescriptionRow(idx, 'dosage', e.target.value)}
                    className="px-2 py-1 rounded-lg bg-white border border-ink text-xs font-body"
                  />
                  <input
                    type="text"
                    placeholder="Frequency"
                    value={rx.frequency}
                    onChange={(e) => updatePrescriptionRow(idx, 'frequency', e.target.value)}
                    className="px-2 py-1 rounded-lg bg-white border border-ink text-xs font-body"
                  />
                  <input
                    type="number"
                    placeholder="Days (e.g. 7)"
                    value={rx.days}
                    onChange={(e) => updatePrescriptionRow(idx, 'days', parseInt(e.target.value) || 1)}
                    className="px-2 py-1 rounded-lg bg-white border border-ink text-xs font-body"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Notes */}
          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Doctor Notes & Instructions</label>
            <textarea
              rows={2}
              placeholder="Keep ear dry during grooming. Follow-up after 10 days."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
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
              {submitting ? 'Saving Record...' : 'Save Medical Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
