'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Pet } from '@/lib/types';

interface PetCardProps {
  pet: Pet;
  index?: number;
  overdueCount?: number;
  onEdit: (pet: Pet) => void;
  onDelete: (petId: string) => void;
  isSelected?: boolean;
  onSelect?: (petId: string) => void;
}

const PASTEL_THEMES = [
  { bg: 'bg-pastel-pink', text: 'text-on-pastel-pink' },
  { bg: 'bg-pastel-lavender', text: 'text-on-pastel-lavender' },
  { bg: 'bg-pastel-mint', text: 'text-on-pastel-mint' },
  { bg: 'bg-pastel-peach', text: 'text-on-pastel-peach' },
  { bg: 'bg-pastel-yellow', text: 'text-on-pastel-yellow' },
  { bg: 'bg-pastel-lilac', text: 'text-on-pastel-lilac' },
];

export function PetCard({
  pet,
  index = 0,
  overdueCount = 0,
  onEdit,
  onDelete,
  isSelected,
  onSelect,
}: PetCardProps) {
  const theme = PASTEL_THEMES[index % PASTEL_THEMES.length];
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [pet.photo_url]);

  return (
    <div
      onClick={() => onSelect && onSelect(pet.id)}
      className={`h-full rounded-xl ${theme.bg} ${theme.text} border-2 border-ink border-b-4 p-3 sm:p-4 flex flex-col justify-between gap-3 transition-transform duration-state-change hover:-translate-y-0.5 active:translate-y-0.5 shadow-sm cursor-pointer relative ${
        isSelected ? 'ring-2 ring-brand-orange ring-offset-2' : ''
      }`}
    >
      {/* Top Image + Badges */}
      <div className="relative rounded-lg overflow-hidden border border-ink bg-white">
        {pet.photo_url && !imgError ? (
          <img
            src={pet.photo_url}
            alt={pet.name}
            onError={() => setImgError(true)}
            className="w-full h-36 sm:h-40 object-cover"
          />
        ) : (
          <div className="w-full h-36 sm:h-40 flex flex-col items-center justify-center bg-light-surface-container text-ink">
            <span className="material-symbols-outlined text-4xl text-brand-orange">pets</span>
            <span className="font-headline text-xs font-bold mt-1">{pet.species}</span>
          </div>
        )}

        {/* Health / Vaccine status pill */}
        <span
          className={`absolute top-2 right-2 px-2 py-0.5 rounded-full border border-ink font-label text-[11px] font-bold ${
            overdueCount > 0
              ? 'bg-pastel-pink text-light-error'
              : 'bg-success-container text-on-success-container'
          }`}
        >
          {overdueCount > 0 ? `${overdueCount} Due` : 'Healthy'}
        </span>

        {/* Gender / Neutered Tag */}
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-ink border border-ink font-label text-[10px] font-bold capitalize">
          {pet.gender} {pet.is_neutered ? '• Neutered' : ''}
        </span>
      </div>

      {/* Pet Info */}
      <div className="flex flex-col gap-1">
        <span className="font-body text-xs text-light-on-surface-variant font-medium">
          {pet.breed} · {pet.age_years > 0 ? `${pet.age_years}y ` : ''}
          {pet.age_months}m · {pet.weight_kg} kg
        </span>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline font-black text-lg text-ink truncate">{pet.name}</h3>
          {pet.allergies && pet.allergies.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-warning-container text-on-warning-container border border-ink text-[10px] font-bold shrink-0">
              {pet.allergies.length} {pet.allergies.length === 1 ? 'Allergy' : 'Allergies'}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="pt-2 border-t border-ink/15 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <Link
            href={`/chat?petId=${pet.id}`}
            onClick={(e) => e.stopPropagation()}
            title="Ask AI about this pet"
            className="p-1.5 rounded-full bg-white text-ink border border-ink hover:bg-brand-orange hover:text-ink transition-colors"
          >
            <span className="material-symbols-outlined text-base">auto_awesome</span>
          </Link>
          <Link
            href={`/medical?petId=${pet.id}`}
            onClick={(e) => e.stopPropagation()}
            title="View medical records"
            className="p-1.5 rounded-full bg-white text-ink border border-ink hover:bg-pastel-yellow transition-colors"
          >
            <span className="material-symbols-outlined text-base">medical_services</span>
          </Link>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(pet);
            }}
            title="Edit Pet"
            className="p-1.5 rounded-full bg-white text-ink border border-ink hover:bg-pastel-yellow transition-colors"
          >
            <span className="material-symbols-outlined text-base">edit</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Are you sure you want to delete ${pet.name}'s profile?`)) {
                onDelete(pet.id);
              }
            }}
            title="Delete Pet"
            className="p-1.5 rounded-full bg-white text-light-error border border-ink hover:bg-light-error hover:text-white transition-colors"
          >
            <span className="material-symbols-outlined text-base">delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
