'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Pet, PetCreate, Vaccination, Reminder } from '@/lib/types';
import { getPets, createPet, updatePet, deletePet, getVaccinations, getReminders } from '@/lib/api';
import { PetCard } from '@/components/PetCard';
import { AddPetModal } from '@/components/AddPetModal';

export default function DashboardPage() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<'All' | 'Dog' | 'Cat'>('All');

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const [petsData, vacData, remData] = await Promise.all([
        getPets(),
        getVaccinations(),
        getReminders(),
      ]);
      setPets(petsData);
      setVaccinations(vacData);
      setReminders(remData);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddPet(petData: PetCreate) {
    if (editingPet) {
      const updated = await updatePet(editingPet.id, petData);
      setPets(pets.map((p) => (p.id === updated.id ? updated : p)));
      setEditingPet(null);
    } else {
      const created = await createPet(petData);
      setPets([created, ...pets]);
    }
    window.dispatchEvent(new Event('petcare:data-updated'));
  }

  async function handleDeletePet(petId: string) {
    await deletePet(petId);
    setPets(pets.filter((p) => p.id !== petId));
    setReminders(reminders.filter((r) => r.pet_id !== petId));
    window.dispatchEvent(new Event('petcare:data-updated'));
  }

  function handleOpenEdit(pet: Pet) {
    setEditingPet(pet);
    setAddModalOpen(true);
  }

  // Filter logic (matches name, breed, or species)
  const filteredPets = pets.filter((pet) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      pet.name.toLowerCase().includes(q) ||
      pet.breed.toLowerCase().includes(q) ||
      pet.species.toLowerCase().includes(q);
    const matchesSpecies =
      selectedSpecies === 'All'
        ? true
        : pet.species.toLowerCase() === selectedSpecies.toLowerCase();
    return matchesSearch && matchesSpecies;
  });

  // Real urgent/overdue or next upcoming reminder
  const topAlert =
    reminders.find((r) => r.status === 'overdue' || r.status === 'urgent') || reminders[0] || null;

  return (
    <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-28 flex flex-col gap-6">
      {/* Top Search Bar & Quick Actions */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex-1 flex items-center gap-2 px-4 py-3 rounded-full bg-white border-2 border-ink border-b-4 shadow-sm"
        >
          <span className="material-symbols-outlined text-ink text-xl">search</span>
          <input
            type="search"
            aria-label="Search pets by name, breed, or species"
            placeholder="Search pets by name, breed, or species..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent border-none p-0 focus:outline-none focus:ring-0 font-body text-sm text-ink placeholder:text-light-on-surface-variant"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-headline font-bold text-light-on-surface-variant hover:text-ink px-2"
            >
              Clear
            </button>
          )}
        </form>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/vision"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-pastel-peach text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shadow-sm hover:bg-pastel-peach/90"
          >
            <span className="material-symbols-outlined text-base text-brand-orange">center_focus_strong</span>
            <span>AI Breed Scanner</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setEditingPet(null);
              setAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shadow-sm hover:bg-brand-orange/95"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Add Pet Profile</span>
          </button>
        </div>
      </div>

      {/* Species & Quick-Action Cards Bento (Dogs, Cats, AI Scan — all with real pics) */}
      <section aria-label="Pet categories and AI scan" className="grid grid-cols-3 gap-3 md:gap-4 items-stretch">
        {/* Dogs */}
        <button
          type="button"
          onClick={() => setSelectedSpecies(selectedSpecies === 'Dog' ? 'All' : 'Dog')}
          className={`h-full rounded-xl text-ink border-2 border-ink border-b-4 p-2.5 md:p-3.5 flex flex-col items-center justify-between gap-2 transition-transform active:translate-y-0.5 shadow-xs ${
            selectedSpecies === 'Dog'
              ? 'bg-brand-orange ring-2 ring-ink ring-offset-2'
              : 'bg-pastel-yellow hover:bg-pastel-yellow/90'
          }`}
        >
          <div className="w-full flex items-center justify-between">
            <span className="font-headline text-xs md:text-sm font-bold">Dogs</span>
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/80 border border-ink">
              {pets.filter((p) => p.species.toLowerCase() === 'dog').length}
            </span>
          </div>
          <img
            src="/images/dog-category.jpg"
            alt="Dogs category"
            className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover border-2 border-ink bg-white"
          />
        </button>

        {/* Cats */}
        <button
          type="button"
          onClick={() => setSelectedSpecies(selectedSpecies === 'Cat' ? 'All' : 'Cat')}
          className={`h-full rounded-xl text-ink border-2 border-ink border-b-4 p-2.5 md:p-3.5 flex flex-col items-center justify-between gap-2 transition-transform active:translate-y-0.5 shadow-xs ${
            selectedSpecies === 'Cat'
              ? 'bg-brand-orange ring-2 ring-ink ring-offset-2'
              : 'bg-pastel-lilac hover:bg-pastel-lilac/90'
          }`}
        >
          <div className="w-full flex items-center justify-between">
            <span className="font-headline text-xs md:text-sm font-bold">Cats</span>
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/80 border border-ink">
              {pets.filter((p) => p.species.toLowerCase() === 'cat').length}
            </span>
          </div>
          <img
            src="/images/cat-category.jpg"
            alt="Cats category"
            className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover border-2 border-ink bg-white"
          />
        </button>

        {/* AI Scan */}
        <Link
          href="/vision"
          className="h-full rounded-xl bg-pastel-peach text-ink border-2 border-ink border-b-4 p-2.5 md:p-3.5 flex flex-col items-center justify-between gap-2 transition-transform active:translate-y-0.5 shadow-xs hover:bg-pastel-peach/90"
        >
          <div className="w-full flex items-center justify-between">
            <span className="font-headline text-xs md:text-sm font-bold">AI Scan</span>
            <span className="material-symbols-outlined text-base text-brand-orange">center_focus_strong</span>
          </div>
          <img
            src="/images/ai-scan-category.jpg"
            alt="AI breed scanner"
            className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover border-2 border-ink bg-white"
          />
        </Link>
      </section>

      {/* Vaccination Alert Banner */}
      {topAlert ? (
        <article className="rounded-2xl bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white border-2 border-ink flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl text-brand-orange">vaccines</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline font-black text-base md:text-lg text-ink leading-tight">
                  {topAlert.title}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-white text-ink border border-ink text-[10px] font-mono font-bold uppercase">
                  {topAlert.status}
                </span>
              </div>
              <p className="font-body text-xs md:text-sm text-ink/90 font-medium">
                {topAlert.pet_name} · Due {topAlert.due_date} · {topAlert.message}
              </p>
            </div>
          </div>
          <Link
            href="/vaccinations"
            className="px-4 py-2 rounded-full bg-white text-ink border-2 border-ink font-headline text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5 hover:bg-pastel-yellow"
          >
            View Vaccination Plan →
          </Link>
        </article>
      ) : (
        <article className="rounded-2xl bg-pastel-mint text-ink border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white border-2 border-ink flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl text-success">verified</span>
            </div>
            <div>
              <h2 className="font-headline font-black text-base md:text-lg text-ink">
                All Vaccinations Up to Date
              </h2>
              <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                No overdue or urgent immunizations pending across your pet profiles.
              </p>
            </div>
          </div>
          <Link
            href="/vaccinations"
            className="px-4 py-2 rounded-full bg-white text-ink border-2 border-ink font-headline text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5 hover:bg-pastel-yellow"
          >
            Open Vaccine Calendar →
          </Link>
        </article>
      )}

      {/* Multi-Pet Header & Responsive Grid */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-headline font-black text-xl md:text-2xl text-ink">
              Registered Pet Profiles ({filteredPets.length})
            </h2>
            {selectedSpecies !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedSpecies('All')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pastel-yellow border border-ink text-xs font-headline font-bold hover:bg-pastel-pink"
              >
                <span>{selectedSpecies}s</span>
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingPet(null);
              setAddModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-pastel-yellow text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shadow-sm hover:bg-pastel-yellow/90"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Add Pet Profile</span>
          </button>
        </div>

        {/* Multi-Pet Grid */}
        {loading ? (
          <div className="p-12 text-center bg-white rounded-2xl border-2 border-ink">
            <span className="material-symbols-outlined text-4xl text-brand-orange animate-spin">progress_activity</span>
            <p className="font-headline text-sm font-bold text-ink mt-2">Loading pet registry from Supabase...</p>
          </div>
        ) : filteredPets.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border-2 border-ink flex flex-col items-center gap-3 shadow-sm">
            <span className="material-symbols-outlined text-5xl text-brand-orange">pets</span>
            <h3 className="font-headline font-bold text-lg text-ink">No pets found</h3>
            <p className="font-body text-xs md:text-sm text-light-on-surface-variant max-w-md">
              {searchQuery ? `No pets matching "${searchQuery}".` : 'Add your first pet profile or scan via the AI Breed Scanner.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingPet(null);
                setAddModalOpen(true);
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink font-headline text-xs font-bold"
            >
              Create Pet Profile
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
            {filteredPets.map((pet, idx) => {
              const overdueCount = vaccinations.filter(
                (v) => v.pet_id === pet.id && v.status === 'overdue'
              ).length;
              return (
                <PetCard
                  key={pet.id}
                  pet={pet}
                  index={idx}
                  overdueCount={overdueCount}
                  onEdit={handleOpenEdit}
                  onDelete={handleDeletePet}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Pet Modal */}
      <AddPetModal
        isOpen={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          setEditingPet(null);
        }}
        onSubmit={handleAddPet}
        initialData={editingPet}
      />
    </div>
  );
}
