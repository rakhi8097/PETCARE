'use client';

import React from 'react';
import { Pet } from '@/lib/types';
import { PawPrint, Plus } from 'lucide-react';

interface PetSelectorProps {
  pets: Pet[];
  selectedPetId?: string | null;
  onSelectPet: (petId: string | null) => void;
  onAddNewClick?: () => void;
  showAllOption?: boolean;
}

export function PetSelector({
  pets,
  selectedPetId,
  onSelectPet,
  onAddNewClick,
  showAllOption = true,
}: PetSelectorProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
      {showAllOption && (
        <button
          onClick={() => onSelectPet(null)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            selectedPetId === null || selectedPetId === undefined
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300'
          }`}
        >
          <PawPrint className="w-3.5 h-3.5" />
          All Pets ({pets.length})
        </button>
      )}

      {pets.map((pet) => {
        const isSelected = selectedPetId === pet.id;
        return (
          <button
            key={pet.id}
            onClick={() => onSelectPet(pet.id)}
            className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              isSelected
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20 ring-2 ring-emerald-500 ring-offset-2'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
            }`}
          >
            {pet.photo_url ? (
              <img
                src={pet.photo_url}
                alt={pet.name}
                className="w-6 h-6 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  isSelected ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {pet.name.charAt(0)}
              </div>
            )}
            <div className="text-left">
              <span className="font-semibold block leading-tight">{pet.name}</span>
              <span className={`text-[10px] block leading-none opacity-80`}>
                {pet.breed}
              </span>
            </div>
          </button>
        );
      })}

      {onAddNewClick && (
        <button
          onClick={onAddNewClick}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-emerald-700 bg-emerald-50 border border-dashed border-emerald-300 hover:bg-emerald-100 transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Pet
        </button>
      )}
    </div>
  );
}
