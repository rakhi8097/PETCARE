'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NotificationCenter } from './NotificationCenter';
import { useAuth } from './AuthProvider';
import { getReminders } from '@/lib/api';
import { Reminder } from '@/lib/types';

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useEffect(() => {
    if (!user) return;
    async function loadReminders() {
      try {
        const data = await getReminders();
        setReminders(data);
      } catch {
        // quiet fallback
      }
    }
    loadReminders();
    const handleRefresh = () => loadReminders();
    window.addEventListener('petcare:data-updated', handleRefresh);
    return () => window.removeEventListener('petcare:data-updated', handleRefresh);
  }, [user]);

  const hasUrgent = reminders.some((r) => r.status === 'overdue' || r.status === 'urgent');

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/medical', label: 'Pet Records', icon: 'pets' },
    { href: '/vision', label: 'AI Scanner', icon: 'center_focus_strong' },
    { href: '/chat', label: 'AI Chatbot', icon: 'chat_bubble' },
    { href: '/clinics', label: 'Vet Clinics', icon: 'map' },
    { href: '/vaccinations', label: 'Vaccines', icon: 'vaccines' },
  ];

  const userDisplayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Pet Parent';

  return (
    <header className="sticky top-0 z-40 bg-light-surface/95 backdrop-blur-md border-b-2 border-ink">
      <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-2.5">
          <Link
            href={user ? '/dashboard' : '/'}
            className="w-10 h-10 rounded-full border-2 border-ink bg-brand-orange text-on-brand-orange flex items-center justify-center shrink-0 transition-transform active:translate-y-0.5"
            title="PawPal AI"
          >
            <span className="material-symbols-outlined text-xl">pets</span>
          </Link>
          <Link href={user ? '/dashboard' : '/'} className="flex flex-col">
            <span className="font-headline font-black text-lg text-ink leading-tight flex items-center gap-1.5">
              PawPal <span className="text-brand-orange">AI</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-pastel-mint border border-ink text-ink">
                SGBIT
              </span>
            </span>
            <span className="text-[11px] font-body text-light-on-surface-variant hidden sm:inline">
              Smart Pet Care &amp; AI Clinic
            </span>
          </Link>
        </div>

        {/* Center: Desktop Navigation Pills (only when authenticated) */}
        {user && (
          <div className="hidden lg:flex items-center gap-1 bg-white px-2 py-1 rounded-full border-2 border-ink">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-headline font-bold transition-all ${
                    isActive
                      ? 'bg-brand-orange text-on-brand-orange border border-ink'
                      : 'text-light-on-surface-variant hover:text-ink hover:bg-light-surface-container-low'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">{link.icon}</span>
                  {link.label}
                </Link>
              );
            })}
          </div>
        )}

        {/* Right Controls */}
        {user ? (
          <div className="relative flex items-center gap-2">
            <div className="hidden sm:flex flex-col items-end pr-2 border-r border-light-outline-variant">
              <span className="font-headline font-bold text-xs text-ink max-w-[130px] truncate">
                {userDisplayName}
              </span>
              <span className="font-body text-[10px] text-light-on-surface-variant max-w-[130px] truncate">
                {user.email}
              </span>
            </div>

            <button
              onClick={() => setNotificationOpen(!notificationOpen)}
              type="button"
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-ink border-2 border-ink border-b-4 transition-transform active:translate-y-0.5 shrink-0"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {hasUrgent && (
                <span className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-brand-orange border border-ink animate-pulse" />
              )}
            </button>

            <button
              onClick={signOut}
              type="button"
              title="Sign Out"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white hover:bg-pastel-pink text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shrink-0"
            >
              <span className="material-symbols-outlined text-base">logout</span>
              <span className="hidden sm:inline">Logout</span>
            </button>

            {notificationOpen && (
              <NotificationCenter reminders={reminders} onClose={() => setNotificationOpen(false)} />
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {!loading && (
              <>
                <Link
                  href="/auth/login"
                  className="px-4 py-2 rounded-full bg-white hover:bg-pastel-yellow text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5"
                >
                  Login
                </Link>
                <Link
                  href="/auth/signup"
                  className="px-4 py-2 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
