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
  const [selectedSpecies, setSelectedSpecies] = useState<'All' | 'Dog' | 'Cat' | 'Small'>('All');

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
  }

  async function handleDeletePet(petId: string) {
    await deletePet(petId);
    setPets(pets.filter((p) => p.id !== petId));
  }

  function handleOpenEdit(pet: Pet) {
    setEditingPet(pet);
    setAddModalOpen(true);
  }

  // Filter logic
  const filteredPets = pets.filter((pet) => {
    const matchesSearch =
      pet.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pet.breed.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSpecies =
      selectedSpecies === 'All'
        ? true
        : selectedSpecies === 'Small'
        ? pet.species !== 'Dog' && pet.species !== 'Cat'
        : pet.species.toLowerCase() === selectedSpecies.toLowerCase();
    return matchesSearch && matchesSpecies;
  });

  // Top urgent alert
  const topAlert = reminders.find((r) => r.status === 'urgent' || r.status === 'overdue') || {
    id: 'sample-reminder',
    title: 'Rabies Booster Due',
    pet_name: pets[0]?.name || 'Ember',
    due_date: 'In 3 days (Nov 30)',
    status: 'urgent',
    pet_id: pets[0]?.id || '',
  };

  return (
    <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-28 flex flex-col gap-6">
      {/* Top Search Bar & Quick Categories Section */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        {/* Search Bar */}
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex-1 flex items-center gap-2 px-4 py-3 rounded-full bg-white border-2 border-ink border-b-4 shadow-sm"
        >
          <span className="material-symbols-outlined text-ink text-xl">search</span>
          <input
            type="search"
            aria-label="Search pets, vaccines, or vets"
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

        {/* Quick Add CTA on Desktop */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/vision"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-pastel-peach text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shadow-sm hover:bg-pastel-peach/90"
          >
            <span className="material-symbols-outlined text-base text-brand-orange">center_focus_strong</span>
            <span>AI Breed Scanner</span>
          </Link>

          <button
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

      {/* Species & Quick-Action Cards Bento */}
      <section aria-label="Pet categories and AI scan" className="grid grid-cols-4 gap-3 md:gap-4 items-stretch">
        {/* Dogs */}
        <button
          type="button"
          onClick={() => setSelectedSpecies(selectedSpecies === 'Dog' ? 'All' : 'Dog')}
          className={`h-full rounded-xl text-ink border-2 border-ink border-b-4 p-2.5 md:p-3 flex flex-col items-center justify-between gap-1.5 transition-transform active:translate-y-0.5 shadow-xs ${
            selectedSpecies === 'Dog' ? 'bg-brand-orange text-white ring-2 ring-ink ring-offset-2' : 'bg-pastel-yellow hover:bg-pastel-yellow/90'
          }`}
        >
          <span className="font-headline text-xs md:text-sm font-bold self-start">Dogs</span>
          <img
            src="https://lh3.googleusercontent.com/aida/ALJJyrDN7PP0qk1MM-Pxz9ZXrf9kbr4K9B_O_Ox6oFA3jqAOZZlul-sXJKw_pYCGl2dG9CNrMc1A6h3lQZwCI9Su39uQqll68JTkld6iVIRAyC4S84sHFG3gytys69Pp0MW8x8IvRrXYJi20p3-r0S6Ea-2ak_hnh6AS74o7HiS3vVYC0VP9bX-dcmsH8VZ9g9dUXgt3nUubDLecBj4dFxqUBnYxfEUSis4e470jds47NS3vXmvHHZiqVcVkzUpuWNa4T1mT"
            alt="Dogs category"
            className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover border border-ink"
          />
        </button>

        {/* Cats */}
        <button
          type="button"
          onClick={() => setSelectedSpecies(selectedSpecies === 'Cat' ? 'All' : 'Cat')}
          className={`h-full rounded-xl text-ink border-2 border-ink border-b-4 p-2.5 md:p-3 flex flex-col items-center justify-between gap-1.5 transition-transform active:translate-y-0.5 shadow-xs ${
            selectedSpecies === 'Cat' ? 'bg-brand-orange text-white ring-2 ring-ink ring-offset-2' : 'bg-pastel-lilac hover:bg-pastel-lilac/90'
          }`}
        >
          <span className="font-headline text-xs md:text-sm font-bold self-start">Cats</span>
          <img
            src="https://lh3.googleusercontent.com/aida/ALJJyrDJG7plEksITMbr2XaMt1GG9lVfsNRIe08T6gF8xC3zIGMDv6Ko3ilQ24kiaS2wUk8xMloG4hahoDHRedRPsJBocClXeWQF3qwtvVkMj3ahNnOqN2_IeeICBO_RkH5abkhf1iDtJhEq4DBkjSKJPtaf8ua6FIcbzy41lvBQfKTdko6Xfymb2OPaLYeH6EsD0XIR4h55PBJg-osHTjbS_BXo4G-NtpBwZLtzBGhOjXJzPUN9bnNRujlbwW_bMx_sTFdd"
            alt="Cats category"
            className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover border border-ink"
          />
        </button>

        {/* Small Pets */}
        <button
          type="button"
          onClick={() => setSelectedSpecies(selectedSpecies === 'Small' ? 'All' : 'Small')}
          className={`h-full rounded-xl text-ink border-2 border-ink border-b-4 p-2.5 md:p-3 flex flex-col items-center justify-between gap-1.5 transition-transform active:translate-y-0.5 shadow-xs ${
            selectedSpecies === 'Small' ? 'bg-brand-orange text-white ring-2 ring-ink ring-offset-2' : 'bg-pastel-mint hover:bg-pastel-mint/90'
          }`}
        >
          <span className="font-headline text-xs md:text-sm font-bold self-start">Small Pets</span>
          <img
            src="https://lh3.googleusercontent.com/aida/ALJJyrCXksCzA4hKac1_JDerYCEiMBJ_2kwZOYptynZI5kP1BgPdD8nTRP0lHhInQOR9e0u0cAQB42Zk3Kuq0wxbPuRbVkrbahIE3af8mkW7jbhOuOxWmxVhcN75BUrYFWlU7mnLo2iXyNRd39aF2eSfNyHdlqey6LOeAvbsurn3C8a7gkGv-d3R5Ox017vvcz-KtPcV6ntgDf6M6H3eSwqX_IBz3h_dAD1kZiqNks1UixDdXGUoAi8nPM1eLRfnbTGxFpjaXw"
            alt="Small pets category"
            className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover border border-ink"
          />
        </button>

        {/* AI Scan */}
        <Link
          href="/vision"
          className="h-full rounded-xl bg-pastel-peach text-ink border-2 border-ink border-b-4 p-2.5 md:p-3 flex flex-col items-center justify-between gap-1.5 transition-transform active:translate-y-0.5 shadow-xs hover:bg-pastel-peach/90"
        >
          <span className="font-headline text-xs md:text-sm font-bold self-start">AI Scan</span>
          <div className="w-12 h-12 md:w-16 md:h-16 rounded-lg bg-brand-orange text-on-brand-orange border border-ink flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl md:text-3xl">center_focus_strong</span>
          </div>
        </Link>
      </section>

      {/* High-Contrast Orange Alert / Reminder Banner */}
      <article className="rounded-2xl bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-white border-2 border-ink flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl text-brand-orange">vaccines</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="font-headline font-black text-base md:text-lg text-ink leading-tight">
                {topAlert.title}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-white text-ink border border-ink text-[10px] font-mono font-bold uppercase">
                {topAlert.status}
              </span>
            </div>
            <p className="font-body text-xs md:text-sm text-ink/90 font-medium">
              {topAlert.pet_name} · {topAlert.due_date} · Paws &amp; Claws Vet Clinic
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

      {/* Multi-Pet Header & Responsive Grid */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="font-headline font-black text-xl md:text-2xl text-ink">
              Registered Pet Profiles ({filteredPets.length})
            </h2>
            {selectedSpecies !== 'All' && (
              <span className="px-2.5 py-0.5 rounded-full bg-pastel-yellow border border-ink text-xs font-headline font-bold">
                {selectedSpecies}s
              </span>
            )}
          </div>
          <button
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

        {/* Multi-Pet Grid: Responsive for Phone (1-2), Tablet (2-3), Desktop (3-4) */}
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
              onClick={() => {
                setEditingPet(null);
                setAddModalOpen(true);
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-brand-orange text-white border-2 border-ink font-headline text-xs font-bold"
            >
              Create Pet Profile
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
            {filteredPets.map((pet, idx) => (
              <PetCard
                key={pet.id}
                pet={pet}
                index={idx}
                onEdit={handleOpenEdit}
                onDelete={handleDeletePet}
              />
            ))}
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
