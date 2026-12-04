'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
});

const PUBLIC_PATHS = ['/', '/auth/login', '/auth/signup'];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith('/auth/')) return true;
  return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
      } catch (err) {
        console.error('[Auth] Failed to restore session:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    const publicRoute = isPublicPath(pathname);

    if (!user && !publicRoute) {
      router.replace(`/auth/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, pathname, router]);

  async function signOut() {
    try {
      await supabase.auth.signOut();
    } finally {
      setUser(null);
      setSession(null);
      router.push('/');
    }
  }

  const publicRoute = isPublicPath(pathname);
  const shouldGate = !publicRoute && (loading || !user);

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {shouldGate ? (
        <div className="min-h-[70vh] flex flex-col items-center justify-center px-4">
          <div className="p-6 rounded-2xl bg-white border-2 border-ink border-b-4 flex flex-col items-center gap-3 shadow-sm">
            <span className="material-symbols-outlined text-4xl text-brand-orange animate-spin">
              progress_activity
            </span>
            <p className="font-headline font-bold text-sm text-ink">
              {loading ? 'Verifying secure session...' : 'Redirecting to login...'}
            </p>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
