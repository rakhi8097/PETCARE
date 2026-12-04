'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Pet, ChatMessage } from '@/lib/types';
import { getPets, sendChatMessage } from '@/lib/api';

function ChatContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get('petId');

  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(initialPetId || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const petList = await getPets();
        setPets(petList);
        if (initialPetId) {
          setSelectedPetId(initialPetId);
        } else if (petList.length > 0) {
          setSelectedPetId(petList[0].id);
        }
      } catch (e) {
        console.error('Failed to load pets:', e);
      }
    }
    init();
  }, [initialPetId]);

  const selectedPet = pets.find((p) => p.id === selectedPetId) || pets[0];

  useEffect(() => {
    if (selectedPet) {
      setMessages([
        {
          role: 'assistant',
          content: `Hello! I'm Dr. Paws AI powered by **Grok**, your profile-aware assistant. I have loaded **${selectedPet.name}'s** profile: **${selectedPet.breed}** (${selectedPet.age_years > 0 ? `${selectedPet.age_years}y ` : ''}${selectedPet.age_months}m, ${selectedPet.weight_kg}kg${selectedPet.allergies?.length ? `, allergies: ${selectedPet.allergies.join(', ')}` : ', no known allergies'}).\n\nHow can I assist you with ${selectedPet.name}'s daily nutrition, exercise, or routine wellness today?`,
        },
      ]);
    }
  }, [selectedPet?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function handleSendMessage(textToSend?: string) {
    const text = textToSend || inputText;
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInputText('');
    setLoading(true);

    try {
      const response = await sendChatMessage(
        text,
        selectedPetId || undefined,
        newHistory.slice(-6)
      );

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.reply,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered a temporary connection issue. Please ensure the backend is running.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const promptChips = selectedPet
    ? [
        `Diet plan for ${selectedPet.name}`,
        `Grooming routine for ${selectedPet.breed}`,
        `Symptom check & signs of discomfort`,
        `Vaccination schedule reminder`,
      ]
    : ['Diet plan', 'Grooming routine', 'Symptom check'];

  return (
    <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-28 md:pb-12 flex flex-col gap-5">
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
          <div>
            <h1 className="font-headline font-black text-xl md:text-2xl text-ink">
              Grok AI Pet Care Assistant
            </h1>
            <p className="font-body text-xs text-light-on-surface-variant hidden sm:block">
              Context-aware veterinary wellness engine powered by Grok
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-pastel-mint text-ink border border-ink font-headline text-xs font-bold">
            Profile-Aware
          </span>
          <span className="px-3 py-1 rounded-full bg-pastel-peach text-ink border border-ink font-headline text-xs font-bold hidden sm:inline">
            xAI Grok
          </span>
        </div>
      </header>

      {/* Responsive Layout (Mobile: Stacked, Desktop: 2-Column Split) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Active Pet Card, Vitals & Prompt Chips (4 Cols on Desktop) */}
        <div className="md:col-span-4 flex flex-col gap-4">
          {/* Active Pet Selector Card */}
          {selectedPet && (
            <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 flex flex-col gap-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-headline text-xs font-bold text-light-on-surface-variant">Active Pet Profile</span>
                <select
                  value={selectedPetId || ''}
                  onChange={(e) => setSelectedPetId(e.target.value)}
                  className="px-2.5 py-1 rounded-full bg-light-surface-container border border-ink text-xs font-headline font-bold text-ink focus:outline-none cursor-pointer"
                >
                  {pets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                {selectedPet.photo_url ? (
                  <img
                    src={selectedPet.photo_url}
                    alt={selectedPet.name}
                    className="w-14 h-14 rounded-full object-cover border-2 border-ink shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-pastel-yellow border-2 border-ink flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl text-brand-orange">pets</span>
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <h3 className="font-headline font-black text-lg text-ink truncate">{selectedPet.name}</h3>
                  <span className="font-body text-xs text-light-on-surface-variant truncate">
                    {selectedPet.breed} ({selectedPet.species})
                  </span>
                  <span className="font-mono text-[11px] text-light-primary font-semibold mt-0.5">
                    {selectedPet.weight_kg} kg · {selectedPet.age_years > 0 ? `${selectedPet.age_years}y ` : ''}{selectedPet.age_months}m
                  </span>
                </div>
              </div>

              {selectedPet.allergies && selectedPet.allergies.length > 0 && (
                <div className="p-2.5 rounded-xl bg-pastel-pink/70 border border-ink text-[11px] font-body text-ink">
                  <strong>Allergies:</strong> {selectedPet.allergies.join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Clinical Disclaimer Pill */}
          <div className="rounded-xl bg-pastel-yellow text-ink border-2 border-ink p-3 flex items-start gap-2.5 shadow-xs">
            <span className="material-symbols-outlined text-lg text-brand-orange shrink-0 mt-0.5">info</span>
            <p className="font-body text-xs text-ink/90 leading-tight">
              Educational pet care advice only. For acute trauma, poisoning, or surgical diagnoses, consult a licensed veterinarian.
            </p>
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex flex-col gap-2">
            <span className="font-headline text-xs font-bold text-ink">Suggested Topics</span>
            <div className="flex flex-wrap md:flex-col gap-2">
              {promptChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(chip)}
                  className="inline-flex items-center justify-between text-left px-3.5 py-2 rounded-xl bg-white hover:bg-pastel-yellow text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shadow-xs"
                >
                  <span>{chip}</span>
                  <span className="material-symbols-outlined text-sm hidden md:inline">arrow_forward</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Chat Window & Input Bar (8 Cols on Desktop) */}
        <div className="md:col-span-8 flex flex-col gap-3">
          {/* Messages Scroll Area */}
          <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 md:p-6 min-h-[460px] max-h-[600px] overflow-y-auto flex flex-col gap-4 shadow-sm">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {isUser ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 px-4 py-3 shadow-sm">
                      <p className="font-body text-xs md:text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  ) : (
                    <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-light-surface text-ink border-2 border-ink border-b-4 p-4 flex flex-col gap-2 shadow-sm">
                      <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
                        <span className="material-symbols-outlined text-lg text-brand-orange">auto_awesome</span>
                        <span className="font-headline text-xs md:text-sm font-bold text-ink">
                          PawPal AI (Grok) · Tailored for {selectedPet?.name || 'Pet'}
                        </span>
                      </div>
                      <div className="font-body text-xs md:text-sm text-ink whitespace-pre-wrap leading-relaxed space-y-1.5">
                        {msg.content}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="self-start rounded-2xl rounded-bl-sm bg-light-surface border-2 border-ink border-b-4 p-3.5 flex items-center gap-2.5 shadow-sm">
                <span className="material-symbols-outlined text-xl text-brand-orange animate-spin">progress_activity</span>
                <span className="font-headline text-xs font-bold text-ink">Grok AI is crafting personalized advice...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Desktop/Inline Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 p-2 pl-4 rounded-full bg-white border-2 border-ink border-b-4 shadow-md"
          >
            <input
              type="text"
              aria-label={`Ask Grok AI about ${selectedPet?.name || 'pet'}`}
              placeholder={`Ask Grok about ${selectedPet?.name || 'pet'}'s health, daily diet portion, or care...`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full bg-transparent border-none p-0 focus:outline-none focus:ring-0 font-body text-xs md:text-sm text-ink placeholder:text-light-on-surface-variant"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              aria-label="Send message"
              className="px-4 py-2 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink flex items-center gap-1.5 shrink-0 font-headline text-xs font-bold transition-transform active:translate-y-0.5 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-base">send</span>
              <span className="hidden sm:inline">Ask Grok</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-headline font-bold">Loading Grok AI Chatbot...</div>}>
      <ChatContent />
    </Suspense>
  );
}
