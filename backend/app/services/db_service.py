"""
Database persistence layer backed by Supabase PostgreSQL (via psycopg2)
with automatic in-memory fallback when SUPABASE_DB_URL is unavailable.
"""

import json
import uuid
from datetime import date, datetime
from typing import Any, Dict, List, Optional

import psycopg2
from psycopg2.extras import RealDictCursor

from app.config import settings
from app.data.seed_data import SEED_MEDICAL_RECORDS, SEED_PETS, SEED_VACCINATIONS

VALID_RECORD_TYPES = {
    "vet_visit",
    "diagnosis",
    "prescription",
    "surgery",
    "lab_test",
    "allergy_note",
    "weight_log",
}

VALID_VACCINE_CATEGORIES = {
    "vaccination",
    "medication",
    "deworming",
    "flea_tick",
}


def _normalize_record_type(value: str) -> str:
    cleaned = (value or "vet_visit").strip().lower()
    if cleaned == "allergy":
        return "allergy_note"
    return cleaned if cleaned in VALID_RECORD_TYPES else "vet_visit"


def _normalize_vaccine_category(value: str) -> str:
    cleaned = (value or "vaccination").strip().lower()
    if cleaned == "heartworm":
        return "medication"
    return cleaned if cleaned in VALID_VACCINE_CATEGORIES else "vaccination"


def _serialize_pet(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(row["id"]),
        "user_id": str(row["user_id"]) if row.get("user_id") else None,
        "name": row["name"],
        "species": row["species"],
        "breed": row["breed"],
        "age_years": int(row.get("age_years") or 0),
        "age_months": int(row.get("age_months") or 0),
        "weight_kg": float(row.get("weight_kg") or 0.0),
        "gender": row.get("gender") or "unknown",
        "is_neutered": bool(row.get("is_neutered", False)),
        "photo_url": row.get("photo_url"),
        "microchip_id": row.get("microchip_id"),
        "allergies": list(row.get("allergies") or []),
        "health_notes": row.get("health_notes"),
        "created_at": row.get("created_at"),
        "updated_at": row.get("updated_at"),
    }


def _serialize_medical(row: Dict[str, Any]) -> Dict[str, Any]:
    prescriptions = row.get("prescriptions") or []
    if isinstance(prescriptions, str):
        try:
            prescriptions = json.loads(prescriptions)
        except Exception:
            prescriptions = []
    return {
        "id": str(row["id"]),
        "pet_id": str(row["pet_id"]),
        "user_id": str(row["user_id"]) if row.get("user_id") else None,
        "record_type": row["record_type"],
        "title": row["title"],
        "visit_date": row["visit_date"],
        "clinic_name": row.get("clinic_name"),
        "veterinarian_name": row.get("veterinarian_name"),
        "diagnosis": row.get("diagnosis"),
        "treatment": row.get("treatment"),
        "prescriptions": prescriptions,
        "weight_at_visit_kg": float(row["weight_at_visit_kg"]) if row.get("weight_at_visit_kg") is not None else None,
        "notes": row.get("notes"),
        "attachment_urls": list(row.get("attachment_urls") or []),
        "created_at": row.get("created_at"),
        "updated_at": row.get("updated_at"),
    }


def _serialize_vaccination(row: Dict[str, Any]) -> Dict[str, Any]:
    due = row["next_due_date"]
    if isinstance(due, str):
        due_date_obj = date.fromisoformat(due)
    else:
        due_date_obj = due

    status = row.get("status") or "upcoming"
    if status != "completed":
        status = "overdue" if due_date_obj < date.today() else "upcoming"

    return {
        "id": str(row["id"]),
        "pet_id": str(row["pet_id"]),
        "user_id": str(row["user_id"]) if row.get("user_id") else None,
        "vaccine_name": row["vaccine_name"],
        "category": row.get("category") or "vaccination",
        "administered_date": row.get("administered_date"),
        "next_due_date": due_date_obj,
        "status": status,
        "batch_number": row.get("batch_number"),
        "veterinarian": row.get("veterinarian"),
        "clinic_name": row.get("clinic_name"),
        "reminder_days_before": int(row.get("reminder_days_before") or 3),
        "reminder_sent": bool(row.get("reminder_sent", False)),
        "notes": row.get("notes"),
        "created_at": row.get("created_at"),
        "updated_at": row.get("updated_at"),
    }


