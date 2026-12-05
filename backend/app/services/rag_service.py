"""
Profile-Aware Veterinary RAG (Retrieval-Augmented Generation) Engine
powered by Groq API (OpenAI-compatible endpoint) + TF-IDF Hybrid Retrieval.

Indexes:
1. Active pet profile, allergies, weight trajectory, medical records, and vaccinations.
2. Household pets & upcoming/overdue care reminders.
3. Breed encyclopedia across 23+ canine, feline, and livestock breeds.
4. Curated veterinary clinical care, nutrition, toxicology, and emergency triage corpus.
5. Local Belagavi / nearby veterinary clinic directory.
"""

import math
import re
from dataclasses import dataclass
from datetime import date
from typing import Any, Dict, List, Optional, Tuple

import httpx
import numpy as np

from app.config import settings
from app.data.seed_data import BREED_ENCYCLOPEDIA, SEED_CLINICS

VET_DISCLAIMER = (
    "Medical Disclaimer: PawPal RAG AI provides educational pet care and wellness guidance "
    "based on your pet's records and veterinary knowledge references. It is not a substitute "
    "for an in-person veterinary diagnosis or prescription."
)


@dataclass
class RAGDocument:
    """Single searchable chunk in the RAG index."""

    doc_id: str
    source_type: str  # pet_profile, medical_record, vaccination, breed_guide, vet_knowledge, clinic
    title: str
    content: str
    always_include: bool = False
    boost: float = 1.0


