from typing import List
from fastapi import APIRouter, HTTPException
from app.models.schemas import Reminder, FCMNotificationRequest, FCMNotificationResponse
from app.services.fcm_service import fcm_service
from app.services.db_service import db_service

router = APIRouter(prefix="/api/reminders", tags=["Reminders & Notifications"])


@router.get("", response_model=List[Reminder])
def get_automated_reminders():
    """
    Evaluates upcoming, due soon, and overdue vaccination schedules across all pets.
    Returns sorted actionable notifications.
    """
    pets_map = {p["id"]: p for p in db_service.list_pets()}
    vaccinations = db_service.list_vaccinations()
    return fcm_service.generate_vaccination_reminders(vaccinations, pets_map)


@router.post("/send-test", response_model=FCMNotificationResponse)
async def send_test_notification(req: FCMNotificationRequest):
    """
    Test endpoint to simulate or dispatch Firebase Cloud Messaging push notification.
    """
    try:
        return await fcm_service.send_push_notification(
            token=req.token,
            title=req.title,
            body=req.body,
            data=req.data,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"FCM Notification error: {str(e)}")
