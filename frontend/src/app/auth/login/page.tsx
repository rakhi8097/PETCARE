'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const redirectTo = searchParams.get('redirect') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace(redirectTo);
    }
  }, [user, router, redirectTo]);

  function validateForm(): string | null {
    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    return null;
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsVerification(false);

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
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;

      if (data.session) {
        router.push(redirectTo);
      } else {
        setError('Unable to establish a session. Please try again.');
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to authenticate.';
      if (msg.toLowerCase().includes('email not confirmed')) {
        setNeedsVerification(true);
        setError('Your email address has not been verified yet. Please check your inbox or resend the link below.');
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setError('Incorrect email or password. Please verify your credentials and try again.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      if (resendErr) throw resendErr;
      setNotice(`Verification link re-sent to ${email.trim()}. Check your inbox.`);
    } catch (err: any) {
      setError(err?.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full bg-white rounded-3xl border-2 border-ink border-b-4 shadow-sm p-6 md:p-8 flex flex-col gap-6">
        {/* Header */}
        <div className="text-center flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-orange text-on-brand-orange border-2 border-ink flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">lock_open</span>
          </div>
          <h1 className="font-headline font-black text-2xl text-ink tracking-tight">
            Login to PawPal AI
          </h1>
          <p className="font-body text-xs text-light-on-surface-variant">
            Sign in to access your multi-pet dashboard, medical records &amp; AI tools
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-pastel-pink border-2 border-ink text-ink rounded-xl text-xs font-body flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-base text-rose-700 shrink-0">error</span>
              <span>{error}</span>
            </div>
            {needsVerification && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="self-start px-3 py-1.5 rounded-full bg-white border border-ink font-headline text-[11px] font-bold hover:bg-pastel-yellow transition-colors"
              >
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </button>
            )}
          </div>
        )}

        {notice && (
          <div className="p-3.5 bg-pastel-mint border-2 border-ink text-ink rounded-xl text-xs font-body flex items-start gap-2">
            <span className="material-symbols-outlined text-base text-emerald-700 shrink-0">check_circle</span>
            <span>{notice}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="flex flex-col gap-4 text-xs" noValidate>
          <div>
            <label htmlFor="login-email" className="block font-headline font-bold text-ink mb-1">
              Email Address
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-base text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
                mail
              </span>
              <input
                id="login-email"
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
            <label htmlFor="login-password" className="block font-headline font-bold text-ink mb-1">
              Password
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-base text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
                lock
              </span>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange/95 text-on-brand-orange border-2 border-ink border-b-4 font-headline font-bold text-sm rounded-full shadow-sm transition-transform active:translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span>{loading ? 'Signing In...' : 'Login'}</span>
            <span className="material-symbols-outlined text-lg">arrow_forward</span>
          </button>
        </form>

        <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2 text-center text-xs font-body text-light-on-surface-variant">
          <p>
            Don&apos;t have an account yet?{' '}
            <Link href="/auth/signup" className="text-brand-orange font-headline font-bold hover:underline">
              Create Account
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <span className="material-symbols-outlined text-4xl text-brand-orange animate-spin">
            progress_activity
          </span>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
