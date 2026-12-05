'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Pet, PetCreate } from '@/lib/types';
import { CameraCapture } from './CameraCapture';

interface AddPetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PetCreate) => Promise<void>;
  initialData?: Partial<Pet> | null;
}

/** Compress an image file or data URL into a crisp <= 640px JPEG data URL for fast database storage. */
async function compressImageToDataUrl(source: File | string): Promise<string> {
  const srcUrl =
    typeof source === 'string'
      ? source
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve((e.target?.result as string) || '');
          reader.onerror = () => reject(new Error('Failed to read selected image file.'));
          reader.readAsDataURL(source);
        });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    el.src = srcUrl;
  });

  const maxSide = 640;
  const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
  const targetW = Math.max(1, Math.round((img.width || maxSide) * scale));
  const targetH = Math.max(1, Math.round((img.height || maxSide) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return srcUrl;
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function AddPetModal({ isOpen, onClose, onSubmit, initialData }: AddPetModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
  const [showUrlField, setShowUrlField] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setCameraOpen(false);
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
      setShowUrlField(Boolean(initialData.photo_url && !initialData.photo_url.startsWith('data:')));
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
      setShowUrlField(false);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  async function handlePhotoFile(file: File) {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    setError(null);
    setProcessingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setFormData((prev) => ({ ...prev, photo_url: compressed }));
    } catch (err: any) {
      setError(err?.message || 'Could not process the selected photo.');
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handleCameraCapture(dataUrl: string) {
    setCameraOpen(false);
    setProcessingPhoto(true);
    setError(null);
    try {
      const compressed = await compressImageToDataUrl(dataUrl);
      setFormData((prev) => ({ ...prev, photo_url: compressed }));
    } catch (err: any) {
      setError(err?.message || 'Could not process captured camera photo.');
    } finally {
      setProcessingPhoto(false);
    }
  }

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
        photo_url: formData.photo_url?.trim() || undefined,
        allergies: parsedAllergies,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save pet profile.');
    } finally {
      setSubmitting(false);
    }
  }

  const isEditing = Boolean(initialData?.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-light-surface rounded-2xl border-2 border-ink border-b-4 shadow-2xl p-6 flex flex-col gap-5 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-ink">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-brand-orange border-2 border-ink flex items-center justify-center text-on-brand-orange">
              <span className="material-symbols-outlined text-xl">pets</span>
            </div>
            <div>
              <h2 className="font-headline font-black text-xl text-ink">
                {isEditing ? `Edit ${initialData?.name}` : 'Add New Pet Profile'}
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Upload a real photo &amp; configure profile for AI RAG assistance
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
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
          {/* Real Pet Photo Upload / Camera Capture */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-headline text-xs font-bold text-ink">
                Pet Photo (Real Photo Upload or Camera)
              </label>
              <button
                type="button"
                onClick={() => setShowUrlField(!showUrlField)}
                className="text-[11px] font-headline font-bold text-light-primary hover:underline"
              >
                {showUrlField ? 'Hide URL field' : 'Or paste image URL'}
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handlePhotoFile(file);
              }}
              className={`rounded-2xl border-2 border-dashed p-3.5 flex items-center gap-4 transition-colors ${
                dragActive ? 'border-brand-orange bg-pastel-yellow/40' : 'border-ink bg-white'
              }`}
            >
              {/* Preview Thumbnail */}
              <div className="relative w-20 h-20 rounded-xl border-2 border-ink bg-pastel-yellow overflow-hidden flex items-center justify-center shrink-0">
                {processingPhoto ? (
                  <span className="material-symbols-outlined text-2xl text-brand-orange animate-spin">
                    progress_activity
                  </span>
                ) : formData.photo_url ? (
                  <img
                    src={formData.photo_url}
                    alt={formData.name || 'Pet preview'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-3xl text-brand-orange">add_a_photo</span>
                )}
              </div>

              {/* Upload & Camera Controls */}
              <div className="flex-1 flex flex-col gap-2">
                <p className="font-body text-[11px] text-light-on-surface-variant leading-snug">
                  Upload a real photo from your gallery/PC or take one with your camera. Auto-resized for fast saving.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink font-headline text-[11px] font-bold transition-transform active:translate-y-0.5"
                  >
                    <span className="material-symbols-outlined text-sm">upload_file</span>
                    <span>{formData.photo_url ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-pastel-lavender text-ink border-2 border-ink font-headline text-[11px] font-bold transition-transform active:translate-y-0.5"
                  >
                    <span className="material-symbols-outlined text-sm">photo_camera</span>
                    <span>Take Photo</span>
                  </button>

                  {formData.photo_url && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, photo_url: '' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-pastel-pink text-light-error border border-ink font-headline text-[11px] font-bold"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoFile(file);
                  e.target.value = '';
                }}
              />
            </div>

            {showUrlField && (
              <input
                type="text"
                placeholder="https://... or /images/..."
                value={formData.photo_url?.startsWith('data:') ? '' : formData.photo_url || ''}
                onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl bg-white border-2 border-ink text-xs font-body text-ink focus:outline-none"
              />
            )}
          </div>

          {/* Name & Species */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-headline text-xs font-bold text-ink mb-1">Pet Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Max"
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
              disabled={submitting || processingPhoto}
              className="px-5 py-2 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 text-xs font-headline font-bold transition-transform active:translate-y-0.5 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : isEditing ? 'Update Profile' : 'Create Pet Profile'}
            </button>
          </div>
        </form>
      </div>

      {cameraOpen && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </div>
  );
}
