from fastapi import APIRouter, HTTPException
from typing import Optional
from app.models.schemas import ChatRequest, ChatResponse
from app.services.grok_service import grok_service
from app.routers.pets import pets_db
from app.routers.medical import medical_records_db
from app.routers.vaccinations import vaccinations_db

router = APIRouter(prefix="/api/chat", tags=["AI Pet Care Assistant"])

@router.post("", response_model=ChatResponse)
async def chat_with_pet_assistant(req: ChatRequest):
    """
    Profile-aware AI Pet Care Assistant powered by Grok AI (xAI).
    Injects species, breed, age, weight, allergies, and medical history into the context.
    """
    selected_pet = None
    pet_medical = []
    pet_vaccinations = []

    if req.pet_id:
        # Find pet profile
        for p in pets_db:
            if p["id"] == req.pet_id:
                selected_pet = p
                break

        if selected_pet:
            pet_medical = [r for r in medical_records_db if r.get("pet_id") == req.pet_id]
            pet_vaccinations = [v for v in vaccinations_db if v.get("pet_id") == req.pet_id]

    try:
        # Format chat history for service
        history_formatted = [
            {"role": msg.role, "content": msg.content} for msg in req.chat_history
        ]

        result = await grok_service.get_pet_advice(
            message=req.message,
            pet=selected_pet,
            chat_history=history_formatted,
            medical_records=pet_medical,
            vaccinations=pet_vaccinations
        )

        return ChatResponse(
            reply=result["reply"],
            pet_context_used=result["pet_context_used"],
            disclaimer=result["disclaimer"],
            suggested_followups=result.get("suggested_followups", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Pet Care error: {str(e)}")
