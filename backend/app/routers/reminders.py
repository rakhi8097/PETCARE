from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import Reminder, FCMNotificationRequest, FCMNotificationResponse
from app.services.fcm_service import fcm_service
from app.routers.vaccinations import vaccinations_db
from app.routers.pets import pets_db

router = APIRouter(prefix="/api/reminders", tags=["Reminders & Notifications"])

@router.get("", response_model=List[Reminder])
def get_automated_reminders():
    """
    Evaluates upcoming, due soon, and overdue vaccination schedules across all pets.
    Returns sorted actionable notifications.
    """
    pets_map = {p["id"]: p for p in pets_db}
    reminders = fcm_service.generate_vaccination_reminders(vaccinations_db, pets_map)
    return reminders

@router.post("/send-test", response_model=FCMNotificationResponse)
async def send_test_notification(req: FCMNotificationRequest):
    """
    Test endpoint to simulate or dispatch Firebase Cloud Messaging push notification.
    """
    try:
        result = await fcm_service.send_push_notification(
            token=req.token,
            title=req.title,
            body=req.body,
            data=req.data
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"FCM Notification error: {str(e)}")