class DatabaseService:
    """Handles PostgreSQL persistence with seamless in-memory fallback."""

    def __init__(self) -> None:
        self._pets_mem: List[Dict[str, Any]] = [p.copy() for p in SEED_PETS]
        self._medical_mem: List[Dict[str, Any]] = [r.copy() for r in SEED_MEDICAL_RECORDS]
        self._vaccines_mem: List[Dict[str, Any]] = [v.copy() for v in SEED_VACCINATIONS]
        self.db_enabled: bool = self._probe_db()

    def _connect(self):
        return psycopg2.connect(settings.SUPABASE_DB_URL, connect_timeout=6)

    def _probe_db(self) -> bool:
        if not settings.SUPABASE_DB_URL or "your_db_password" in settings.SUPABASE_DB_URL:
            return False
        try:
            with self._connect() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
            print("[DBService] Connected to Supabase PostgreSQL successfully.")
            return True
        except Exception as exc:
            print(f"[DBService] PostgreSQL unavailable ({exc}); using in-memory storage.")
            return False

    # ----------------- PETS -----------------
    def list_pets(self, species: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        if species:
                            cur.execute(
                                "SELECT * FROM public.pets WHERE LOWER(species) = LOWER(%s) ORDER BY created_at DESC",
                                (species,),
                            )
                        else:
                            cur.execute("SELECT * FROM public.pets ORDER BY created_at DESC")
                        return [_serialize_pet(dict(r)) for r in cur.fetchall()]
            except Exception as exc:
                print(f"[DBService] list_pets DB error: {exc}")

        if species:
            return [p for p in self._pets_mem if p["species"].lower() == species.lower()]
        return list(self._pets_mem)

    def get_pet(self, pet_id: str) -> Optional[Dict[str, Any]]:
        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute("SELECT * FROM public.pets WHERE id = %s::uuid", (pet_id,))
                        row = cur.fetchone()
                        if row:
                            return _serialize_pet(dict(row))
            except Exception as exc:
                print(f"[DBService] get_pet DB error: {exc}")

        for pet in self._pets_mem:
            if pet["id"] == pet_id:
                return pet
        return None

    def create_pet(self, data: Dict[str, Any]) -> Dict[str, Any]:
        new_id = str(uuid.uuid4())
        now = datetime.now()
        gender = (data.get("gender") or "unknown").lower()
        if gender not in ("male", "female", "unknown"):
            gender = "unknown"

        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            """
                            INSERT INTO public.pets (
                                id, name, species, breed, age_years, age_months,
                                weight_kg, gender, is_neutered, photo_url,
                                microchip_id, allergies, health_notes, created_at, updated_at
                            ) VALUES (
                                %s::uuid, %s, %s, %s, %s, %s,
                                %s, %s, %s, %s,
                                %s, %s, %s, %s, %s
                            ) RETURNING *
                            """,
                            (
                                new_id,
                                data["name"],
                                data["species"],
                                data["breed"],
                                int(data.get("age_years") or 0),
                                int(data.get("age_months") or 0),
                                float(data.get("weight_kg") or 0.0),
                                gender,
                                bool(data.get("is_neutered", False)),
                                data.get("photo_url"),
                                data.get("microchip_id"),
                                list(data.get("allergies") or []),
                                data.get("health_notes"),
                                now,
                                now,
                            ),
                        )
                        row = cur.fetchone()
                    conn.commit()
                    if row:
                        return _serialize_pet(dict(row))
            except Exception as exc:
                print(f"[DBService] create_pet DB error: {exc}")

        new_pet = dict(data)
        new_pet["id"] = new_id
        new_pet["gender"] = gender
        new_pet["created_at"] = now
        new_pet["updated_at"] = now
        self._pets_mem.insert(0, new_pet)
        return new_pet

    def update_pet(self, pet_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        clean_updates = {k: v for k, v in updates.items() if v is not None}
        if "gender" in clean_updates:
            g = str(clean_updates["gender"]).lower()
            clean_updates["gender"] = g if g in ("male", "female", "unknown") else "unknown"

        if self.db_enabled:
            try:
                if not clean_updates:
                    return self.get_pet(pet_id)
                set_clauses = []
                params: List[Any] = []
                allowed = {
                    "name", "species", "breed", "age_years", "age_months",
                    "weight_kg", "gender", "is_neutered", "photo_url",
                    "microchip_id", "allergies", "health_notes",
                }
                for key, val in clean_updates.items():
                    if key in allowed:
                        set_clauses.append(f"{key} = %s")
                        params.append(val)
                set_clauses.append("updated_at = %s")
                params.append(datetime.now())
                params.append(pet_id)

                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            f"UPDATE public.pets SET {', '.join(set_clauses)} WHERE id = %s::uuid RETURNING *",
                            tuple(params),
                        )
                        row = cur.fetchone()
                    conn.commit()
                    if row:
                        return _serialize_pet(dict(row))
            except Exception as exc:
                print(f"[DBService] update_pet DB error: {exc}")

        for idx, pet in enumerate(self._pets_mem):
            if pet["id"] == pet_id:
                pet.update(clean_updates)
                pet["updated_at"] = datetime.now()
                self._pets_mem[idx] = pet
                return pet
        return None

    def delete_pet(self, pet_id: str) -> bool:
        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor() as cur:
                        cur.execute("DELETE FROM public.pets WHERE id = %s::uuid", (pet_id,))
                        deleted = cur.rowcount > 0
                    conn.commit()
                    if deleted:
                        return True
            except Exception as exc:
                print(f"[DBService] delete_pet DB error: {exc}")

        for idx, pet in enumerate(self._pets_mem):
            if pet["id"] == pet_id:
                self._pets_mem.pop(idx)
                return True
        return False

    # ----------------- MEDICAL RECORDS -----------------
    def list_medical_records(
        self, pet_id: Optional[str] = None, record_type: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        if self.db_enabled:
            try:
                clauses = []
                params: List[Any] = []
                if pet_id:
                    clauses.append("pet_id = %s::uuid")
                    params.append(pet_id)
                if record_type:
                    clauses.append("LOWER(record_type) = LOWER(%s)")
                    params.append(_normalize_record_type(record_type))
                where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            f"SELECT * FROM public.medical_records {where_sql} ORDER BY visit_date DESC, created_at DESC",
                            tuple(params),
                        )
                        return [_serialize_medical(dict(r)) for r in cur.fetchall()]
            except Exception as exc:
                print(f"[DBService] list_medical_records DB error: {exc}")

        records = self._medical_mem
        if pet_id:
            records = [r for r in records if r["pet_id"] == pet_id]
        if record_type:
            norm = _normalize_record_type(record_type)
            records = [r for r in records if r["record_type"].lower() == norm]
        return sorted(records, key=lambda r: str(r["visit_date"]), reverse=True)

    def get_medical_record(self, record_id: str) -> Optional[Dict[str, Any]]:
        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute("SELECT * FROM public.medical_records WHERE id = %s::uuid", (record_id,))
                        row = cur.fetchone()
                        if row:
                            return _serialize_medical(dict(row))
            except Exception as exc:
                print(f"[DBService] get_medical_record DB error: {exc}")

        for r in self._medical_mem:
            if r["id"] == record_id:
                return r
        return None

    def create_medical_record(self, data: Dict[str, Any]) -> Dict[str, Any]:
        new_id = str(uuid.uuid4())
        now = datetime.now()
        rec_type = _normalize_record_type(data.get("record_type", "vet_visit"))

        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            """
                            INSERT INTO public.medical_records (
                                id, pet_id, record_type, title, visit_date,
                                clinic_name, veterinarian_name, diagnosis, treatment,
                                prescriptions, weight_at_visit_kg, notes, attachment_urls,
                                created_at, updated_at
                            ) VALUES (
                                %s::uuid, %s::uuid, %s, %s, %s,
                                %s, %s, %s, %s,
                                %s::jsonb, %s, %s, %s,
                                %s, %s
                            ) RETURNING *
                            """,
                            (
                                new_id,
                                data["pet_id"],
                                rec_type,
                                data["title"],
                                data.get("visit_date") or date.today(),
                                data.get("clinic_name"),
                                data.get("veterinarian_name"),
                                data.get("diagnosis"),
                                data.get("treatment"),
                                json.dumps(data.get("prescriptions") or []),
                                data.get("weight_at_visit_kg"),
                                data.get("notes"),
                                list(data.get("attachment_urls") or []),
                                now,
                                now,
                            ),
                        )
                        row = cur.fetchone()
                    conn.commit()
                    if row:
                        return _serialize_medical(dict(row))
            except Exception as exc:
                print(f"[DBService] create_medical_record DB error: {exc}")

        new_rec = dict(data)
        new_rec["id"] = new_id
        new_rec["record_type"] = rec_type
        new_rec["created_at"] = now
        new_rec["updated_at"] = now
        self._medical_mem.insert(0, new_rec)
        return new_rec

    def delete_medical_record(self, record_id: str) -> bool:
        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor() as cur:
                        cur.execute("DELETE FROM public.medical_records WHERE id = %s::uuid", (record_id,))
                        deleted = cur.rowcount > 0
                    conn.commit()
                    if deleted:
                        return True
            except Exception as exc:
                print(f"[DBService] delete_medical_record DB error: {exc}")

        for idx, r in enumerate(self._medical_mem):
            if r["id"] == record_id:
                self._medical_mem.pop(idx)
                return True
        return False

    # ----------------- VACCINATIONS -----------------
    def list_vaccinations(
        self, pet_id: Optional[str] = None, status: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        if self.db_enabled:
            try:
                clauses = []
                params: List[Any] = []
                if pet_id:
                    clauses.append("pet_id = %s::uuid")
                    params.append(pet_id)
                where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            f"SELECT * FROM public.vaccinations {where_sql} ORDER BY next_due_date ASC",
                            tuple(params),
                        )
                        items = [_serialize_vaccination(dict(r)) for r in cur.fetchall()]
                        if status:
                            items = [v for v in items if v["status"].lower() == status.lower()]
                        return items
            except Exception as exc:
                print(f"[DBService] list_vaccinations DB error: {exc}")

        today = date.today()
        results = []
        for v in self._vaccines_mem:
            item = v.copy()
            due = item["next_due_date"]
            if isinstance(due, str):
                due = date.fromisoformat(due)
            if item.get("status") != "completed":
                item["status"] = "overdue" if due < today else "upcoming"
            if pet_id and item["pet_id"] != pet_id:
                continue
            if status and item["status"].lower() != status.lower():
                continue
            results.append(item)
        return sorted(results, key=lambda x: str(x["next_due_date"]))

    def create_vaccination(self, data: Dict[str, Any]) -> Dict[str, Any]:
        new_id = str(uuid.uuid4())
        now = datetime.now()
        category = _normalize_vaccine_category(data.get("category", "vaccination"))
        status = data.get("status") or "upcoming"
        if status not in ("completed", "upcoming", "overdue"):
            status = "upcoming"

        notes = data.get("notes") or ""
        if data.get("disease_targeted"):
            target_prefix = f"Target disease: {data['disease_targeted']}."
            notes = f"{target_prefix} {notes}".strip()

        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            """
                            INSERT INTO public.vaccinations (
                                id, pet_id, vaccine_name, category, administered_date,
                                next_due_date, status, batch_number, veterinarian,
                                clinic_name, reminder_days_before, reminder_sent, notes,
                                created_at, updated_at
                            ) VALUES (
                                %s::uuid, %s::uuid, %s, %s, %s,
                                %s, %s, %s, %s,
                                %s, %s, %s, %s,
                                %s, %s
                            ) RETURNING *
                            """,
                            (
                                new_id,
                                data["pet_id"],
                                data["vaccine_name"],
                                category,
                                data.get("administered_date"),
                                data["next_due_date"],
                                status,
                                data.get("batch_number"),
                                data.get("veterinarian"),
                                data.get("clinic_name"),
                                int(data.get("reminder_days_before") or 3),
                                bool(data.get("reminder_sent", False)),
                                notes or None,
                                now,
                                now,
                            ),
                        )
                        row = cur.fetchone()
                    conn.commit()
                    if row:
                        return _serialize_vaccination(dict(row))
            except Exception as exc:
                print(f"[DBService] create_vaccination DB error: {exc}")

        new_vac = dict(data)
        new_vac["id"] = new_id
        new_vac["category"] = category
        new_vac["status"] = status
        new_vac["notes"] = notes or None
        new_vac["created_at"] = now
        new_vac["updated_at"] = now
        self._vaccines_mem.append(new_vac)
        return new_vac

    def update_vaccination(self, vac_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        clean = {k: v for k, v in updates.items() if v is not None}
        if "category" in clean:
            clean["category"] = _normalize_vaccine_category(clean["category"])

        if self.db_enabled:
            try:
                set_clauses = []
                params: List[Any] = []
                allowed = {
                    "vaccine_name", "category", "administered_date", "next_due_date",
                    "status", "batch_number", "veterinarian", "clinic_name",
                    "reminder_days_before", "reminder_sent", "notes",
                }
                for key, val in clean.items():
                    if key in allowed:
                        set_clauses.append(f"{key} = %s")
                        params.append(val)
                set_clauses.append("updated_at = %s")
                params.append(datetime.now())
                params.append(vac_id)

                with self._connect() as conn:
                    with conn.cursor(cursor_factory=RealDictCursor) as cur:
                        cur.execute(
                            f"UPDATE public.vaccinations SET {', '.join(set_clauses)} WHERE id = %s::uuid RETURNING *",
                            tuple(params),
                        )
                        row = cur.fetchone()
                    conn.commit()
                    if row:
                        return _serialize_vaccination(dict(row))
            except Exception as exc:
                print(f"[DBService] update_vaccination DB error: {exc}")

        for idx, v in enumerate(self._vaccines_mem):
            if v["id"] == vac_id:
                v.update(clean)
                v["updated_at"] = datetime.now()
                self._vaccines_mem[idx] = v
                return v
        return None

    def delete_vaccination(self, vac_id: str) -> bool:
        if self.db_enabled:
            try:
                with self._connect() as conn:
                    with conn.cursor() as cur:
                        cur.execute("DELETE FROM public.vaccinations WHERE id = %s::uuid", (vac_id,))
                        deleted = cur.rowcount > 0
                    conn.commit()
                    if deleted:
                        return True
            except Exception as exc:
                print(f"[DBService] delete_vaccination DB error: {exc}")

        for idx, v in enumerate(self._vaccines_mem):
            if v["id"] == vac_id:
                self._vaccines_mem.pop(idx)
                return True
        return False

    # ----------------- CHAT MESSAGES LOGGING -----------------
    def log_chat_message(
        self,
        pet_id: Optional[str],
        role: str,
        content: str,
        pet_context: Optional[Dict[str, Any]] = None,
    ) -> None:
        if not self.db_enabled:
            return
        try:
            # Avoid storing giant base64 photo strings inside pet_context JSONB log
            safe_ctx = None
            if pet_context:
                safe_ctx = {k: v for k, v in pet_context.items() if k != "photo_url"}
            with self._connect() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO public.chat_messages (id, pet_id, role, content, pet_context, disclaimer_shown)
                        VALUES (%s::uuid, %s, %s, %s, %s::jsonb, TRUE)
                        """,
                        (
                            str(uuid.uuid4()),
                            pet_id if pet_id else None,
                            role if role in ("user", "assistant", "system") else "assistant",
                            content,
                            json.dumps(safe_ctx, default=str) if safe_ctx else None,
                        ),
                    )
                conn.commit()
        except Exception as exc:
            print(f"[DBService] log_chat_message notice: {exc}")


db_service = DatabaseService()