VET_KNOWLEDGE_CORPUS: List[Dict[str, str]] = [
    {
        "id": "kb-nutrition-rer",
        "title": "Canine & Feline Daily Nutrition and Hydration Formula",
        "content": (
            "Resting Energy Requirement (RER) equals 70 * (body_weight_kg ^ 0.75) kcal/day. "
            "Neutered adult dogs typically require 1.6x RER; intact adult dogs 1.8x RER; growing puppies 2.0-3.0x RER; "
            "weight-loss targets 1.0-1.2x RER. Adult indoor neutered cats typically need 1.2x RER (~45-55 kcal/kg/day) "
            "with moisture-rich wet food to support kidney and urinary tract health. Daily fresh water requirement is "
            "approximately 50-60 ml per kg of body weight. Split adult dog meals into 2 feedings (morning and evening) "
            "to support glycemic stability and lower bloat risk in deep-chested breeds."
        ),
    },
    {
        "id": "kb-toxic-foods",
        "title": "Toxic Foods, Plants & Medications Emergency List",
        "content": (
            "Strictly toxic to dogs and cats: chocolate/cocoa (theobromine), grapes and raisins (acute kidney failure), "
            "xylitol/birch sugar (rapid hypoglycemia and liver necrosis), onions, garlic, chives, leeks (hemolytic anemia), "
            "macadamia nuts, alcohol, raw yeast dough, and caffeinated drinks. For cats specifically: true lilies (Lilium/Hemerocallis) "
            "cause fatal kidney injury even from pollen or vase water; permethrin dog spot-ons cause severe feline tremors. "
            "Never administer human NSAIDs (ibuprofen, naproxen) or acetaminophen/paracetamol to pets."
        ),
    },
    {
        "id": "kb-vaccines-protocol",
        "title": "Core Vaccination, Deworming & Parasite Prevention Protocol",
        "content": (
            "Canine core vaccines: Rabies (mandatory annual or 3-year booster depending on vaccine label) and DHPP "
            "(Distemper, Hepatitis/Adenovirus, Parvovirus, Parainfluenza). Non-core lifestyle vaccines: Bordetella (kennel cough) "
            "every 6-12 months for boarding/grooming, Leptospirosis in monsoon/standing-water areas. Feline core vaccines: "
            "FVRCP (Rhinotracheitis, Calicivirus, Panleukopenia) and Rabies. Deworming every 3 months for adults; monthly "
            "broad-spectrum tick, flea, and heartworm prevention, especially during humid monsoon seasons."
        ),
    },
    {
        "id": "kb-emergency-triage",
        "title": "Acute Symptoms & Veterinary Emergency Triage Red Flags",
        "content": (
            "Seek immediate 24/7 emergency veterinary care if a pet exhibits: pale, white, grey, or blue gums; capillary refill "
            "time over 2 seconds; unproductive retching with abdominal distension (suspected GDV/bloat); repeated vomiting or "
            "bloody diarrhea lasting over 12 hours; seizures or sudden collapse; labored open-mouth breathing at rest; "
            "straining to urinate without output (life-threatening urethral obstruction in male cats); or suspected toxin ingestion. "
            "Check hydration by gently tenting skin at the scruff—delayed snap-back indicates dehydration."
        ),
    },
    {
        "id": "kb-monsoon-climate",
        "title": "Tropical & Monsoon Climate Care (Belagavi Weather Guidance)",
        "content": (
            "In warm and monsoon climates like Belagavi, keep floppy ears dry after walks or baths to prevent bacterial/yeast "
            "otitis externa. Walk dogs early morning (before 8 AM) or evening (after 6 PM) to avoid hot asphalt paw-pad burns "
            "and heatstroke—especially brachycephalic breeds (Bulldog, Boxer, Persian). Rinse muddy paws and dry interdigital "
            "spaces thoroughly to prevent fungal pododermatitis and tick attachment."
        ),
    },
    {
        "id": "kb-allergy-management",
        "title": "Food Allergies, Elimination Diets & Cutaneous Care",
        "content": (
            "Common canine and feline dietary allergens include chicken, beef, dairy, wheat, soy, and fish additives. "
            "Clinical signs include ear infections, paw licking, pruritus (itching), facial rubbing, and soft stools. "
            "Always cross-check treats, flavored chewable tablets, and supplements against documented pet allergies. "
            "Elimination diets use a single novel protein (e.g., salmon, duck, venison) or hydrolyzed protein for 8-12 weeks."
        ),
    },
    {
        "id": "kb-dental-grooming",
        "title": "Dental Prophylaxis, Coat Grooming & Joint Wellness",
        "content": (
            "Brush teeth 2-3 times weekly with enzymatic pet toothpaste (never human fluoride toothpaste) to prevent gingivitis "
            "and periodontal disease. Double-coated dogs (Golden Retriever, German Shepherd, Husky) require slicker/undercoat "
            "brushing 3x weekly and bathing every 4-6 weeks with gentle oatmeal pet shampoo. Senior and large-breed dogs "
            "benefit from glucosamine, chondroitin, and omega-3 EPA/DHA joint support plus controlled low-impact exercise."
        ),
    },
]


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", (text or "").lower())


def _split_sentences_snippet(text: str, max_len: int = 180) -> str:
    cleaned = " ".join((text or "").split())
    if len(cleaned) <= max_len:
        return cleaned
    return cleaned[: max_len - 3].rstrip() + "..."


