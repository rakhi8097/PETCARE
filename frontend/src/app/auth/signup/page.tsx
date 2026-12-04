'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';

export default function SignupPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace('/dashboard');
    }
  }, [user, router]);

  function validateForm(): string | null {
    if (fullName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (password !== confirmPassword) {
      return 'Passwords do not match. Please re-enter carefully.';
    }
    return null;
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setVerificationSentTo(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!isSupabaseConfigured) {
      setError('Authentication service is not configured. Check NEXT_PUBLIC_SUPABASE_URL and ANON_KEY.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo:
            typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : undefined,
        },
      });
      if (authError) throw authError;

      // Supabase returns empty identities if email is already registered with confirmation enabled
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError('An account with this email already exists. Please login instead.');
        return;
      }

      if (data.session) {
        router.push('/dashboard');
      } else {
        setVerificationSentTo(email.trim());
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full bg-white rounded-3xl border-2 border-ink border-b-4 shadow-sm p-6 md:p-8 flex flex-col gap-6">
        <div className="text-center flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-orange text-on-brand-orange border-2 border-ink flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">person_add</span>
          </div>
          <h1 className="font-headline font-black text-2xl text-ink tracking-tight">
            Create Your Account
          </h1>
          <p className="font-body text-xs text-light-on-surface-variant">
            Start managing pet medical records, AI breed scans &amp; vaccination alerts
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-pastel-pink border-2 border-ink text-ink rounded-xl text-xs font-body flex items-start gap-2">
            <span className="material-symbols-outlined text-base text-rose-700 shrink-0">error</span>
            <span>{error}</span>
          </div>
        )}

        {verificationSentTo ? (
          <div className="p-5 bg-pastel-mint border-2 border-ink rounded-2xl flex flex-col gap-3 text-center">
            <span className="material-symbols-outlined text-4xl text-emerald-700 mx-auto">
              mark_email_read
            </span>
            <h2 className="font-headline font-black text-lg text-ink">Verify Your Email</h2>
            <p className="font-body text-xs text-ink leading-relaxed">
              Your account has been created! We sent a verification link to{' '}
              <strong>{verificationSentTo}</strong>. Confirm your email address and then log in to
              open your dashboard.
            </p>
            <Link
              href="/auth/login"
              className="mt-1 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 font-headline text-xs font-bold"
            >
              <span>Proceed to Login</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSignup} className="flex flex-col gap-4 text-xs" noValidate>
            <div>
              <label htmlFor="signup-name" className="block font-headline font-bold text-ink mb-1">
                Full Name
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-base text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
                  person
                </span>
                <input
                  id="signup-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full pl-10 pr-3 py-2.5 bg-light-surface-container-low border-2 border-ink rounded-xl text-sm font-body text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-email" className="block font-headline font-bold text-ink mb-1">
                Email Address
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-base text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
                  mail
                </span>
                <input
                  id="signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="petowner@example.com"
                  className="w-full pl-10 pr-3 py-2.5 bg-light-surface-container-low border-2 border-ink rounded-xl text-sm font-body text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-password" className="block font-headline font-bold text-ink mb-1">
                Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-base text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
                  lock
                </span>
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 bg-light-surface-container-low border-2 border-ink rounded-xl text-sm font-body text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-ink"
                >
                  <span className="material-symbols-outlined text-base">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="signup-confirm" className="block font-headline font-bold text-ink mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-base text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
                  verified_user
                </span>
                <input
                  id="signup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-3 py-2.5 bg-light-surface-container-low border-2 border-ink rounded-xl text-sm font-body text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange/95 text-on-brand-orange border-2 border-ink border-b-4 font-headline font-bold text-sm rounded-full shadow-sm transition-transform active:translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
              <span className="material-symbols-outlined text-lg">arrow_forward</span>
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2 text-center text-xs font-body text-light-on-surface-variant">
          <p>
            Already have an account?{' '}
            <Link href="/auth/login" className="text-brand-orange font-headline font-bold hover:underline">
              Login
            </Link>
          </p>
          <Link href="/" className="text-[11px] font-headline font-bold text-ink hover:underline">
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
