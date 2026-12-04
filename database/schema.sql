-- =========================================================================
-- AI-Powered Smart Pet Care and Management System
-- Supabase PostgreSQL Schema & Security Policies (RLS)
-- SGBIT, Belagavi - B.E. AI & Data Science
-- =========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES TABLE (Linked with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    phone_number TEXT,
    fcm_token TEXT,
    notification_preferences JSONB DEFAULT '{"email": true, "push": true, "sms": false}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PETS TABLE
CREATE TABLE IF NOT EXISTS public.pets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    species TEXT NOT NULL, -- 'Dog', 'Cat', 'Bird', etc.
    breed TEXT NOT NULL,
    age_years INT DEFAULT 0,
    age_months INT DEFAULT 0,
    weight_kg NUMERIC(5,2),
    gender TEXT CHECK (gender IN ('male', 'female', 'unknown')),
    is_neutered BOOLEAN DEFAULT FALSE,
    photo_url TEXT,
    microchip_id TEXT,
    allergies TEXT[] DEFAULT ARRAY[]::TEXT[],
    health_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MEDICAL RECORDS TABLE
CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    record_type TEXT NOT NULL CHECK (record_type IN ('vet_visit', 'diagnosis', 'prescription', 'surgery', 'lab_test', 'allergy_note', 'weight_log')),
    title TEXT NOT NULL,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    clinic_name TEXT,
    veterinarian_name TEXT,
    diagnosis TEXT,
    treatment TEXT,
    prescriptions JSONB DEFAULT '[]'::jsonb,
    weight_at_visit_kg NUMERIC(5,2),
    notes TEXT,
    attachment_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. VACCINATIONS & RECURRING MEDICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.vaccinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    vaccine_name TEXT NOT NULL,
    category TEXT DEFAULT 'vaccination' CHECK (category IN ('vaccination', 'medication', 'deworming', 'flea_tick')),
    administered_date DATE,
    next_due_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('completed', 'upcoming', 'overdue')),
    batch_number TEXT,
    veterinarian TEXT,
    clinic_name TEXT,
    reminder_days_before INT DEFAULT 3,
    reminder_sent BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. AI CHAT HISTORY TABLE
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    pet_id UUID REFERENCES public.pets(id) ON DELETE SET NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    pet_context JSONB,
    disclaimer_shown BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. REMINDER NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE,
    vaccination_id UUID REFERENCES public.vaccinations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    channel TEXT DEFAULT 'in_app' CHECK (channel IN ('in_app', 'fcm', 'both')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'read', 'dismissed')),
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- INDEXES FOR HIGH PERFORMANCE
-- =========================================================================
CREATE INDEX IF NOT EXISTS idx_pets_user_id ON public.pets(user_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_pet_id ON public.medical_records(pet_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_date ON public.medical_records(visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_vaccinations_pet_id ON public.vaccinations(pet_id);
CREATE INDEX IF NOT EXISTS idx_vaccinations_due_date ON public.vaccinations(next_due_date ASC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_pet_id ON public.chat_messages(pet_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status_due ON public.reminders(status, due_date);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS)
-- =========================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- Idempotent RLS Policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own pets" ON public.pets;
CREATE POLICY "Users can view own pets" ON public.pets FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own pets" ON public.pets;
CREATE POLICY "Users can insert own pets" ON public.pets FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can update own pets" ON public.pets;
CREATE POLICY "Users can update own pets" ON public.pets FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can delete own pets" ON public.pets;
CREATE POLICY "Users can delete own pets" ON public.pets FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own medical records" ON public.medical_records;
CREATE POLICY "Users can view own medical records" ON public.medical_records FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own medical records" ON public.medical_records;
CREATE POLICY "Users can insert own medical records" ON public.medical_records FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can update own medical records" ON public.medical_records;
CREATE POLICY "Users can update own medical records" ON public.medical_records FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can delete own medical records" ON public.medical_records;
CREATE POLICY "Users can delete own medical records" ON public.medical_records FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own vaccinations" ON public.vaccinations;
CREATE POLICY "Users can view own vaccinations" ON public.vaccinations FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own vaccinations" ON public.vaccinations;
CREATE POLICY "Users can insert own vaccinations" ON public.vaccinations FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can update own vaccinations" ON public.vaccinations;
CREATE POLICY "Users can update own vaccinations" ON public.vaccinations FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can delete own vaccinations" ON public.vaccinations;
CREATE POLICY "Users can delete own vaccinations" ON public.vaccinations FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own chat messages" ON public.chat_messages;
CREATE POLICY "Users can view own chat messages" ON public.chat_messages FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own chat messages" ON public.chat_messages;
CREATE POLICY "Users can insert own chat messages" ON public.chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own reminders" ON public.reminders;
CREATE POLICY "Users can view own reminders" ON public.reminders FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can update own reminders" ON public.reminders;
CREATE POLICY "Users can update own reminders" ON public.reminders FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

-- =========================================================================
-- TRIGGER: Automatically create profile on user signup
-- =========================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        new.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================================
-- SEED DATA
-- =========================================================================

-- 1. Insert demo user into auth.users first so foreign key constraint is satisfied:
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token
)
VALUES (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000001',
    'authenticated',
    'authenticated',
    'demo.vetcare@sgbit.edu.in',
    crypt('REPLACE_WITH_SECURE_DEMO_PASSWORD', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Alex Morgan (SGBIT AI & DS)"}'::jsonb,
    NOW(),
    NOW(),
    '',
    ''
)
ON CONFLICT (id) DO NOTHING;

-- 2. Insert demo profile linked to the auth user
INSERT INTO public.profiles (id, email, full_name, avatar_url)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'demo.vetcare@sgbit.edu.in',
    'Alex Morgan (SGBIT AI & DS)',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
)
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name;

-- 3. Insert Seed Pets
INSERT INTO public.pets (id, user_id, name, species, breed, age_years, age_months, weight_kg, gender, is_neutered, photo_url, allergies, health_notes)
VALUES
('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Max', 'Dog', 'Golden Retriever', 3, 2, 31.5, 'male', TRUE, 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=600&q=80', ARRAY['Chicken by-products', 'Pollen'], 'Energetic, prone to mild ear infections during monsoon. Sensitive stomach.'),
('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'Luna', 'Cat', 'Siamese', 2, 6, 4.2, 'female', TRUE, 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80', ARRAY['Fish oil'], 'Indoor cat, very vocal. Regular dental cleaning recommended.'),
('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', 'Rocky', 'Dog', 'German Shepherd', 1, 4, 28.0, 'male', FALSE, 'https://images.unsplash.com/photo-1589941013453-ec89f33b5455?auto=format&fit=crop&w=600&q=80', ARRAY[]::TEXT[], 'High stamina, currently completing obedience training. Hip joints check clear.')
ON CONFLICT (id) DO NOTHING;

-- 4. Insert Seed Medical Records
INSERT INTO public.medical_records (id, pet_id, user_id, record_type, title, visit_date, clinic_name, veterinarian_name, diagnosis, treatment, prescriptions, weight_at_visit_kg, notes)
VALUES
('44444444-4444-4444-4444-444444444441', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'vet_visit', 'Annual Comprehensive Wellness Exam', CURRENT_DATE - INTERVAL '60 days', 'Belagavi Government Veterinary Hospital', 'Dr. Sarah Jenkins', 'Healthy adult canine. Mild ear canal erythema.', 'Ear flush and topical antifungal drops applied.', '[{"medicine": "Otomax Drops", "dosage": "4 drops twice daily", "frequency": "BID", "days": 7}]'::jsonb, 31.2, 'Follow up if head shaking continues. Otherwise return for booster vaccine.'),
('44444444-4444-4444-4444-444444444442', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'allergy_note', 'Dietary Hypersensitivity Flare', CURRENT_DATE - INTERVAL '120 days', 'SGBIT Companion Animal Wellness Center', 'Dr. Rajiv Menon', 'Dietary intolerance to poultry meal.', 'Transition to novel protein (Salmon & Sweet Potato diet).', '[]'::jsonb, 30.8, 'Gastrointestinal distress resolved after diet switch.'),
('44444444-4444-4444-4444-444444444443', '22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'vet_visit', 'Routine Dental Scaling & Checkup', CURRENT_DATE - INTERVAL '45 days', 'Tilakwadi Pet Care Clinic', 'Dr. Emily Carter', 'Grade 1 gingivitis, no tooth resorption.', 'Ultrasonic scaling and polishing under sedation.', '[{"medicine": "Chlorhexidine oral rinse", "dosage": "0.5ml", "frequency": "Daily", "days": 10}]'::jsonb, 4.2, 'Teeth cleaned. Gums healthy.')
ON CONFLICT (id) DO NOTHING;

-- 5. Insert Seed Vaccinations
INSERT INTO public.vaccinations (id, pet_id, user_id, vaccine_name, category, administered_date, next_due_date, status, batch_number, veterinarian, clinic_name)
VALUES
('55555555-5555-5555-5555-555555555551', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Rabies (3-Year Booster)', 'vaccination', CURRENT_DATE - INTERVAL '300 days', CURRENT_DATE + INTERVAL '65 days', 'upcoming', 'RB-9842X', 'Dr. Sarah Jenkins', 'Belagavi Government Veterinary Hospital'),
('55555555-5555-5555-5555-555555555552', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'DHPP Core Vaccine (Distemper, Parvo)', 'vaccination', CURRENT_DATE - INTERVAL '370 days', CURRENT_DATE - INTERVAL '5 days', 'overdue', 'DHPP-771B', 'Dr. Sarah Jenkins', 'Belagavi Government Veterinary Hospital'),
('55555555-5555-5555-5555-555555555553', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Bordetella (Kennel Cough)', 'vaccination', CURRENT_DATE - INTERVAL '180 days', CURRENT_DATE + INTERVAL '185 days', 'upcoming', 'KC-4421', 'Dr. Rajiv Menon', 'SGBIT Companion Animal Wellness Center'),
('55555555-5555-5555-5555-555555555554', '22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'FVRCP (Feline Viral Rhinotracheitis, Calicivirus, Panleukopenia)', 'vaccination', CURRENT_DATE - INTERVAL '250 days', CURRENT_DATE + INTERVAL '115 days', 'upcoming', 'FVR-8821', 'Dr. Emily Carter', 'Tilakwadi Pet Care Clinic'),
('55555555-5555-5555-5555-555555555555', '22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'Rabies (Feline 1-Year)', 'vaccination', CURRENT_DATE - INTERVAL '350 days', CURRENT_DATE + INTERVAL '15 days', 'upcoming', 'RBF-1092', 'Dr. Emily Carter', 'Tilakwadi Pet Care Clinic')
ON CONFLICT (id) DO NOTHING;
