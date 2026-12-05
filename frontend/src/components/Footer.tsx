import React from 'react';

export function Footer() {
  return (
    <footer className="mt-16 pb-24 border-t-2 border-ink bg-light-surface-container-low text-ink">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-orange border-2 border-ink flex items-center justify-center text-on-brand-orange">
              <span className="material-symbols-outlined text-base">pets</span>
            </div>
            <div>
              <p className="font-headline font-bold text-sm text-ink">PawPal AI · Smart Pet Care System</p>
              <p className="font-body text-xs text-light-on-surface-variant">B.E. AI & Data Science Mini-Project · SGBIT Belagavi</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-pastel-mint border border-ink font-mono text-[11px] font-bold">
              MobileNetV2 23-Class
            </span>
            <span className="px-2.5 py-1 rounded-full bg-pastel-lavender border border-ink font-mono text-[11px] font-bold">
              Groq RAG AI
            </span>
            <span className="px-2.5 py-1 rounded-full bg-pastel-peach border border-ink font-mono text-[11px] font-bold">
              MapTiler / Mapbox GL
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-light-outline-variant flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-body text-light-on-surface-variant">
          <p>Educational and supportive pet-care guidance. Always consult licensed veterinarians for clinical emergencies.</p>
          <span className="font-mono">Supabase PostgreSQL · FastAPI · Next.js</span>
        </div>
      </div>
    </footer>
  );
}
