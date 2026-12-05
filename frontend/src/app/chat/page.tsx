'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Pet, ChatMessage, RetrievedSource, MedicalRecord, Vaccination } from '@/lib/types';
import { getPets, getMedicalRecords, getVaccinations, sendChatMessage } from '@/lib/api';

interface RenderedChatMessage extends ChatMessage {
  retrieved_sources?: RetrievedSource[];
  rag_engine?: string;
  suggested_followups?: string[];
}

function renderFormattedLine(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedAdvice({ text }: { text: string }) {
  const lines = (text || '').split('\n');
  return (
    <div className="space-y-1.5 font-body text-xs md:text-sm text-ink leading-relaxed">
      {lines.map((raw, idx) => {
        const trimmed = raw.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-headline font-black text-sm md:text-base text-ink pt-1">
              {renderFormattedLine(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-headline font-black text-base text-ink pt-1">
              {renderFormattedLine(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-brand-orange font-bold mt-0.5">•</span>
              <span className="flex-1">{renderFormattedLine(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="font-mono font-bold text-brand-orange">{match[1]}</span>
                <span className="flex-1">{renderFormattedLine(match[2])}</span>
              </div>
            );
          }
        }
        return <p key={idx}>{renderFormattedLine(trimmed)}</p>;
      })}
    </div>
  );
}

function ChatContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get('petId');

  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(initialPetId || null);
  const [petRecords, setPetRecords] = useState<MedicalRecord[]>([]);
  const [petVaccines, setPetVaccines] = useState<Vaccination[]>([]);
  const [messages, setMessages] = useState<RenderedChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedSourcesIdx, setExpandedSourcesIdx] = useState<number | null>(null);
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
    if (!selectedPet) return;

    let cancelled = false;
    async function loadPetContext() {
      try {
        const [meds, vacs] = await Promise.all([
          getMedicalRecords(selectedPet!.id),
          getVaccinations(selectedPet!.id),
        ]);
        if (!cancelled) {
          setPetRecords(meds);
          setPetVaccines(vacs);
        }
      } catch {
        // non-blocking
      }
    }
    loadPetContext();

    setExpandedSourcesIdx(null);
    setMessages([
      {
        role: 'assistant',
        content: `Hello! I'm **Dr. Paws RAG AI** powered by **Groq**. I've indexed **${selectedPet.name}'s** live profile (**${selectedPet.breed}**, ${selectedPet.age_years > 0 ? `${selectedPet.age_years}y ` : ''}${selectedPet.age_months}m, ${selectedPet.weight_kg} kg${selectedPet.allergies?.length ? `, allergies: ${selectedPet.allergies.join(', ')}` : ', no documented allergies'}), medical visits, and immunization timeline.\n\nAsk me anything about ${selectedPet.name}'s nutrition, medical history, vaccine readiness, or breed care!`,
      },
    ]);

    return () => {
      cancelled = true;
    };
  }, [selectedPet?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function handleSendMessage(textToSend?: string) {
    const text = (textToSend ?? inputText).trim();
    if (!text || loading) return;

    const userMsg: RenderedChatMessage = { role: 'user', content: text };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInputText('');
    setLoading(true);

    try {
      const apiHistory: ChatMessage[] = newHistory.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const response = await sendChatMessage(
        text,
        selectedPet?.id || selectedPetId || undefined,
        apiHistory
      );

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.reply,
          retrieved_sources: response.retrieved_sources,
          rag_engine: response.rag_engine,
          suggested_followups: response.suggested_followups,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered a temporary connection issue. Please ensure the backend server on port 8000 is running.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const overdueCount = petVaccines.filter((v) => v.status === 'overdue').length;

  const promptChips = selectedPet
    ? [
        `Analyze ${selectedPet.name}'s medical history & vaccine status`,
        `Safe daily diet & calorie portion for ${selectedPet.name}`,
        `Grooming & breed care tips for ${selectedPet.breed}`,
        `Check allergy risks and emergency warning signs`,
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
              Groq RAG Pet Care Assistant
            </h1>
            <p className="font-body text-xs text-light-on-surface-variant hidden sm:block">
              Retrieval-Augmented Generation analyzing live pet records, vaccines &amp; vet knowledge
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-pastel-mint text-ink border border-ink font-headline text-xs font-bold">
            RAG Indexed
          </span>
          <span className="px-3 py-1 rounded-full bg-pastel-peach text-ink border border-ink font-headline text-xs font-bold hidden sm:inline">
            Groq AI
          </span>
        </div>
      </header>

      {/* Responsive Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Active Pet RAG Context Card & Prompt Chips */}
        <div className="md:col-span-4 flex flex-col gap-4">
          {selectedPet && (
            <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 flex flex-col gap-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-headline text-xs font-bold text-light-on-surface-variant">
                  RAG Pet Context
                </span>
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
                    {selectedPet.weight_kg} kg · {selectedPet.age_years > 0 ? `${selectedPet.age_years}y ` : ''}
                    {selectedPet.age_months}m
                  </span>
                </div>
              </div>

              {/* Indexed Data Pills */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="px-2.5 py-1.5 rounded-xl bg-pastel-lavender/60 border border-ink text-[11px] font-headline font-bold text-ink flex items-center justify-between">
                  <span>Med Logs</span>
                  <span className="font-mono">{petRecords.length}</span>
                </div>
                <div
                  className={`px-2.5 py-1.5 rounded-xl border border-ink text-[11px] font-headline font-bold flex items-center justify-between ${
                    overdueCount > 0 ? 'bg-pastel-pink text-light-error' : 'bg-pastel-mint text-ink'
                  }`}
                >
                  <span>{overdueCount > 0 ? 'Overdue' : 'Vaccines'}</span>
                  <span className="font-mono">{overdueCount > 0 ? overdueCount : petVaccines.length}</span>
                </div>
              </div>

              {selectedPet.allergies && selectedPet.allergies.length > 0 && (
                <div className="p-2.5 rounded-xl bg-pastel-pink/70 border border-ink text-[11px] font-body text-ink">
                  <strong>Allergy Guardrail:</strong> {selectedPet.allergies.join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Clinical Disclaimer Pill */}
          <div className="rounded-xl bg-pastel-yellow text-ink border-2 border-ink p-3 flex items-start gap-2.5 shadow-xs">
            <span className="material-symbols-outlined text-lg text-brand-orange shrink-0 mt-0.5">info</span>
            <p className="font-body text-xs text-ink/90 leading-tight">
              RAG-grounded wellness guidance based on your pet&apos;s data. Consult a licensed veterinarian for clinical emergencies.
            </p>
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex flex-col gap-2">
            <span className="font-headline text-xs font-bold text-ink">Suggested RAG Prompts</span>
            <div className="flex flex-wrap md:flex-col gap-2">
              {promptChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(chip)}
                  className="inline-flex items-center justify-between text-left px-3.5 py-2 rounded-xl bg-white hover:bg-pastel-yellow text-ink border-2 border-ink border-b-4 font-headline text-xs font-bold transition-transform active:translate-y-0.5 shadow-xs gap-2"
                >
                  <span>{chip}</span>
                  <span className="material-symbols-outlined text-sm hidden md:inline shrink-0">arrow_forward</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Chat Window & Input Bar */}
        <div className="md:col-span-8 flex flex-col gap-3">
          <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-4 md:p-6 min-h-[460px] max-h-[620px] overflow-y-auto flex flex-col gap-4 shadow-sm">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLatestAssistant = !isUser && idx === messages.length - 1;
              return (
                <div key={idx} className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
                  {isUser ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 px-4 py-3 shadow-sm">
                      <p className="font-body text-xs md:text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  ) : (
                    <div className="max-w-[95%] rounded-2xl rounded-bl-sm bg-light-surface text-ink border-2 border-ink border-b-4 p-4 flex flex-col gap-2.5 shadow-sm">
                      <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-lg text-brand-orange">auto_awesome</span>
                          <span className="font-headline text-xs md:text-sm font-bold text-ink">
                            PawPal RAG AI · {selectedPet?.name || 'Pet'}
                          </span>
                        </div>
                        {msg.rag_engine && (
                          <span className="px-2 py-0.5 rounded-full bg-pastel-mint border border-ink font-mono text-[10px] font-bold text-ink">
                            {msg.rag_engine}
                          </span>
                        )}
                      </div>

                      <FormattedAdvice text={msg.content} />

                      {/* Retrieved RAG Sources Drawer */}
                      {msg.retrieved_sources && msg.retrieved_sources.length > 0 && (
                        <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSourcesIdx(expandedSourcesIdx === idx ? null : idx)
                            }
                            className="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-ink text-[11px] font-headline font-bold text-ink hover:bg-pastel-yellow"
                          >
                            <span className="material-symbols-outlined text-sm text-brand-orange">
                              library_books
                            </span>
                            <span>
                              Analyzed {msg.retrieved_sources.length} RAG Sources
                            </span>
                            <span className="material-symbols-outlined text-sm">
                              {expandedSourcesIdx === idx ? 'expand_less' : 'expand_more'}
                            </span>
                          </button>

                          {expandedSourcesIdx === idx && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {msg.retrieved_sources.map((src, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="p-2.5 rounded-xl bg-white border border-ink text-[11px] flex flex-col gap-1"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="px-1.5 py-0.5 rounded bg-pastel-lavender border border-ink font-mono text-[9px] uppercase font-bold">
                                      {src.source_type.replace('_', ' ')}
                                    </span>
                                    <span className="font-mono text-[10px] text-light-on-surface-variant">
                                      score {src.score.toFixed(2)}
                                    </span>
                                  </div>
                                  <p className="font-headline font-bold text-ink leading-tight">
                                    {src.title}
                                  </p>
                                  <p className="font-body text-light-on-surface-variant line-clamp-2">
                                    {src.snippet}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Follow-up Suggestion Chips */}
                      {isLatestAssistant && msg.suggested_followups && msg.suggested_followups.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.suggested_followups.slice(0, 3).map((q, qIdx) => (
                            <button
                              key={qIdx}
                              type="button"
                              onClick={() => handleSendMessage(q)}
                              className="px-2.5 py-1 rounded-full bg-white hover:bg-pastel-yellow border border-ink text-[11px] font-headline font-bold text-ink transition-colors"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="self-start rounded-2xl rounded-bl-sm bg-light-surface border-2 border-ink border-b-4 p-3.5 flex items-center gap-2.5 shadow-sm">
                <span className="material-symbols-outlined text-xl text-brand-orange animate-spin">
                  progress_activity
                </span>
                <span className="font-headline text-xs font-bold text-ink">
                  Retrieving pet records &amp; querying Groq RAG AI...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 p-2 pl-4 rounded-full bg-white border-2 border-ink border-b-4 shadow-md"
          >
            <input
              type="text"
              aria-label={`Ask Groq RAG AI about ${selectedPet?.name || 'pet'}`}
              placeholder={`Ask about ${selectedPet?.name || 'pet'}'s health, diet portions, vaccines, or records...`}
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
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-headline font-bold">Loading Groq RAG Chatbot...</div>}>
      <ChatContent />
    </Suspense>
  );
}