class PetCareRAGService:
    """Hybrid TF-IDF RAG retrieval + Groq LLM generation for pet healthcare advice."""

    def __init__(self) -> None:
        self._static_docs = self._build_static_knowledge_docs()

    def _resolve_api_config(self) -> Tuple[str, str, List[str]]:
        api_key = (settings.GROK_API_KEY or "").strip()
        base_url = (settings.GROK_BASE_URL or "https://api.groq.com/openai/v1").strip().rstrip("/")
        model = (settings.GROK_MODEL or "openai/gpt-oss-120b").strip()

        # Auto-align Groq base URL and verified models when a gsk_ key is provided
        if api_key.startswith("gsk_"):
            if "x.ai" in base_url:
                base_url = "https://api.groq.com/openai/v1"
            if model.startswith("grok-"):
                model = "openai/gpt-oss-120b"
            candidates = []
            for m in [model, "openai/gpt-oss-120b", "qwen/qwen3.8-27b"]:
                if m and m not in candidates:
                    candidates.append(m)
            return api_key, base_url, candidates

        candidates = [model] if model else ["grok-2-latest"]
        return api_key, base_url, candidates

    def _build_static_knowledge_docs(self) -> List[RAGDocument]:
        docs: List[RAGDocument] = []
        for entry in VET_KNOWLEDGE_CORPUS:
            docs.append(
                RAGDocument(
                    doc_id=entry["id"],
                    source_type="vet_knowledge",
                    title=entry["title"],
                    content=entry["content"],
                )
            )
        for breed_name, info in BREED_ENCYCLOPEDIA.items():
            allergies = ", ".join(info.get("common_allergies", [])) or "None typical"
            content = (
                f"Breed: {breed_name} ({info.get('species', 'Pet')}, origin: {info.get('origin', 'Unknown')}). "
                f"Temperament: {info.get('temperament', '')}. "
                f"Care tips: {info.get('care_tips', '')} "
                f"Diet advice: {info.get('diet_advice', '')} "
                f"Common breed allergies: {allergies}. "
                f"Hypoallergenic: {'Yes' if info.get('hypoallergenic') else 'No'}."
            )
            docs.append(
                RAGDocument(
                    doc_id=f"breed-{breed_name.lower().replace(' ', '-')}",
                    source_type="breed_guide",
                    title=f"{breed_name} Care & Nutrition Guide",
                    content=content,
                )
            )
        for clinic in SEED_CLINICS:
            services = ", ".join(clinic.get("services", []))
            emerg = "24/7 Emergency Ready" if clinic.get("is_emergency_24x7") else "Routine Clinic"
            docs.append(
                RAGDocument(
                    doc_id=f"clinic-{clinic['id']}",
                    source_type="clinic",
                    title=clinic["name"],
                    content=(
                        f"{clinic['name']} located at {clinic['address']}. "
                        f"Status: {emerg}, rating {clinic['rating']}/5. "
                        f"Phone: {clinic['phone']}. Services: {services}."
                    ),
                    boost=0.85,
                )
            )
        return docs

    def _build_live_pet_docs(
        self,
        pet: Optional[Dict[str, Any]],
        medical_records: List[Dict[str, Any]],
        vaccinations: List[Dict[str, Any]],
        all_pets: Optional[List[Dict[str, Any]]] = None,
    ) -> List[RAGDocument]:
        docs: List[RAGDocument] = []
        today = date.today()

        if pet:
            weight = float(pet.get("weight_kg") or 0)
            rer = round(70 * (weight ** 0.75)) if weight > 0 else 0
            allergies = ", ".join(pet.get("allergies") or []) or "None documented"
            profile_text = (
                f"Pet Name: {pet.get('name')}. Species: {pet.get('species')}. Breed: {pet.get('breed')}. "
                f"Age: {pet.get('age_years', 0)} years and {pet.get('age_months', 0)} months. "
                f"Current Weight: {weight} kg (Estimated Resting Energy Requirement ~{rer} kcal/day; "
                f"daily water ~{int(weight * 55)} ml). "
                f"Gender: {pet.get('gender', 'unknown')}, Neutered/Spayed: {'Yes' if pet.get('is_neutered') else 'No'}. "
                f"Known Allergies (STRICT AVOIDANCE): {allergies}. "
                f"Health Notes: {pet.get('health_notes') or 'None recorded'}."
            )
            docs.append(
                RAGDocument(
                    doc_id=f"pet-{pet.get('id')}",
                    source_type="pet_profile",
                    title=f"{pet.get('name')}'s Active Profile & Allergy Guardrails",
                    content=profile_text,
                    always_include=True,
                    boost=2.0,
                )
            )

            # Analyze weight history trajectory across visits
            weight_points: List[Tuple[str, float]] = []
            for rec in sorted(medical_records, key=lambda r: str(r.get("visit_date", ""))):
                w = rec.get("weight_at_visit_kg")
                if w is not None:
                    weight_points.append((str(rec.get("visit_date")), float(w)))
            if weight_points and weight > 0:
                first_date, first_w = weight_points[0]
                delta = round(weight - first_w, 2)
                trend_dir = "gained" if delta > 0 else "lost" if delta < 0 else "maintained"
                docs.append(
                    RAGDocument(
                        doc_id=f"weight-trend-{pet.get('id')}",
                        source_type="pet_profile",
                        title=f"{pet.get('name')}'s Weight Trajectory Analysis",
                        content=(
                            f"Recorded weight at {first_date} was {first_w} kg; current weight is {weight} kg "
                            f"({trend_dir} {abs(delta)} kg over recorded visits)."
                        ),
                        boost=1.4,
                    )
                )

        # Index ALL medical records for active pet
        for rec in medical_records:
            rx_list = rec.get("prescriptions") or []
            rx_text = "; ".join(
                f"{rx.get('medicine')} ({rx.get('dosage')}, {rx.get('frequency')} for {rx.get('days')}d)"
                for rx in rx_list
                if isinstance(rx, dict) and rx.get("medicine")
            )
            med_text = (
                f"Visit Date: {rec.get('visit_date')}. Type: {rec.get('record_type')}. Title: {rec.get('title')}. "
                f"Clinic: {rec.get('clinic_name') or 'N/A'}, Vet: {rec.get('veterinarian_name') or 'N/A'}. "
                f"Diagnosis: {rec.get('diagnosis') or 'Routine check'}. "
                f"Treatment: {rec.get('treatment') or 'N/A'}. "
                f"Prescriptions: {rx_text or 'None'}. "
                f"Doctor Notes: {rec.get('notes') or 'None'}."
            )
            docs.append(
                RAGDocument(
                    doc_id=f"med-{rec.get('id')}",
                    source_type="medical_record",
                    title=f"Medical Record ({rec.get('visit_date')}): {rec.get('title')}",
                    content=med_text,
                    always_include=len(medical_records) <= 3,
                    boost=1.6,
                )
            )

        # Index ALL vaccinations & compute exact overdue/upcoming days
        for vac in vaccinations:
            due = vac.get("next_due_date")
            if isinstance(due, str):
                try:
                    due_dt = date.fromisoformat(due)
                except ValueError:
                    due_dt = today
            elif isinstance(due, date):
                due_dt = due
            else:
                due_dt = today

            days_diff = (due_dt - today).days
            status = vac.get("status", "upcoming")
            if status == "completed":
                timing = f"Completed on {vac.get('administered_date') or 'recorded date'}"
            elif days_diff < 0:
                status = "overdue"
                timing = f"OVERDUE by {abs(days_diff)} days (was due {due_dt.isoformat()})"
            else:
                timing = f"Due in {days_diff} days on {due_dt.isoformat()}"

            vac_text = (
                f"Vaccine/Preventive: {vac.get('vaccine_name')} ({vac.get('category', 'vaccination')}). "
                f"Status: {status.upper()} — {timing}. "
                f"Clinic: {vac.get('clinic_name') or 'N/A'}. Notes: {vac.get('notes') or 'None'}."
            )
            docs.append(
                RAGDocument(
                    doc_id=f"vac-{vac.get('id')}",
                    source_type="vaccination",
                    title=f"Immunization ({status.upper()}): {vac.get('vaccine_name')}",
                    content=vac_text,
                    always_include=(status == "overdue" or days_diff <= 14 or len(vaccinations) <= 4),
                    boost=1.8 if status == "overdue" else 1.4,
                )
            )

        if all_pets and len(all_pets) > 1:
            summary_parts = [
                f"{p.get('name')} ({p.get('species')} - {p.get('breed')}, {p.get('weight_kg')}kg)"
                for p in all_pets
            ]
            docs.append(
                RAGDocument(
                    doc_id="household-pets",
                    source_type="pet_profile",
                    title="Household Multi-Pet Registry",
                    content="Other registered pets in household: " + ", ".join(summary_parts),
                    boost=0.9,
                )
            )

        return docs

    def retrieve(
        self,
        query: str,
        pet: Optional[Dict[str, Any]],
        medical_records: List[Dict[str, Any]],
        vaccinations: List[Dict[str, Any]],
        all_pets: Optional[List[Dict[str, Any]]] = None,
        chat_history: Optional[List[Dict[str, str]]] = None,
        top_k: int = 6,
    ) -> List[Tuple[RAGDocument, float]]:
        """Rank indexed live + knowledge documents using TF-IDF cosine similarity + domain boosts."""
        live_docs = self._build_live_pet_docs(pet, medical_records, vaccinations, all_pets)
        corpus = live_docs + self._static_docs

        # Enrich query with active pet breed/species & recent conversation context
        recent_user = " ".join(
            m.get("content", "") for m in (chat_history or [])[-2:] if m.get("role") == "user"
        )
        pet_terms = f"{pet.get('breed', '')} {pet.get('species', '')}" if pet else ""
        enriched_query = f"{query} {recent_user} {pet_terms}".strip()
        q_tokens = _tokenize(enriched_query)

        doc_tokens_list = [_tokenize(f"{d.title} {d.content}") for d in corpus]
        vocab: Dict[str, int] = {}
        for tokens in doc_tokens_list + [q_tokens]:
            for tok in tokens:
                if tok not in vocab:
                    vocab[tok] = len(vocab)

        n_docs = len(corpus)
        v_size = len(vocab)
        if v_size == 0 or n_docs == 0:
            return [(d, 1.0) for d in live_docs[:top_k]]

        # Compute document frequency and TF-IDF matrix
        df = np.zeros(v_size, dtype=np.float64)
        tf_mat = np.zeros((n_docs, v_size), dtype=np.float64)
        for i, tokens in enumerate(doc_tokens_list):
            if not tokens:
                continue
            counts: Dict[int, int] = {}
            for tok in tokens:
                idx = vocab[tok]
                counts[idx] = counts.get(idx, 0) + 1
            for idx, cnt in counts.items():
                tf_mat[i, idx] = 1.0 + math.log(cnt)
                df[idx] += 1.0

        idf = np.log((n_docs + 1.0) / (df + 1.0)) + 1.0
        tfidf_docs = tf_mat * idf
        doc_norms = np.linalg.norm(tfidf_docs, axis=1, keepdims=True)
        doc_norms[doc_norms == 0] = 1.0
        tfidf_docs = tfidf_docs / doc_norms

        q_vec = np.zeros(v_size, dtype=np.float64)
        q_counts: Dict[int, int] = {}
        for tok in q_tokens:
            idx = vocab[tok]
            q_counts[idx] = q_counts.get(idx, 0) + 1
        for idx, cnt in q_counts.items():
            q_vec[idx] = (1.0 + math.log(cnt)) * idf[idx]
        q_norm = np.linalg.norm(q_vec)
        if q_norm > 0:
            q_vec = q_vec / q_norm

        raw_scores = tfidf_docs @ q_vec

        scored: List[Tuple[RAGDocument, float]] = []
        breed_lower = (pet.get("breed") or "").lower() if pet else ""
        for idx, doc in enumerate(corpus):
            score = float(raw_scores[idx]) * doc.boost
            if breed_lower and doc.source_type == "breed_guide" and breed_lower in doc.title.lower():
                score += 0.45
            if doc.always_include:
                score = max(score, 0.72)
            scored.append((doc, round(score, 4)))

        scored.sort(key=lambda item: item[1], reverse=True)

        selected: List[Tuple[RAGDocument, float]] = []
        seen_ids = set()
        # First guarantee always_include pet context docs
        for doc, score in scored:
            if doc.always_include and doc.doc_id not in seen_ids:
                selected.append((doc, score))
                seen_ids.add(doc.doc_id)
        # Fill remaining up to top_k + always_include baseline
        target_len = max(top_k, len(selected) + 3)
        for doc, score in scored:
            if len(selected) >= target_len:
                break
            if doc.doc_id not in seen_ids and score > 0.05:
                selected.append((doc, score))
                seen_ids.add(doc.doc_id)

        return selected[:8]

    async def get_pet_advice(
        self,
        message: str,
        pet: Optional[Dict[str, Any]] = None,
        chat_history: Optional[List[Dict[str, str]]] = None,
        medical_records: Optional[List[Dict[str, Any]]] = None,
        vaccinations: Optional[List[Dict[str, Any]]] = None,
        all_pets: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """Run RAG retrieval over pet data + vet knowledge, then generate grounded advice via Groq."""
        meds = medical_records or []
        vacs = vaccinations or []
        retrieved = self.retrieve(
            query=message,
            pet=pet,
            medical_records=meds,
            vaccinations=vacs,
            all_pets=all_pets,
            chat_history=chat_history,
            top_k=6,
        )

        context_blocks = [
            f"[SOURCE {i + 1} | {doc.source_type.upper()} | {doc.title}]: {doc.content}"
            for i, (doc, _) in enumerate(retrieved)
        ]
        rag_context_str = "\n".join(context_blocks)

        system_instruction = (
            "You are 'Dr. Paws RAG AI', an evidence-grounded veterinary wellness & pet care analyst.\n"
            "You operate inside a Retrieval-Augmented Generation (RAG) system.\n"
            "Instructions:\n"
            "1. Analyze the retrieved PET DATA (demographics, allergies, weight trajectory, medical history, "
            "prescriptions, and overdue/upcoming vaccinations) alongside the retrieved veterinary guidelines.\n"
            "2. Directly personalize your answer using the pet's real name, breed, age, weight, and medical findings.\n"
            "3. PROACTIVELY surface any safety guardrails found in the retrieved sources: e.g., documented allergies, "
            "overdue vaccines (mentioning exact vaccine name), or recent diagnoses/treatments.\n"
            "4. Provide structured, actionable suggestions (bullet points for nutrition/portions, care routine, or next steps).\n"
            "5. Never fabricate medical history not present in the retrieved sources; never issue formal prescriptions.\n"
            "6. If acute emergency signs are mentioned, instruct immediate clinic visit and cite a nearby clinic from context if available."
        )

        user_prompt = (
            f"=== RETRIEVED RAG CONTEXT ({len(retrieved)} SOURCES) ===\n"
            f"{rag_context_str}\n\n"
            f"=== USER QUESTION ===\n"
            f"{message}\n\n"
            "Analyze the pet's data and answer with personalized, structured recommendations:"
        )

        api_key, base_url, model_candidates = self._resolve_api_config()
        rag_engine = "Local RAG Synthesizer (Offline Fallback)"
        reply_text: Optional[str] = None

        if api_key:
            reply_text, used_model = await self._call_llm(
                api_key=api_key,
                base_url=base_url,
                models=model_candidates,
                system_instruction=system_instruction,
                prompt=user_prompt,
                chat_history=chat_history,
            )
            if reply_text:
                provider = "Groq RAG" if "groq" in base_url else "Grok RAG"
                rag_engine = f"{provider} ({used_model})"

        if not reply_text:
            reply_text = self._synthesize_offline_rag_reply(message, pet, meds, vacs, retrieved)

        sources_payload = [
            {
                "title": doc.title,
                "source_type": doc.source_type,
                "score": score,
                "snippet": _split_sentences_snippet(doc.content, 150),
            }
            for doc, score in retrieved
        ]

        return {
            "reply": reply_text,
            "pet_context_used": pet,
            "disclaimer": VET_DISCLAIMER,
            "suggested_followups": self._generate_followups(pet, meds, vacs),
            "retrieved_sources": sources_payload,
            "rag_engine": rag_engine,
        }

    async def _call_llm(
        self,
        api_key: str,
        base_url: str,
        models: List[str],
        system_instruction: str,
        prompt: str,
        chat_history: Optional[List[Dict[str, str]]] = None,
    ) -> Tuple[Optional[str], str]:
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "PetCare-RAG-Assistant/1.0",
        }
        url = f"{base_url}/chat/completions"

        messages: List[Dict[str, str]] = [{"role": "system", "content": system_instruction}]
        if chat_history:
            for item in chat_history[-4:]:
                messages.append(
                    {
                        "role": "user" if item.get("role") == "user" else "assistant",
                        "content": item.get("content", ""),
                    }
                )
        messages.append({"role": "user", "content": prompt})

        async with httpx.AsyncClient(timeout=20.0) as client:
            for model_name in models:
                payload = {
                    "model": model_name,
                    "messages": messages,
                    "temperature": 0.3,
                    "max_tokens": 1200,
                }
                try:
                    resp = await client.post(url, json=payload, headers=headers)
                    if resp.status_code == 200:
                        data = resp.json()
                        content = (
                            data.get("choices", [{}])[0].get("message", {}).get("content") or ""
                        ).strip()
                        if content:
                            return content, model_name
                        print(f"[RAGService] Model {model_name} returned empty content, trying next fallback.")
                    else:
                        print(f"[RAGService] Model {model_name} HTTP {resp.status_code}: {resp.text[:250]}")
                        if resp.status_code in (401, 403):
                            break
                except Exception as exc:
                    print(f"[RAGService] Error calling {model_name}: {exc}")

        return None, ""

    def _synthesize_offline_rag_reply(
        self,
        message: str,
        pet: Optional[Dict[str, Any]],
        medical_records: List[Dict[str, Any]],
        vaccinations: List[Dict[str, Any]],
        retrieved: List[Tuple[RAGDocument, float]],
    ) -> str:
        """Deterministic RAG synthesis when LLM API is unreachable."""
        pet_name = pet.get("name", "your pet") if pet else "your pet"
        breed = pet.get("breed", "companion") if pet else "companion"
        weight = float(pet.get("weight_kg") or 10.0) if pet else 10.0
        allergies = pet.get("allergies", []) if pet else []
        rer = round(70 * (weight ** 0.75))

        overdue = [v for v in vaccinations if v.get("status") == "overdue"]
        lines = [f"### Pet Data Analysis & Care Suggestions for {pet_name} ({breed})"]
        lines.append(
            f"- **Baseline Metrics**: {weight} kg (estimated RER ~{rer} kcal/day; water target ~{int(weight * 55)} ml/day)."
        )
        if allergies:
            lines.append(
                f"- **Allergy Guardrail**: Avoid **{', '.join(allergies)}** across kibble, treats, and flavored supplements."
            )
        if overdue:
            lines.append(
                f"- **Overdue Immunization Alert**: {', '.join(v['vaccine_name'] for v in overdue)} — schedule a booster promptly."
            )
        if medical_records:
            latest = medical_records[0]
            lines.append(
                f"- **Recent Clinical Context ({latest.get('visit_date')})**: {latest.get('title')} — {latest.get('diagnosis') or 'Routine check'}."
            )

        kb_hits = [doc for doc, _ in retrieved if doc.source_type in ("breed_guide", "vet_knowledge")][:2]
        if kb_hits:
            lines.append("\n### Retrieved Veterinary Guidance")
            for doc in kb_hits:
                lines.append(f"- **{doc.title}**: {_split_sentences_snippet(doc.content, 240)}")

        lines.append(
            f"\nSuggested next step for your question (*\"{message}\"*): review {pet_name}'s vaccine timeline and consult a local vet if any acute symptoms appear."
        )
        return "\n".join(lines)

    def _generate_followups(
        self,
        pet: Optional[Dict[str, Any]],
        medical_records: List[Dict[str, Any]],
        vaccinations: List[Dict[str, Any]],
    ) -> List[str]:
        name = pet.get("name", "my pet") if pet else "my pet"
        breed = pet.get("breed", "this breed") if pet else "this breed"
        suggestions = [
            f"Analyze {name}'s health history, weight, and overdue vaccines",
            f"Create a daily calorie & diet plan safe for {name}'s allergies",
            f"What breed-specific care and grooming does a {breed} need?",
        ]
        if any(v.get("status") == "overdue" for v in vaccinations):
            suggestions.append(f"Which vaccines are overdue for {name} and what should I do next?")
        elif medical_records:
            suggestions.append(f"Summarize {name}'s latest vet visit and follow-up tips")
        else:
            suggestions.append("Which emergency warning signs require an immediate vet visit?")
        return suggestions[:4]


rag_service = PetCareRAGService()
