import os
import httpx
from datetime import date, datetime
from typing import List, Dict, Any, Optional

from app.config import settings
from app.models.schemas import Reminder, FCMNotificationResponse

class FCMNotificationService:
    def __init__(self):
        self.server_key = settings.FCM_SERVER_KEY
        self.fcm_url = "https://fcm.googleapis.com/fcm/send"

    def generate_vaccination_reminders(
        self,
        vaccinations: List[Dict[str, Any]],
        pets_map: Dict[str, Dict[str, Any]]
    ) -> List[Reminder]:
        """
        Scans all vaccinations and generates actionable reminders:
        - Overdue (days_left < 0)
        - Due Soon (0 <= days_left <= 7)
        - Upcoming (7 < days_left <= 30)
        """
        today = date.today()
        reminders: List[Reminder] = []

        for vac in vaccinations:
            try:
                # Handle string or date object
                due_raw = vac.get("next_due_date")
                if isinstance(due_raw, str):
                    due_date = date.fromisoformat(due_raw)
                else:
                    due_date = due_raw

                pet = pets_map.get(vac.get("pet_id"), {})
                pet_name = pet.get("name", "Your Pet")
                days_left = (due_date - today).days

                status = "upcoming"
                if days_left < 0:
                    status = "overdue"
                    title = f"🚨 Overdue: {vac.get('vaccine_name')}"
                    message = f"{pet_name}'s {vac.get('vaccine_name')} was due on {due_date.strftime('%b %d, %Y')} ({abs(days_left)} days overdue). Please schedule an appointment."
                elif days_left <= 7:
                    status = "urgent"
                    title = f"⏰ Due Soon: {vac.get('vaccine_name')}"
                    message = f"{pet_name}'s {vac.get('vaccine_name')} is due in {days_left} day{'s' if days_left != 1 else ''} ({due_date.strftime('%b %d, %Y')})."
                else:
                    status = "scheduled"
                    title = f"📅 Scheduled: {vac.get('vaccine_name')}"
                    message = f"{pet_name}'s {vac.get('vaccine_name')} is scheduled for {due_date.strftime('%b %d, %Y')}."

                reminders.append(
                    Reminder(
                        id=f"rem-{vac.get('id')}",
                        pet_id=vac.get("pet_id"),
                        pet_name=pet_name,
                        vaccine_id=vac.get("id"),
                        title=title,
                        message=message,
                        due_date=due_date,
                        category=vac.get("category", "vaccination"),
                        status=status,
                        days_left=days_left
                    )
                )
            except Exception as e:
                print(f"[FCMService] Error parsing reminder for {vac.get('id')}: {e}")

        # Sort: Overdue first, then soonest upcoming
        reminders.sort(key=lambda r: r.days_left)
        return reminders

    async def send_push_notification(
        self,
        token: str,
        title: str,
        body: str,
        data: Optional[Dict[str, str]] = None
    ) -> FCMNotificationResponse:
        """
        Sends an FCM push notification. If no FCM_SERVER_KEY is configured,
        it logs and returns a successful simulated delivery payload.
        """
        if not self.server_key:
            # Simulated push notification delivery
            return FCMNotificationResponse(
                success=True,
                message=f"[Simulated FCM] Push notification '{title}' successfully simulated to device token {token[:10]}...",
                sent_to=token
            )

        headers = {
            "Authorization": f"key={self.server_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "to": token,
            "notification": {
                "title": title,
                "body": body,
                "sound": "default",
                "badge": 1
            },
            "data": data or {}
        }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(self.fcm_url, json=payload, headers=headers)
                if resp.status_code == 200:
                    return FCMNotificationResponse(
                        success=True,
                        message="FCM notification delivered successfully.",
                        sent_to=token
                    )
                else:
                    return FCMNotificationResponse(
                        success=False,
                        message=f"FCM API returned status {resp.status_code}: {resp.text}",
                        sent_to=token
                    )
        except Exception as e:
            return FCMNotificationResponse(
                success=False,
                message=f"FCM dispatch error: {str(e)}",
                sent_to=token
            )

fcm_service = FCMNotificationService()
