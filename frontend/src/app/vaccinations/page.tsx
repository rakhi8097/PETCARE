'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { Pet, Vaccination, VaccinationCreate } from '@/lib/types';
import { getPets, getVaccinations, createVaccination, updateVaccination, deleteVaccination } from '@/lib/api';
import { VaccineModal } from '@/components/VaccineModal';

function VaccinationsContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get('petId');

  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(initialPetId || null);
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [pushAlertStates, setPushAlertStates] = useState<{ [id: string]: boolean }>({});

  useEffect(() => {
    async function init() {
      try {
        const petList = await getPets();
        setPets(petList);
        if (initialPetId) {
          setSelectedPetId(initialPetId);
        }
      } catch (e) {
        console.error('Failed to load pets:', e);
      }
    }
    init();
  }, [initialPetId]);

  useEffect(() => {
    loadVaccinations();
  }, [selectedPetId]);

  async function loadVaccinations() {
    setLoading(true);
    try {
      const data = await getVaccinations(selectedPetId || undefined);
      setVaccinations(data);
      const alerts: { [id: string]: boolean } = {};
      data.forEach((v) => {
        alerts[v.id] = true;
      });
      setPushAlertStates(alerts);
    } catch (err) {
      console.error('Failed to load vaccinations:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateVaccine(data: VaccinationCreate) {
    const created = await createVaccination(data);
    setVaccinations([...vaccinations, created]);
    window.dispatchEvent(new Event('petcare:data-updated'));
  }

  async function handleMarkComplete(vac: Vaccination) {
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#F48C25', '#15803D', '#C7D2FE', '#FDE68A'],
      });
    } catch {
      // quiet confetti fallback
    }

    const todayStr = new Date().toISOString().split('T')[0];
    await updateVaccination(vac.id, {
      status: 'completed',
      administered_date: todayStr,
    });
    setVaccinations(
      vaccinations.map((v) =>
        v.id === vac.id ? { ...v, status: 'completed', administered_date: todayStr } : v
      )
    );
    window.dispatchEvent(new Event('petcare:data-updated'));
  }

  async function handleDelete(vacId: string) {
    if (confirm('Delete this vaccination schedule entry?')) {
      await deleteVaccination(vacId);
      setVaccinations(vaccinations.filter((v) => v.id !== vacId));
      window.dispatchEvent(new Event('petcare:data-updated'));
    }
  }

  const dueSoonCount = vaccinations.filter(
    (v) => v.status === 'upcoming' || v.status === 'overdue'
  ).length;

  // Dynamic 5-day calendar strip centered on today
  const weekDays = [-2, -1, 0, 1, 2].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const iso = d.toISOString().split('T')[0];
    const hasDue = vaccinations.some((v) => (v.next_due_date || v.due_date) === iso);
    return {
      iso,
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(d.getDate()).padStart(2, '0'),
      isToday: offset === 0,
      hasDue,
    };
  });

  return (
    <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-28 md:pb-12 flex flex-col gap-6">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to Home"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-ink border-2 border-ink border-b-4 transition-transform active:translate-y-0.5"
          >
            <span className="material-symbols-outlined text-xl">chevron_left</span>
          </Link>
          <div className="flex flex-col">
            <h1 className="font-headline font-black text-xl md:text-2xl text-ink leading-tight">
              Vaccination Calendar &amp; Reminders
            </h1>
            <p className="font-body text-xs text-light-on-surface-variant hidden sm:block">
              Automated immunization tracking with Firebase Cloud Messaging (FCM) push alerts
            </p>
          </div>
        </div>
        <span className="px-3.5 py-1 rounded-full bg-pastel-yellow text-ink border-2 border-ink font-headline text-xs font-bold shrink-0">
          {dueSoonCount} Due Soon
        </span>
      </header>

      {/* Main Responsive Layout (Desktop: Controls & Calendar on Left 4 Cols, Vaccine Cards on Right 8 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Filter Pills, Compact Calendar, & Schedule Button (4 Cols on Desktop) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Pet Filter Section */}
          <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 flex flex-col gap-2.5 shadow-sm">
            <span className="font-headline text-xs font-bold text-ink">Filter by Pet Profile</span>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedPetId(null)}
                className={`px-3.5 py-1.5 rounded-full border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 ${
                  selectedPetId === null ? 'bg-brand-orange text-on-brand-orange' : 'bg-light-surface-container text-ink'
                }`}
              >
                All Pets
              </button>
              {pets.map((pet, idx) => {
                const colors = [
                  'bg-pastel-pink',
                  'bg-pastel-lavender',
                  'bg-pastel-mint',
                  'bg-pastel-peach',
                  'bg-pastel-yellow',
                ];
                const colorClass = colors[idx % colors.length];
                const isSelected = selectedPetId === pet.id;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => setSelectedPetId(isSelected ? null : pet.id)}
                    className={`px-3.5 py-1.5 rounded-full border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 ${
                      isSelected ? 'bg-brand-orange text-on-brand-orange' : `${colorClass} text-ink`
                    }`}
                  >
                    {pet.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic 5-Day Week Calendar Strip */}
          <section
            aria-label="Current week calendar"
            className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 grid grid-cols-5 gap-2 text-center shadow-sm"
          >
            {weekDays.map((day) => (
              <div
                key={day.iso}
                className={`py-2.5 rounded-xl flex flex-col items-center gap-0.5 relative ${
                  day.isToday
                    ? 'bg-brand-orange text-on-brand-orange border-2 border-ink shadow-sm'
                    : ''
                }`}
              >
                <span
                  className={`text-xs ${
                    day.isToday
                      ? 'font-headline font-bold'
                      : 'font-body text-light-on-surface-variant font-medium'
                  }`}
                >
                  {day.weekday}
                </span>
                <span className={`text-sm text-ink ${day.isToday ? 'font-headline font-black' : 'font-headline font-bold'}`}>
                  {day.dayNum}
                </span>
                {day.hasDue && (
                  <span className="w-1.5 h-1.5 rounded-full bg-ink mt-0.5" title="Vaccination due" />
                )}
              </div>
            ))}
          </section>

          {/* Schedule / Add Action Button */}
          <button
            onClick={() => setModalOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-xs md:text-sm font-bold transition-transform active:translate-y-0.5 shadow-sm hover:bg-brand-orange/95"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            <span>Schedule New Vaccination</span>
          </button>
        </div>

        {/* Right Column: Vaccine & Medication Cards (8 Cols on Desktop, Responsive 2-Col Grid) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline font-bold text-base md:text-lg text-ink">
              Immunization Schedule ({vaccinations.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-12 text-center bg-white rounded-2xl border-2 border-ink">
              <span className="material-symbols-outlined text-4xl text-brand-orange animate-spin">progress_activity</span>
              <p className="font-headline text-sm font-bold text-ink mt-2">Loading vaccination calendar...</p>
            </div>
          ) : vaccinations.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border-2 border-ink flex flex-col items-center gap-3 shadow-sm">
              <span className="material-symbols-outlined text-5xl text-brand-orange">vaccines</span>
              <h3 className="font-headline font-bold text-lg text-ink">No vaccinations scheduled</h3>
              <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                Tap &quot;Schedule New Vaccination&quot; to register upcoming boosters or preventive treatments.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vaccinations.map((vac) => {
                const pet = pets.find((p) => p.id === vac.pet_id);
                const isCompleted = vac.status === 'completed';
                const isOverdue = vac.status === 'overdue';

                return (
                  <article
                    key={vac.id}
                    className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col justify-between gap-3.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        {pet?.photo_url ? (
                          <img
                            src={pet.photo_url}
                            alt={pet.name}
                            className="w-11 h-11 rounded-full object-cover border-2 border-ink shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-pastel-yellow border-2 border-ink flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-lg text-brand-orange">pets</span>
                          </div>
                        )}
                        <div className="flex flex-col min-w-0">
                          <h3 className="font-headline font-bold text-sm md:text-base text-ink leading-tight truncate">
                            {vac.vaccine_name}
                          </h3>
                          <span className="font-body text-xs text-light-on-surface-variant truncate">
                            {pet?.name || 'Pet'} · {vac.clinic_name || 'Belgaum Veterinary Hospital'}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-0.5 rounded-full border border-ink font-headline text-[10px] font-bold capitalize shrink-0 ${
                          isCompleted
                            ? 'bg-success-container text-on-success-container'
                            : isOverdue
                            ? 'bg-pastel-pink text-light-error'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {isCompleted ? 'Completed' : isOverdue ? 'Overdue' : 'Due Soon'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                      <span className="font-mono text-xs font-semibold text-light-on-surface-variant">
                        Due: {vac.next_due_date || vac.due_date || 'Scheduled'}
                      </span>

                      <div className="flex items-center gap-2">
                        {!isCompleted && (
                          <button
                            onClick={() => handleMarkComplete(vac)}
                            className="px-3 py-1 rounded-full bg-success text-white border border-ink text-[11px] font-headline font-bold hover:bg-success/90 transition-transform active:translate-y-0.5 shadow-xs"
                          >
                            Mark Done
                          </button>
                        )}

                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <span className="font-body text-xs text-light-on-surface-variant">Push</span>
                          <input
                            type="checkbox"
                            checked={pushAlertStates[vac.id] ?? true}
                            onChange={(e) =>
                              setPushAlertStates({ ...pushAlertStates, [vac.id]: e.target.checked })
                            }
                            className="w-4 h-4 rounded text-brand-orange border-2 border-ink focus:ring-0"
                          />
                        </label>

                        <button
                          onClick={() => handleDelete(vac.id)}
                          className="p-1 rounded-full text-light-error hover:bg-pastel-pink transition-colors"
                          title="Delete Entry"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Vaccine Modal */}
      <VaccineModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateVaccine}
        pets={pets}
        defaultPetId={selectedPetId}
      />
    </div>
  );
}

export default function VaccinationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-headline font-bold">Loading Vaccination Center...</div>}>
      <VaccinationsContent />
    </Suspense>
  );
}
