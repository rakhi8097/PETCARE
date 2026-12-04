'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

export function FloatingNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (!user || pathname === '/' || pathname.startsWith('/auth/')) {
    return null;
  }

  const isHome = pathname === '/dashboard';
  const isClinics = pathname.startsWith('/clinics');
  const isVision = pathname.startsWith('/vision');
  const isChat = pathname.startsWith('/chat');
  const isVaccines = pathname.startsWith('/vaccinations');
  const isMedical = pathname.startsWith('/medical');

  return (
    <nav aria-label="Primary navigation" className="fixed bottom-4 left-0 right-0 z-40 px-4 max-w-md mx-auto flex items-center justify-between gap-3 pointer-events-none lg:hidden">
      <div className="flex-1 rounded-full bg-white border-2 border-ink border-b-4 px-2 py-1.5 flex items-center justify-between pointer-events-auto shadow-lg">
        {/* Home */}
        <Link
          href="/dashboard"
          aria-label="Home"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:translate-y-0.5 ${
            isHome
              ? 'bg-brand-orange text-on-brand-orange border-2 border-ink'
              : 'text-[#554336] hover:text-ink'
          }`}
        >
          <span
            className="material-symbols-outlined text-xl"
            style={isHome ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            home
          </span>
        </Link>

        {/* Vet Map */}
        <Link
          href="/clinics"
          aria-label="Vet Map"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:translate-y-0.5 ${
            isClinics
              ? 'bg-brand-orange text-on-brand-orange border-2 border-ink'
              : 'text-[#554336] hover:text-ink'
          }`}
        >
          <span
            className="material-symbols-outlined text-xl"
            style={isClinics ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            map
          </span>
        </Link>

        {/* AI Scanner */}
        <Link
          href="/vision"
          aria-label="AI Breed Scanner"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:translate-y-0.5 ${
            isVision
              ? 'bg-brand-orange text-on-brand-orange border-2 border-ink'
              : 'text-[#554336] hover:text-ink'
          }`}
        >
          <span
            className="material-symbols-outlined text-xl"
            style={isVision ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            center_focus_strong
          </span>
        </Link>

        {/* AI Chat */}
        <Link
          href="/chat"
          aria-label="AI Chat"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:translate-y-0.5 ${
            isChat
              ? 'bg-brand-orange text-on-brand-orange border-2 border-ink'
              : 'text-[#554336] hover:text-ink'
          }`}
        >
          <span
            className="material-symbols-outlined text-xl"
            style={isChat ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            chat_bubble
          </span>
        </Link>

        {/* Vaccines */}
        <Link
          href="/vaccinations"
          aria-label="Vaccines and Reminders"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:translate-y-0.5 ${
            isVaccines
              ? 'bg-brand-orange text-on-brand-orange border-2 border-ink'
              : 'text-[#554336] hover:text-ink'
          }`}
        >
          <span
            className="material-symbols-outlined text-xl"
            style={isVaccines ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            vaccines
          </span>
        </Link>
      </div>

      {/* Pet Profile Button */}
      <Link
        href="/medical"
        aria-label="Pet Profile"
        className={`w-12 h-12 rounded-full border-2 border-ink border-b-4 flex items-center justify-center pointer-events-auto transition-transform active:translate-y-0.5 shadow-lg shrink-0 ${
          isMedical
            ? 'bg-brand-orange text-on-brand-orange'
            : 'bg-white text-ink hover:bg-pastel-yellow'
        }`}
      >
        <span
          className="material-symbols-outlined text-2xl"
          style={isMedical ? { fontVariationSettings: "'FILL' 1" } : undefined}
        >
          pets
        </span>
      </Link>
    </nav>
  );
}
