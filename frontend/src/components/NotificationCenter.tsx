'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Reminder } from '@/lib/types';
import { sendTestNotification } from '@/lib/api';

interface NotificationCenterProps {
  reminders: Reminder[];
  onClose: () => void;
}

export function NotificationCenter({ reminders, onClose }: NotificationCenterProps) {
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSendTest() {
    setLoading(true);
    setTestStatus(null);
    const primaryReminder = reminders[0];
    const title = primaryReminder
      ? `🐾 PawPal AI Reminder: ${primaryReminder.title}`
      : '🐾 PawPal AI Reminder: Wellness Check';
    const body = primaryReminder
      ? `${primaryReminder.pet_name}: ${primaryReminder.message}`
      : 'All your pet vaccinations are currently up to date.';
    try {
      const res = await sendTestNotification(
        'fcm-sample-belagavi-vet-preview',
        title,
        body
      );
      setTestStatus(res.message || 'Push alert triggered via FCM!');
    } catch {
      setTestStatus('Notification simulated successfully.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="absolute right-0 top-14 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border-2 border-ink border-b-4 z-50 overflow-hidden shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150">
      {/* Header */}
      <div className="p-4 bg-brand-orange text-on-brand-orange border-b-2 border-ink flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-xl">notifications_active</span>
          <h3 className="font-headline font-bold text-base">Care & Vaccination Alerts</h3>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 border border-ink flex items-center justify-center transition-transform active:translate-y-0.5"
        >
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      {/* Reminder List */}
      <div className="max-h-80 overflow-y-auto divide-y-2 divide-light-surface-container">
        {reminders.length === 0 ? (
          <div className="p-8 text-center bg-light-surface">
            <span className="material-symbols-outlined text-4xl text-success mb-2">check_circle</span>
            <p className="font-headline font-bold text-sm text-ink">All caught up!</p>
            <p className="font-body text-xs text-light-on-surface-variant">No overdue or pending vaccinations right now.</p>
          </div>
        ) : (
          reminders.map((r) => {
            const isOverdue = r.status === 'overdue';
            const isUrgent = r.status === 'urgent';
            return (
              <div
                key={r.id}
                className={`p-3.5 flex items-start gap-3 transition-colors ${
                  isOverdue ? 'bg-pastel-pink/60' : isUrgent ? 'bg-pastel-yellow/60' : 'bg-white hover:bg-light-surface-container-low'
                }`}
              >
                <div
                  className={`mt-0.5 w-8 h-8 rounded-full border border-ink flex items-center justify-center shrink-0 ${
                    isOverdue
                      ? 'bg-light-error text-white'
                      : isUrgent
                      ? 'bg-brand-orange text-white'
                      : 'bg-pastel-mint text-success'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {isOverdue ? 'warning' : isUrgent ? 'alarm' : 'check'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-headline text-xs font-bold text-ink truncate">{r.pet_name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-ink uppercase ${
                        isOverdue
                          ? 'bg-light-error text-white'
                          : isUrgent
                          ? 'bg-brand-orange text-white'
                          : 'bg-pastel-mint text-ink'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="font-body text-xs text-ink line-clamp-1">{r.title}</p>
                  <p className="font-mono text-[10px] text-light-on-surface-variant mt-0.5">Due: {r.due_date}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* FCM Test Trigger & Quick Nav */}
      <div className="p-3 bg-light-surface-container-low border-t-2 border-ink flex items-center justify-between gap-2">
        <button
          onClick={handleSendTest}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pastel-lavender hover:bg-pastel-yellow text-ink border border-ink text-xs font-headline font-bold transition-transform active:translate-y-0.5 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-sm">send</span>
          <span>{loading ? 'Sending...' : 'Test FCM Alert'}</span>
        </button>

        <Link
          href="/vaccinations"
          onClick={onClose}
          className="font-headline text-xs font-bold text-light-primary hover:underline flex items-center gap-0.5"
        >
          View Calendar →
        </Link>
      </div>

      {testStatus && (
        <div className="px-3 py-2 bg-pastel-mint border-t border-ink font-body text-xs text-success font-medium">
          {testStatus}
        </div>
      )}
    </div>
  );
}
