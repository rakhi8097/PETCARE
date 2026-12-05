from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.services.db_service import db_service
from app.services.rag_service import rag_service

router = APIRouter(prefix="/api/chat", tags=["AI Pet Care Assistant"])


@router.post("", response_model=ChatResponse)
async def chat_with_pet_assistant(req: ChatRequest):
    """
    Profile-aware RAG AI Pet Care Assistant powered by Groq LLM.
    Retrieves and analyzes live pet demographics, allergies, weight history,
    medical records, vaccinations, and veterinary clinical knowledge.
    """
    all_pets = db_service.list_pets()
    selected_pet = None
    pet_medical = []
    pet_vaccinations = []

    if req.pet_id:
        selected_pet = db_service.get_pet(req.pet_id)
        if not selected_pet:
            for p in all_pets:
                if p["id"] == req.pet_id:
                    selected_pet = p
                    break
        if selected_pet:
            pet_medical = db_service.list_medical_records(pet_id=req.pet_id)
            pet_vaccinations = db_service.list_vaccinations(pet_id=req.pet_id)

    try:
        history_formatted = [
            {"role": msg.role, "content": msg.content} for msg in req.chat_history
        ]

        result = await rag_service.get_pet_advice(
            message=req.message,
            pet=selected_pet,
            chat_history=history_formatted,
            medical_records=pet_medical,
            vaccinations=pet_vaccinations,
            all_pets=all_pets,
        )

        # Persist conversation turn asynchronously/best-effort in chat_messages
        db_service.log_chat_message(req.pet_id, "user", req.message, selected_pet)
        db_service.log_chat_message(req.pet_id, "assistant", result["reply"], selected_pet)

        return ChatResponse(
            reply=result["reply"],
            pet_context_used=result["pet_context_used"],
            disclaimer=result["disclaimer"],
            suggested_followups=result.get("suggested_followups", []),
            retrieved_sources=result.get("retrieved_sources", []),
            rag_engine=result.get("rag_engine"),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Pet Care RAG error: {str(e)}")
