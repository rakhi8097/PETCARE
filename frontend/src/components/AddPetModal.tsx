'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Pet, PetCreate } from '@/lib/types';

interface AddPetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PetCreate) => Promise<void>;
  initialData?: Partial<Pet> | null;
}

export function AddPetModal({ isOpen, onClose, onSubmit, initialData }: AddPetModalProps) {
  const [formData, setFormData] = useState<PetCreate>({
    name: '',
    species: 'Dog',
    breed: '',
    age_years: 1,
    age_months: 0,
    weight_kg: 10.0,
    gender: 'male',
    is_neutered: true,
    photo_url: '',
    microchip_id: '',
    allergies: [],
    health_notes: '',
  });
  const [allergiesInput, setAllergiesInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        species: initialData.species || 'Dog',
        breed: initialData.breed || '',
        age_years: initialData.age_years ?? 1,
        age_months: initialData.age_months ?? 0,
        weight_kg: initialData.weight_kg ?? 10.0,
        gender: initialData.gender || 'male',
        is_neutered: initialData.is_neutered ?? true,
        photo_url: initialData.photo_url || '',
        microchip_id: initialData.microchip_id || '',
        allergies: initialData.allergies || [],
        health_notes: initialData.health_notes || '',
      });
      setAllergiesInput(initialData.allergies ? initialData.allergies.join(', ') : '');
    } else {
      setFormData({
        name: '',
        species: 'Dog',
        breed: '',
        age_years: 1,
        age_months: 0,
        weight_kg: 10.0,
        gender: 'male',
        is_neutered: true,
        photo_url: '',
        microchip_id: '',
        allergies: [],
        health_notes: '',
      });
      setAllergiesInput('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!formData.name.trim()) {
      setError('Please provide a pet name.');
      return;
    }
    if (!formData.breed.trim()) {
      setError('Please provide or detect a pet breed.');
      return;
    }

    setSubmitting(true);
    try {
      const parsedAllergies = allergiesInput
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a.length > 0);

      await onSubmit({
        ...formData,
        allergies: parsedAllergies,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save pet profile.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-light-surface rounded-2xl border-2 border-ink border-b-4 shadow-2xl p-6 flex flex-col gap-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-ink">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-brand-orange border-2 border-ink flex items-center justify-center text-on-brand-orange">
              <span className="material-symbols-outlined text-xl">pets</span>
            </div>
            <div>
              <h2 className="font-headline font-black text-xl text-ink">
                {initialData ? `Edit ${initialData.name}` : 'Add New Pet Profile'}
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Configure profile for AI assistance & health records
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Name & Species */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Pet Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Ember"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Species</label>
              <select
                value={formData.species}
                onChange={(e) => setFormData({ ...formData, species: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange"
              >
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Cattle">Cattle</option>
                <option value="Buffalo">Buffalo</option>
                <option value="Goat">Goat</option>
                <option value="Livestock">Livestock</option>
                <option value="Rabbit">Rabbit</option>
                <option value="Bird">Bird</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Breed & AI Scanner Link */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-headline text-xs font-bold text-ink">Breed *</label>
              <Link
                href="/vision"
                onClick={onClose}
                className="text-[11px] font-headline font-bold text-light-primary hover:underline flex items-center gap-0.5"
              >
                <span className="material-symbols-outlined text-sm">center_focus_strong</span>
                Detect with AI Scanner
              </Link>
            </div>
            <input
              type="text"
              required
              placeholder="e.g. Golden Retriever"
              value={formData.breed}
              onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
          </div>

          {/* Age (Years + Months) & Weight */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Age (Years)</label>
              <input
                type="number"
                min="0"
                max="30"
                value={formData.age_years}
                onChange={(e) => setFormData({ ...formData, age_years: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Months</label>
              <input
                type="number"
                min="0"
                max="11"
                value={formData.age_months}
                onChange={(e) => setFormData({ ...formData, age_months: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={formData.weight_kg}
                onChange={(e) => setFormData({ ...formData, weight_kg: parseFloat(e.target.value) || 1 })}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Gender & Neutered */}
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Gender</label>
              <div className="flex rounded-xl border-2 border-ink overflow-hidden">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, gender: 'male' })}
                  className={`flex-1 py-1.5 text-xs font-headline font-bold ${
                    formData.gender === 'male' ? 'bg-pastel-lavender text-ink' : 'bg-white text-light-on-surface-variant'
                  }`}
                >
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, gender: 'female' })}
                  className={`flex-1 py-1.5 text-xs font-headline font-bold border-l-2 border-ink ${
                    formData.gender === 'female' ? 'bg-pastel-pink text-ink' : 'bg-white text-light-on-surface-variant'
                  }`}
                >
                  Female
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-5">
              <label className="flex items-center gap-2 cursor-pointer font-headline text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={formData.is_neutered}
                  onChange={(e) => setFormData({ ...formData, is_neutered: e.target.checked })}
                  className="w-5 h-5 rounded border-2 border-ink text-brand-orange focus:ring-0"
                />
                Neutered / Spayed
              </label>
            </div>
          </div>

          {/* Photo URL */}
          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Photo Image URL</label>
            <input
              type="url"
              placeholder="https://images.unsplash.com/photo-..."
              value={formData.photo_url}
              onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none"
            />
          </div>

          {/* Allergies & Health Notes */}
          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">
              Allergies (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Chicken meal, Flea saliva, Penicillin"
              value={allergiesInput}
              onChange={(e) => setAllergiesInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-headline text-xs font-bold text-ink mb-1">Health Notes / Routine</label>
            <textarea
              rows={2}
              placeholder="e.g. Sensitive stomach, requires weekly brushing and joint supplements."
              value={formData.health_notes}
              onChange={(e) => setFormData({ ...formData, health_notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-sm font-body text-ink focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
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
              {submitting ? 'Saving...' : initialData ? 'Update Profile' : 'Create Pet Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
