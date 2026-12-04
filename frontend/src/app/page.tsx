'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';

const FEATURES = [
  {
    icon: 'pets',
    title: 'Multi-Pet Profiles & Records',
    description:
      'Manage unlimited pet profiles with medical logs, prescriptions, weight history, and allergy tracking.',
    badge: 'Supabase PostgreSQL',
    bg: 'bg-pastel-yellow',
  },
  {
    icon: 'center_focus_strong',
    title: 'AI Animal & Breed Scanner',
    description:
      'Upload photos, capture live webcam frames, or sample video to detect animals and classify breeds accurately.',
    badge: '23-Class MobileNetV2',
    bg: 'bg-pastel-mint',
  },
  {
    icon: 'chat_bubble',
    title: 'Profile-Aware AI Assistant',
    description:
      'Ask nutrition, grooming, and wellness questions tailored to your pet’s exact breed, age, and medical context.',
    badge: 'Context-Aware AI',
    bg: 'bg-pastel-lavender',
  },
  {
    icon: 'map',
    title: 'Nearby Vet Clinic Finder',
    description:
      'Locate nearby veterinary hospitals and 24/7 emergency care using GPS geolocation and interactive vector maps.',
    badge: 'Mapbox GL JS',
    bg: 'bg-pastel-peach',
  },
  {
    icon: 'vaccines',
    title: 'Vaccination Calendar & Alerts',
    description:
      'Track upcoming, overdue, and completed shots with automated countdown reminders so you never miss a booster.',
    badge: 'Smart Reminders',
    bg: 'bg-pastel-pink',
  },
  {
    icon: 'verified_user',
    title: 'Secure Cloud Authentication',
    description:
      'Protected user accounts, encrypted password sessions, and isolated personal pet health records.',
    badge: 'Supabase Auth',
    bg: 'bg-white',
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 pt-6 md:pt-12 pb-16 flex flex-col gap-12">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-white border-2 border-ink border-b-4 p-6 md:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-pastel-yellow border-2 border-ink font-headline text-xs font-bold text-ink">
            <span className="material-symbols-outlined text-base text-brand-orange">auto_awesome</span>
            <span>AI-Powered Smart Pet Care &amp; Management System</span>
          </div>

          <h1 className="font-headline font-black text-3xl sm:text-4xl md:text-5xl text-ink leading-tight tracking-tight">
            Complete Care, Breed AI &amp; Health Records for Every{' '}
            <span className="text-brand-orange underline decoration-4 underline-offset-4">
              Companion
            </span>
            .
          </h1>

          <p className="font-body text-sm md:text-base text-light-on-surface-variant leading-relaxed max-w-xl">
            Unify multi-pet medical records, computer vision breed scanning, profile-aware AI wellness
            guidance, nearby veterinary clinic discovery, and vaccination reminders in one secure platform.
          </p>

          {/* Primary Auth / Navigation CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!loading && user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-sm md:text-base font-bold shadow-sm transition-transform active:translate-y-0.5 hover:bg-brand-orange/95"
              >
                <span className="material-symbols-outlined text-xl">dashboard</span>
                <span>Go to My Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-sm md:text-base font-bold shadow-sm transition-transform active:translate-y-0.5 hover:bg-brand-orange/95"
                >
                  <span className="material-symbols-outlined text-xl">person_add</span>
                  <span>Create Account</span>
                </Link>
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-pastel-yellow text-ink border-2 border-ink border-b-4 font-headline text-sm md:text-base font-bold shadow-sm transition-transform active:translate-y-0.5"
                >
                  <span className="material-symbols-outlined text-xl">login</span>
                  <span>Login</span>
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-headline font-bold text-light-on-surface-variant">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-success">check_circle</span>
              Free Pet Parent Account
            </span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-success">check_circle</span>
              Desktop &amp; Mobile Responsive
            </span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-success">check_circle</span>
              SGBIT Belagavi Mini-Project
            </span>
          </div>
        </div>

        {/* Hero Visual Preview Card */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="relative rounded-2xl border-2 border-ink border-b-4 overflow-hidden bg-pastel-peach shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=80"
              alt="Happy Golden Retriever"
              className="w-full h-64 md:h-80 object-cover"
            />
            <div className="absolute bottom-3 left-3 right-3 p-3 rounded-xl bg-white/95 backdrop-blur-sm border-2 border-ink flex items-center justify-between gap-2 shadow-sm">
              <div>
                <p className="font-headline font-black text-xs text-ink">AI Scanner Ready</p>
                <p className="font-body text-[11px] text-light-on-surface-variant">
                  Golden Retriever &middot; 95% Match
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-pastel-mint border border-ink font-mono text-[11px] font-bold text-ink">
                23 Breeds
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand-orange">
              All-in-One Pet Healthcare
            </span>
            <h2 className="font-headline font-black text-2xl md:text-3xl text-ink">
              Everything Your Pets Need in One Place
            </h2>
          </div>
          {!user && (
            <Link
              href="/auth/signup"
              className="text-xs font-headline font-bold text-brand-orange hover:underline inline-flex items-center gap-1"
            >
              <span>Get started with a free account</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => (
            <article
              key={feat.title}
              className={`rounded-2xl ${feat.bg} border-2 border-ink border-b-4 p-5 flex flex-col justify-between gap-4 shadow-sm`}
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-11 h-11 rounded-xl bg-white border-2 border-ink flex items-center justify-center text-brand-orange">
                    <span className="material-symbols-outlined text-2xl">{feat.icon}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-ink font-mono text-[10px] font-bold text-ink">
                    {feat.badge}
                  </span>
                </div>
                <h3 className="font-headline font-black text-lg text-ink">{feat.title}</h3>
                <p className="font-body text-xs md:text-sm text-light-on-surface-variant leading-relaxed">
                  {feat.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom Account Callout */}
      {!user && (
        <section className="rounded-3xl bg-pastel-mint border-2 border-ink border-b-4 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <h2 className="font-headline font-black text-xl md:text-2xl text-ink">
              Ready to manage your pets smarter?
            </h2>
            <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
              Create your secure account in seconds or sign in to access your multi-pet dashboard.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              href="/auth/signup"
              className="px-6 py-3 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-sm font-bold transition-transform active:translate-y-0.5"
            >
              Create Account
            </Link>
            <Link
              href="/auth/login"
              className="px-6 py-3 rounded-full bg-white text-ink border-2 border-ink border-b-4 font-headline text-sm font-bold transition-transform active:translate-y-0.5"
            >
              Login
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
