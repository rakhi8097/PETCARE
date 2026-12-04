import os
import httpx
from typing import Dict, Any, List, Optional
from app.config import settings

VET_DISCLAIMER = (
    "⚠️ Medical Disclaimer: I am Grok AI Pet Care Assistant, not a licensed veterinarian. "
    "The guidance provided is for educational, general wellness, and preventive care only. "
    "If your pet is showing acute distress, vomiting, lethargy, or signs of poisoning, please contact an emergency veterinary hospital immediately."
)

class GrokPetCareService:
    def __init__(self):
        self.api_key = settings.GROK_API_KEY
        self.base_url = settings.GROK_BASE_URL.rstrip('/')
        self.model = settings.GROK_MODEL

    async def get_pet_advice(
        self,
        message: str,
        pet: Optional[Dict[str, Any]] = None,
        chat_history: Optional[List[Dict[str, str]]] = None,
        medical_records: Optional[List[Dict[str, Any]]] = None,
        vaccinations: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """
        Generates profile-aware veterinary wellness advice using Grok AI (xAI).
        Injects species, breed, age, weight, allergies, medications, and vaccination dates.
        """
        pet_context_str = self._build_pet_context_prompt(pet, medical_records, vaccinations)

        system_instruction = (
            "You are 'Dr. Paws AI' powered by Grok, a compassionate, evidence-based veterinary wellness assistant for the "
            "'AI-Powered Smart Pet Care and Management System' (SGBIT Belagavi).\n"
            "Your duties:\n"
            "1. Address the pet owner by name and refer directly to the pet's species, breed, age, weight, and allergies.\n"
            "2. Offer concrete, practical advice on nutrition, daily exercise, coat grooming, dental care, and behavioral enrichment.\n"
            "3. If any known allergy is mentioned or relevant, explicitly warn the owner.\n"
            "4. NEVER attempt a definitive prescription or formal surgical diagnosis.\n"
            "5. Always reinforce the need to consult a licensed veterinarian for acute symptoms or prescription medication.\n"
            "6. Keep your tone encouraging, professional, and structured with bullet points.\n"
        )

        full_prompt = (
            f"--- PET PROFILE CONTEXT ---\n"
            f"{pet_context_str}\n\n"
            f"--- USER QUESTION ---\n"
            f"{message}\n\n"
            f"Please provide personalized advice:"
        )

        # 1. Try Grok API if key is present
        if self.api_key:
            try:
                response = await self._call_grok_api(system_instruction, full_prompt, chat_history)
                if response:
                    return {
                        "reply": response,
                        "pet_context_used": pet,
                        "disclaimer": VET_DISCLAIMER,
                        "suggested_followups": self._generate_followups(pet, message)
                    }
            except Exception as e:
                print(f"[GrokService] Grok API call error: {e}. Falling back to internal engine.")

        # 2. Resilient Rule-Based Domain Assistant Fallback
        reply = self._generate_intelligent_fallback(message, pet, medical_records, vaccinations)
        return {
            "reply": reply,
            "pet_context_used": pet,
            "disclaimer": VET_DISCLAIMER,
            "suggested_followups": self._generate_followups(pet, message)
        }

    def _build_pet_context_prompt(
        self,
        pet: Optional[Dict[str, Any]],
        medical_records: Optional[List[Dict[str, Any]]],
        vaccinations: Optional[List[Dict[str, Any]]]
    ) -> str:
        if not pet:
            return "No specific pet profile selected. Provide general feline and canine veterinary wellness advice."

        allergies_str = ", ".join(pet.get("allergies", [])) if pet.get("allergies") else "None reported"
        lines = [
            f"Name: {pet.get('name', 'Pet')}",
            f"Species: {pet.get('species', 'Unknown')}",
            f"Breed: {pet.get('breed', 'Mixed')}",
            f"Age: {pet.get('age_years', 0)} years, {pet.get('age_months', 0)} months",
            f"Weight: {pet.get('weight_kg', 'Unknown')} kg",
            f"Gender: {pet.get('gender', 'Unknown')} ({'Neutered/Spayed' if pet.get('is_neutered') else 'Intact'})",
            f"Known Allergies: {allergies_str}",
            f"Health Notes: {pet.get('health_notes', 'None recorded')}"
        ]

        if medical_records:
            lines.append("Recent Medical History:")
            for rec in medical_records[:3]:
                lines.append(f" - [{rec.get('visit_date')}] {rec.get('title')}: {rec.get('diagnosis', 'Normal exam')}")

        if vaccinations:
            lines.append("Vaccination Status:")
            for vac in vaccinations[:3]:
                lines.append(f" - {vac.get('vaccine_name')}: Status is {vac.get('status', 'unknown')}, due {vac.get('next_due_date')}")

        return "\n".join(lines)

    async def _call_grok_api(
        self,
        system_instruction: str,
        prompt: str,
        chat_history: Optional[List[Dict[str, str]]] = None
    ) -> Optional[str]:
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PetCare-AI"
        }
        url = f"{self.base_url}/chat/completions"

        messages = [{"role": "system", "content": system_instruction}]

        if chat_history:
            for item in chat_history[-4:]:
                messages.append({
                    "role": "user" if item.get("role") == "user" else "assistant",
                    "content": item.get("content", "")
                })

        messages.append({"role": "user", "content": prompt})

        # Try configured model, fallback to grok-beta only if connection succeeded but model not found
        for model_name in [self.model, "grok-beta"]:
            payload = {
                "model": model_name,
                "messages": messages,
                "temperature": 0.3,
                "max_tokens": 800
            }

            async with httpx.AsyncClient(timeout=4.0) as client:
                try:
                    resp = await client.post(url, json=payload, headers=headers)
                    if resp.status_code == 200:
                        data = resp.json()
                        choices = data.get("choices", [])
                        if choices:
                            return choices[0].get("message", {}).get("content", "")
                    else:
                        print(f"[GrokService] Model {model_name} HTTP {resp.status_code}: {resp.text}")
                        # If unauthorized or bad key, do not retry further models with the same invalid key
                        if resp.status_code in (400, 401, 403):
                            break
                except Exception as e:
                    print(f"[GrokService] Error calling model {model_name}: {e}")
                    break

        return None

    def _generate_intelligent_fallback(
        self,
        message: str,
        pet: Optional[Dict[str, Any]],
        medical_records: Optional[List[Dict[str, Any]]],
        vaccinations: Optional[List[Dict[str, Any]]]
    ) -> str:
        """
        Expert-crafted clinical veterinary wellness response when Grok key is not set or network is unreachable.
        """
        q = message.lower()
        pet_name = pet.get("name", "your pet") if pet else "your pet"
        breed = pet.get("breed", "pet") if pet else "pet"
        species = pet.get("species", "animal") if pet else "animal"
        weight = pet.get("weight_kg", 10.0) if pet else 10.0
        age_y = pet.get("age_years", 1) if pet else 1
        allergies = pet.get("allergies", []) if pet else []

        allergy_warning = ""
        if allergies:
            allergy_warning = f"\n\n⚠️ **Allergy Reminder**: {pet_name} has documented sensitivity to **{', '.join(allergies)}**. Strictly avoid treats or medication containing these ingredients."

        # Nutrition / Diet Query
        if any(w in q for w in ["food", "diet", "feed", "eat", "portion", "nutrition"]):
            daily_kibble_grams = int(weight * 22)
            return (
                f"### 🥣 Tailored Nutrition Plan for {pet_name} ({breed}, {weight} kg)\n\n"
                f"Based on {pet_name}'s current weight ({weight} kg) and developmental stage ({age_y} years old):\n"
                f"- **Daily Caloric Intake**: Recommended ~{daily_kibble_grams}g of high-quality premium {species.lower()} kibble per day.\n"
                f"- **Feeding Frequency**: Split into **2 equal portions** (morning and evening) to maintain steady glucose levels and prevent gastric dilation.\n"
                f"- **Hydration Target**: Ensure fresh water intake of at least **{int(weight * 50)} ml/day** in a clean stainless steel or ceramic bowl.\n"
                f"- **Micronutrients**: Consider Omega-3 fatty acids (EPA/DHA) for joint health and coat sheen.{allergy_warning}\n\n"
                f"💡 *Pro-Tip*: Monitor body condition score (BCS) every 4 weeks. You should easily feel—but not visibly see—the ribs with light finger pressure."
            )

        # Grooming / Coat Query
        if any(w in q for w in ["groom", "brush", "bath", "coat", "shed", "fur", "clean", "hygiene"]):
            return (
                f"### ✂️ Coat & Grooming Regimen for {pet_name} ({breed})\n\n"
                f"For a **{breed}**:\n"
                f"- **Brushing Schedule**: 3 times weekly using a slicker brush and undercoat rake to minimize shedding and mats.\n"
                f"- **Bathing Frequency**: Every 4 to 6 weeks using a hypoallergenic oatmeal-based pet shampoo. Avoid frequent human shampoos which disrupt the epidermal lipid barrier.\n"
                f"- **Ear Hygiene**: Inspect weekly for cerumen accumulation, redness, or odor. Clean with an approved veterinary ceruminolytic solution.\n"
                f"- **Nail Trim**: Inspect bi-weekly; trim when claws click on hard floors, taking care to stay clear of the vascular quick.{allergy_warning}\n\n"
                f"💡 *Grooming Check*: Regular brushing also serves as a tactile exam for cutaneous lesions, ticks, or hotspots."
            )

        # Exercise & Behavior
        if any(w in q for w in ["walk", "exercise", "activity", "play", "energy", "train", "behavior"]):
            minutes = 45 if "retriever" in breed.lower() or "shepherd" in breed.lower() else 30
            return (
                f"### 🎾 Exercise & Activity Protocol for {pet_name}\n\n"
                f"At **{age_y} years of age**, {pet_name} benefits from:\n"
                f"- **Cardiovascular Exercise**: ~{minutes} minutes of daily structured activity (brisk leash walk + fetch sessions).\n"
                f"- **Mental Stimulation**: 15 minutes of puzzle toys, scent trails, or basic obedience reinforcement to reduce anxiety.\n"
                f"- **Joint Care**: For large breeds, avoid repetitive jumping onto hard pavements to protect epiphyseal plates.\n\n"
                f"💡 *Warm Weather Warning*: In Belagavi summers, walk early morning (before 8 AM) or evening (after 6 PM) to prevent thermal paw-pad burns."
            )

        # Symptoms / Medical Caution
        if any(w in q for w in ["vomit", "sick", "pain", "limp", "blood", "diarrhea", "cough", "letharg"]):
            return (
                f"### 🚨 Clinical Symptom Assessment for {pet_name}\n\n"
                f"The symptoms described warrant careful veterinary observation:\n"
                f"1. **Immediate Vital Signs to Monitor**: Gum color (should be pink, not pale or blue), capillary refill time (< 2 sec), respiratory rate, and rectal temperature.\n"
                f"2. **Hydration Assessment**: Gently tent the skin behind the neck. If it stays tented, dehydration is present.\n"
                f"3. **Dietary Withholding**: If vomiting, withhold solid food for 2 hours while ensuring micro-sips of electrolyte water.\n\n"
                f"⚠️ **Action Required**: Please locate your nearest veterinary clinic via the **Vet Clinics Map** tab immediately if symptoms persist beyond 12 hours or include lethargy."
            )

        # General Wellness Default
        return (
            f"### 🐾 Wellness Overview for {pet_name} ({breed})\n\n"
            f"Hello! Here are key preventive health guidelines customized for **{pet_name}** ({age_y}y old, {weight} kg):\n"
            f"- **Preventive Care**: Annual core boosters (Rabies + DHPP/FVRCP) and biannual fecal screening.\n"
            f"- **Dental Hygiene**: Routine enzyme toothpaste brushing 2x/week to prevent periodontal disease.\n"
            f"- **Parasite Control**: Monthly broad-spectrum flea, tick, and heartworm prophylaxis.{allergy_warning}\n\n"
            f"Feel free to ask specific questions about diet portioning, grooming schedules, or vaccination timelines!"
        )

    def _generate_followups(self, pet: Optional[Dict[str, Any]], query: str) -> List[str]:
        name = pet.get("name", "my pet") if pet else "my pet"
        breed = pet.get("breed", "this breed") if pet else "this breed"
        return [
            f"What portion size is ideal for {name}?",
            f"What grooming schedule does a {breed} require?",
            f"Are there signs of food allergies in {name}?",
            f"Find 24x7 emergency vet clinics nearby"
        ]

grok_service = GrokPetCareService()
# Export alias for compatibility
gemini_service = grok_service
