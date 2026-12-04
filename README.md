# 🐾 AI-Powered Smart Pet Care and Management System
### B.E. Artificial Intelligence & Data Science (SGBIT, Belagavi) — 5th Semester Mini-Project

A unified, full-stack intelligent pet healthcare and management platform built with **Next.js 14 (App Router)**, **FastAPI**, **Supabase Auth + PostgreSQL**, **Computer Vision (23-Class MobileNetV2 + Multimodal Vision Identification)**, **Profile-Aware AI Pet Care Assistant**, and **Mapbox GL JS**.

---

## 🌟 Key Features & Core Modules

1. **Landing Page & Secure Authentication (Supabase Auth):**
   - Dedicated landing page (`/`) with **Create Account** (`/auth/signup`) and **Login** (`/auth/login`) flows.
   - Form validation, password visibility toggle, email verification support, protected dashboard/feature routes, and secure session logout.

2. **Multi-Pet Management & Medical History:**
   - Add, switch, edit, and delete companion profiles (Dogs, Cats, Cattle, Buffalo, Goat, and more).
   - Chronological logging of vet visits, diagnoses, prescriptions, weight logs, and allergies.

3. **AI Animal & Breed Identification Scanner (`/vision`):**
   - Supports **Image Upload** (drag-and-drop or file browser), **Live Camera Capture**, and **Video Frame Sampling**.
   - Powered by a **23-Class MobileNetV2** classifier and server-side vision pipeline with automatic **1-Tap Profile Sync**.

4. **Profile-Aware AI Pet-Care Assistant (`/chat`):**
   - Injects the active pet's species, breed, age, weight, allergies, medical history, and vaccinations into personalized nutrition, grooming, and wellness guidance with a mandatory non-diagnostic veterinary disclaimer.

5. **Nearby Veterinary Clinic Finder (`/clinics`):**
   - Browser GPS geolocation with Belagavi anchor fallback, interactive **Mapbox GL JS** map, distance calculation, 24/7 emergency filtering, and Google Maps directions.

6. **Vaccination Calendar & Automated Reminders (`/vaccinations`):**
   - Tracks core boosters and preventive treatments with overdue/upcoming countdown alerts and notification center.

---

## 🏗️ Project Structure

```text
├── backend/                  # FastAPI REST API & AI Services (Deploy to Render)
│   ├── app/
│   │   ├── data/             # Breed encyclopedia & seed records
│   │   ├── models/           # Pydantic request/response schemas
│   │   ├── routers/          # Pets, Medical, Vaccinations, Vision, Chat, Clinics, Reminders
│   │   ├── services/         # Vision, TF.js NumPy runner, Grok AI, Mapbox, FCM
│   │   ├── config.py         # Environment-based configuration
│   │   └── main.py           # FastAPI app & CORS setup
│   ├── models/pet-classifier/# MobileNetV2 model weights & metadata
│   ├── .env.example          # Sample backend environment variables
│   ├── render.yaml           # Render deployment config
│   └── requirements.txt
├── frontend/                 # Next.js 14 App Router UI (Deploy to Vercel)
│   ├── public/models/        # Client-side TF.js MobileNetV2 model assets
│   ├── src/
│   │   ├── app/              # /, /auth/login, /auth/signup, /dashboard, /vision, /chat, /clinics, /medical, /vaccinations
│   │   ├── components/       # AuthProvider, Navbar, FloatingNav, Modals, CameraCapture
│   │   └── lib/              # Supabase client, API helpers, TypeScript types
│   ├── .env.example          # Sample frontend environment variables
│   └── vercel.json           # Vercel deployment config
├── database/
│   └── schema.sql            # Supabase PostgreSQL schema & RLS policies
├── render.yaml               # Root Render Blueprint
└── .gitignore
```

---

## 🚀 Local Development Setup

### 1. Prerequisites
- **Node.js** 18+ / 20+
- **Python** 3.11+

### 2. Backend Setup (FastAPI)
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Fill in your API keys and Supabase credentials inside backend/.env
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- Swagger API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 3. Frontend Setup (Next.js)
```bash
cd frontend
npm install --legacy-peer-deps
cp .env.example .env.local
# Fill in NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
npm run dev
```
Open `http://localhost:3000`.

---

## ☁️ Production Deployment Guide

### Backend Deployment on Render
1. Create a new **Web Service** on [Render](https://render.com) connected to this GitHub repository (or use the included `render.yaml` Blueprint).
2. Set **Root Directory** to `backend`.
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add all environment variables from `backend/.env.example` in the Render Dashboard (including `ENVIRONMENT=production` and `FRONTEND_URL=https://your-app.vercel.app`).

### Frontend Deployment on Vercel
1. Import the GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Vercel auto-detects Next.js and uses `frontend/vercel.json` (`npm install --legacy-peer-deps`, `npm run build`).
4. Add environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_API_URL` → Your deployed Render URL (e.g., `https://smart-pet-care-backend.onrender.com`)
   - `NEXT_PUBLIC_SUPABASE_URL` → Your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Your Supabase Publishable/Anon Key
   - `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` → Your Mapbox Public Token
5. Deploy and verify login, registration, dashboard, scanner, chat, and clinics map.
