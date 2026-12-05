import sys
import os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_endpoints():
    print("🐾 Running comprehensive test suite for AI Pet Care API...")

    # 1. Root & Health
    r = client.get("/")
    assert r.status_code == 200, f"Root failed: {r.status_code}"
    print("✅ Root endpoint: OK", r.json().get("service"))

    r = client.get("/health")
    assert r.status_code == 200, f"Health check failed: {r.status_code}"
    print("✅ Health check endpoint: OK")

    # 2. Pets CRUD
    r = client.get("/api/pets")
    assert r.status_code == 200
    pets = r.json()
    assert len(pets) >= 3
    print(f"✅ GET /api/pets: OK ({len(pets)} pets found)")

    new_pet_payload = {
        "name": "Bella",
        "species": "Dog",
        "breed": "Beagle",
        "age_years": 2,
        "age_months": 3,
        "weight_kg": 11.2,
        "gender": "female",
        "is_neutered": True,
        "allergies": ["Wheat", "Soy"],
        "health_notes": "Healthy young hound, highly scent motivated."
    }
    r = client.post("/api/pets", json=new_pet_payload)
    assert r.status_code == 201
    created_pet = r.json()
    assert created_pet["name"] == "Bella"
    print(f"✅ POST /api/pets: OK (Created pet ID: {created_pet['id']})")

    # 3. Medical Records
    r = client.get(f"/api/medical-records?pet_id={pets[0]['id']}")
    assert r.status_code == 200
    print(f"✅ GET /api/medical-records for pet: OK ({len(r.json())} records)")

    med_payload = {
        "pet_id": created_pet["id"],
        "record_type": "vet_visit",
        "title": "Initial General Wellness Checkup",
        "visit_date": "2026-11-20",
        "clinic_name": "Companion Animal Health Center",
        "veterinarian_name": "Dr. Sarah Jenkins",
        "diagnosis": "Healthy canine, clear vitals.",
        "treatment": "Administered heartworm preventative chew.",
        "prescriptions": [{"medicine": "Heartgard Plus", "dosage": "1 chew", "frequency": "Monthly", "days": 30}],
        "weight_at_visit_kg": 11.2
    }
    r = client.post("/api/medical-records", json=med_payload)
    assert r.status_code == 201
    print("✅ POST /api/medical-records: OK")

    # 4. Vaccinations
    r = client.get("/api/vaccinations")
    assert r.status_code == 200
    vaccines = r.json()
    assert len(vaccines) >= 5
    print(f"✅ GET /api/vaccinations: OK ({len(vaccines)} vaccinations)")

    # 5. Computer Vision Scanner (Real animal image inference)
    sample_img_path = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "frontend", "public", "images", "german-shepherd.jpg")
    )
    if os.path.exists(sample_img_path):
        with open(sample_img_path, "rb") as f:
            files = {"file": ("german_shepherd.jpg", f, "image/jpeg")}
            r = client.post("/api/vision/detect", files=files)
    else:
        import io
        from PIL import Image
        img = Image.new("RGB", (320, 240), color=(220, 180, 100))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        buf.seek(0)
        files = {"file": ("golden_retriever_sample.jpg", buf, "image/jpeg")}
        r = client.post("/api/vision/detect", files=files)
    assert r.status_code == 200
    vision_res = r.json()
    assert vision_res["detected"] is True
    assert vision_res["animal_count"] >= 1
    assert len(vision_res["bounding_boxes"]) >= 1
    assert len(vision_res["top_breeds"]) >= 1
    print(f"✅ POST /api/vision/detect: OK (Detected: {vision_res['primary_breed']}, Conf: {vision_res['primary_confidence']*100:.1f}%)")

    # 6. Profile-Aware AI Pet Care Chatbot
    chat_payload = {
        "pet_id": pets[0]["id"],
        "message": "What is the recommended daily food portion and exercise for my pet?",
        "chat_history": []
    }
    r = client.post("/api/chat", json=chat_payload)
    assert r.status_code == 200
    chat_res = r.json()
    assert "reply" in chat_res and len(chat_res["reply"]) > 50
    assert "disclaimer" in chat_res
    assert "pet_context_used" in chat_res and chat_res["pet_context_used"]["name"] == pets[0]["name"]
    assert len(chat_res.get("retrieved_sources", [])) >= 1, "RAG retrieved_sources missing"
    assert chat_res.get("rag_engine"), "RAG engine metadata missing"
    print(f"✅ POST /api/chat (RAG): OK ({chat_res['rag_engine']}, {len(chat_res['retrieved_sources'])} sources retrieved)")

    # 7. Nearest Vet Clinics Finder (Real OSM + Verified Belagavi)
    r = client.get("/api/clinics?lat=15.8497&lng=74.5165&radius_km=15")
    assert r.status_code == 200
    belagavi_clinics = r.json()
    assert len(belagavi_clinics) >= 3
    assert all("SGBIT Companion" not in c["name"] for c in belagavi_clinics), "Fake SGBIT clinic must be removed"
    print(f"✅ GET /api/clinics (Belagavi): OK ({len(belagavi_clinics)} real clinics found, closest is {belagavi_clinics[0]['distance_km']} km away)")

    r_sf = client.get("/api/clinics?lat=37.7749&lng=-122.4194&radius_km=15")
    assert r_sf.status_code == 200
    sf_clinics = r_sf.json()
    assert all("Belgaum" not in c["name"] and "Belagavi" not in c["address"] for c in sf_clinics), "Must not place Belagavi clinics in SF"
    print(f"✅ GET /api/clinics (Live OSM SF): OK ({len(sf_clinics)} real clinics found)")

    # 8. Reminders & FCM
    r = client.get("/api/reminders")
    assert r.status_code == 200
    reminders = r.json()
    assert len(reminders) >= 1
    print(f"✅ GET /api/reminders: OK ({len(reminders)} scheduled/overdue reminders evaluated)")

    r = client.post("/api/reminders/send-test", json={
        "token": "device_token_preview_99812",
        "title": "Vaccination Booster Due",
        "body": "Your pet is scheduled for rabies booster tomorrow."
    })
    assert r.status_code == 200
    assert r.json()["success"] is True
    print("✅ POST /api/reminders/send-test: OK (FCM test notification passed)")

    # 9. Clean up synthetic test pet from database
    r = client.delete(f"/api/pets/{created_pet['id']}")
    assert r.status_code == 204
    print("✅ DELETE /api/pets: OK (Cleaned up synthetic test record)")

    print("\n🎉 ALL 9 BACKEND, RAG, AND AI/ML MODULE TESTS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    test_endpoints()
