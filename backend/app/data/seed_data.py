from datetime import date, timedelta
from typing import List, Dict, Any

TODAY = date.today()

# Breed Encyclopedia Data for Computer Vision & Pet Care Assistant
BREED_ENCYCLOPEDIA: Dict[str, Dict[str, Any]] = {
    # Dogs
    "Golden Retriever": {
        "species": "Dog",
        "origin": "Scotland",
        "temperament": "Intelligent, Friendly, Devoted, Gentle",
        "care_tips": "Needs at least 60-90 mins daily exercise. Regular brushing 2-3 times a week to prevent coat matting. Prone to ear moisture buildup; clean ears after swimming.",
        "diet_advice": "High-protein diet with joint supplements (Glucosamine/Chondroitin). Avoid excessive treats to prevent obesity.",
        "common_allergies": ["Chicken meal", "Pollen", "Flea saliva"],
        "hypoallergenic": False
    },
    "German Shepherd": {
        "species": "Dog",
        "origin": "Germany",
        "temperament": "Confident, Courageous, Loyal, Highly Trainable",
        "care_tips": "Requires mental stimulation, agility training, and 2 hours daily physical activity. Regular de-shedding routine.",
        "diet_advice": "Formula rich in Omega-3 fatty acids for coat and joint protection. Monitor for sensitive digestive tract.",
        "common_allergies": ["Beef", "Dairy", "Environmental grass pollen"],
        "hypoallergenic": False
    },
    "Labrador Retriever": {
        "species": "Dog",
        "origin": "Canada / UK",
        "temperament": "Outgoing, Even-tempered, Gentle, Agile",
        "care_tips": "Enjoys retrieving and swimming. Daily brisk walks essential to manage boundless energy.",
        "diet_advice": "Strict portion control; known for healthy appetite and weight gain tendencies.",
        "common_allergies": ["Wheat", "Soy", "Chicken"],
        "hypoallergenic": False
    },
    "Beagle": {
        "species": "Dog",
        "origin": "United Kingdom",
        "temperament": "Amiable, Curious, Merry, Determined",
        "care_tips": "Scent-driven hound; always leash in unfenced areas. Clean long pendulous ears weekly.",
        "diet_advice": "Balanced kibble tailored for medium breeds with prone appetite.",
        "common_allergies": ["Dust mites", "Dairy products"],
        "hypoallergenic": False
    },
    "Poodle": {
        "species": "Dog",
        "origin": "Germany / France",
        "temperament": "Active, Alert, Highly Intelligent, Elegant",
        "care_tips": "Low-shedding coat requires professional grooming or clipping every 4-6 weeks.",
        "diet_advice": "Nutrient-dense meals with dental chews to prevent tartar buildup.",
        "common_allergies": ["Certain grains", "Artificial preservatives"],
        "hypoallergenic": True
    },
    "Siberian Husky": {
        "species": "Dog",
        "origin": "Siberia, Russia",
        "temperament": "Outgoing, Gentle, Friendly, Independent",
        "care_tips": "High endurance worker; needs vigorous cold-weather exercise. Heavy seasonal coat blow.",
        "diet_advice": "Calorie-dense, high protein & fat, rich in zinc and fish oils.",
        "common_allergies": ["Corn", "Zinc deficiency dermatosis"],
        "hypoallergenic": False
    },
    "Bulldog": {
        "species": "Dog",
        "origin": "United Kingdom",
        "temperament": "Docile, Willful, Friendly, Calm",
        "care_tips": "Brachycephalic (short snout); avoid heat and overexertion. Clean facial skin folds daily.",
        "diet_advice": "Formulated for joint support and weight maintenance to reduce strain on airways.",
        "common_allergies": ["Dust", "Wheat", "Chicken"],
        "hypoallergenic": False
    },
    "Dachshund": {
        "species": "Dog",
        "origin": "Germany",
        "temperament": "Clever, Stubborn, Devoted, Lively",
        "care_tips": "Protect spinal column; use ramps instead of jumping off couches. Moderate daily walks.",
        "diet_advice": "Maintain lean body mass to avoid intervertebral disc disease (IVDD).",
        "common_allergies": ["Flea bites", "Grass pollens"],
        "hypoallergenic": False
    },

    # Cats
    "Siamese": {
        "species": "Cat",
        "origin": "Thailand",
        "temperament": "Affectionate, Social, Highly Vocal, Playful",
        "care_tips": "Craves companionship; thrives with interactive toys and puzzle feeders. Short, sleek coat is low maintenance.",
        "diet_advice": "High moisture wet food to promote renal and urinary tract hydration.",
        "common_allergies": ["Fish oil additives", "Scented litter dust"],
        "hypoallergenic": True
    },
    "Persian": {
        "species": "Cat",
        "origin": "Iran (Persia)",
        "temperament": "Quiet, Sweet, Docile, Serene",
        "care_tips": "Daily gentle combing to prevent mats in long undercoat. Wipe tear stains beneath eyes daily.",
        "diet_advice": "Hairball-control formula with specialized kibble shape for flat jaws.",
        "common_allergies": ["Dust mites", "Beef proteins"],
        "hypoallergenic": False
    },
    "Maine Coon": {
        "species": "Cat",
        "origin": "United States",
        "temperament": "Gentle Giant, Friendly, Patient, Playful",
        "care_tips": "Large cat needing sturdy, heavy-duty scratching posts. Weekly brush of water-resistant double coat.",
        "diet_advice": "Large-breed cat food rich in Taurine and L-Carnitine for cardiac support.",
        "common_allergies": ["Poultry by-products"],
        "hypoallergenic": False
    },
    "Bengal": {
        "species": "Cat",
        "origin": "United States",
        "temperament": "High Energy, Curious, Athletic, Enjoys Water",
        "care_tips": "Provide tall cat trees, cat exercise wheels, and climbing shelves. Minimal grooming needed.",
        "diet_advice": "Grain-free, high-animal-protein meat diet mimicking wild ancestry.",
        "common_allergies": ["Grains", "Certain fish"],
        "hypoallergenic": True
    },
    "British Shorthair": {
        "species": "Cat",
        "origin": "United Kingdom",
        "temperament": "Easygoing, Calm, Loyal, Independent",
        "care_tips": "Dense plush coat brushed once a week. Interactive wand toys to keep active.",
        "diet_advice": "Moderate caloric density to prevent excessive weight gain in quiet indoor life.",
        "common_allergies": ["Dairy lactose"],
        "hypoallergenic": False
    },
    "Yorkshire Terrier": {
        "species": "Dog",
        "origin": "United Kingdom",
        "temperament": "Affectionate, Sprightly, Tomboyish, Alert",
        "care_tips": "Silky single coat benefits from daily brushing and regular trims. Use a harness instead of a collar to protect the delicate trachea.",
        "diet_advice": "Small-breed kibble formulated for high metabolic rate and dental health.",
        "common_allergies": ["Artificial dyes", "Corn", "Dairy"],
        "hypoallergenic": True
    },
    "Rottweiler": {
        "species": "Dog",
        "origin": "Germany",
        "temperament": "Loyal, Loving, Confident Guardian, Steady",
        "care_tips": "Early socialization and consistent positive-reinforcement training are key. Daily moderate-to-vigorous exercise keeps joints and mind strong.",
        "diet_advice": "Large-breed balanced protein diet with joint support (Glucosamine/Omega-3) and strict portion monitoring.",
        "common_allergies": ["Soy", "Beef", "Environmental pollen"],
        "hypoallergenic": False
    },
    "Boxer": {
        "species": "Dog",
        "origin": "Germany",
        "temperament": "Playful, Energetic, Bright, Devoted",
        "care_tips": "Short coat needs minimal brushing; wipe facial wrinkles dry. Avoid intense exercise in midday heat due to short muzzle.",
        "diet_advice": "High-protein, easily digestible formula split into two daily meals to prevent bloat.",
        "common_allergies": ["Corn", "Wheat", "Chicken"],
        "hypoallergenic": False
    },
    "Ragdoll": {
        "species": "Cat",
        "origin": "United States",
        "temperament": "Gentle, Affectionate, Relaxed, Social",
        "care_tips": "Semi-long silky coat resists matting but benefits from brushing twice weekly. Thrives as an indoor-only companion.",
        "diet_advice": "High-protein wet and dry blend with hairball control and taurine for heart health.",
        "common_allergies": ["Certain fish proteins", "Dust"],
        "hypoallergenic": False
    },
    "Domestic Shorthair": {
        "species": "Cat",
        "origin": "Worldwide",
        "temperament": "Adaptable, Playful, Independent, Affectionate",
        "care_tips": "Weekly brushing keeps shedding low. Provide scratching posts, puzzle toys, and annual dental checkups.",
        "diet_advice": "Complete balanced feline diet combining moisture-rich wet food with measured dry kibble.",
        "common_allergies": ["Flea saliva", "Dairy"],
        "hypoallergenic": False
    },

    # Cattle & Livestock
    "Ayrshire Cattle": {
        "species": "Cattle",
        "origin": "Scotland",
        "temperament": "Hardy, Alert, Efficient Grazer, Resilient",
        "care_tips": "Ensure clean dry bedding, regular hoof trimming, and shade during peak summer heat. Monitor udder health daily.",
        "diet_advice": "Balanced forage (silage/hay) supplemented with dairy mineral mix and fresh clean water.",
        "common_allergies": ["Moldy hay spores"],
        "hypoallergenic": False
    },
    "Brown Swiss Cattle": {
        "species": "Cattle",
        "origin": "Switzerland",
        "temperament": "Docile, Calm, Strong, Long-lived",
        "care_tips": "Calm disposition makes handling easy; maintain well-ventilated housing and routine parasite control.",
        "diet_advice": "High-quality pasture forage with calcium-balanced concentrates for high-protein milk production.",
        "common_allergies": ["Dust mites", "Fungal forage toxins"],
        "hypoallergenic": False
    },
    "Holstein Friesian Cattle": {
        "species": "Cattle",
        "origin": "Netherlands / Germany",
        "temperament": "Gentle, Cooperative, High-Yielding",
        "care_tips": "High metabolic heat output requires good ventilation, misting/fans in warm climates, and routine footbaths.",
        "diet_advice": "Energy-dense Total Mixed Ration (TMR) with ample clean water (up to 100+ liters/day during lactation).",
        "common_allergies": ["Dust", "Mold spores"],
        "hypoallergenic": False
    },
    "Jersey Cattle": {
        "species": "Cattle",
        "origin": "Jersey (Channel Islands)",
        "temperament": "Curious, Gentle, Heat-Tolerant, Efficient",
        "care_tips": "Adapts well to warm climates; monitor closely around calving for milk fever (hypocalcemia) prevention.",
        "diet_advice": "Forage-rich diet with anionic salts pre-calving and mineral supplementation.",
        "common_allergies": ["Seasonal biting flies"],
        "hypoallergenic": False
    },
    "Red Dane Cattle": {
        "species": "Cattle",
        "origin": "Denmark",
        "temperament": "Calm, Robust, Fertile, Docile",
        "care_tips": "Routine hoof care, clean dry stalls, and regular vaccination against FMD and Brucellosis.",
        "diet_advice": "Balanced roughage and grain concentrate tailored to body condition score.",
        "common_allergies": ["Forage molds"],
        "hypoallergenic": False
    },
    "Buffalo": {
        "species": "Buffalo",
        "origin": "South Asia",
        "temperament": "Calm, Heat-Sensitive, Intelligent, Sturdy",
        "care_tips": "Fewer sweat glands than cattle—provide daily wallowing or water sprinklers during hot weather and shaded shelter.",
        "diet_advice": "High-fiber green fodder, crop residues, mineral blocks, and abundant clean drinking water.",
        "common_allergies": ["Ectoparasites (ticks/lice)"],
        "hypoallergenic": False
    },
    "Swakny White": {
        "species": "Livestock",
        "origin": "Regional Heritage Breed",
        "temperament": "Hardy, Agile, Social, Adaptable",
        "care_tips": "Keep dry elevated shelter, trim hooves every 6-8 weeks, and maintain routine deworming schedule.",
        "diet_advice": "Browse, quality dry hay, trace mineral salt block, and clean water.",
        "common_allergies": ["Damp bedding mold"],
        "hypoallergenic": False
    },
    "Goat": {
        "species": "Goat",
        "origin": "Worldwide",
        "temperament": "Curious, Intelligent, Agile, Social",
        "care_tips": "Secure fencing required; provide dry draft-free shelter, hoof trimming every 6 weeks, and annual CDT vaccination.",
        "diet_advice": "Woody browse, grass/alfalfa hay, loose goat minerals (with copper), and fresh water.",
        "common_allergies": ["Wet/moldy hay", "External mites"],
        "hypoallergenic": False
    }
}

# Seed Pets
SEED_PETS: List[Dict[str, Any]] = [
    {
        "id": "11111111-1111-1111-1111-111111111111",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "name": "Max",
        "species": "Dog",
        "breed": "Golden Retriever",
        "age_years": 3,
        "age_months": 2,
        "weight_kg": 31.5,
        "gender": "male",
        "is_neutered": True,
        "photo_url": "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=600&q=80",
        "microchip_id": "985-1410-0021-994",
        "allergies": ["Chicken by-products", "Pollen"],
        "health_notes": "Energetic and friendly. Prone to mild ear canal moisture during humid months. Responds well to positive reinforcement."
    },
    {
        "id": "22222222-2222-2222-2222-222222222222",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "name": "Luna",
        "species": "Cat",
        "breed": "Siamese",
        "age_years": 2,
        "age_months": 6,
        "weight_kg": 4.2,
        "gender": "female",
        "is_neutered": True,
        "photo_url": "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80",
        "microchip_id": "985-1410-0088-312",
        "allergies": ["Fish oil additives"],
        "health_notes": "Indoor companion, vocal and inquisitive. Dental health monitored; enjoys vertical climbing perches."
    },
    {
        "id": "33333333-3333-3333-3333-333333333333",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "name": "Rocky",
        "species": "Dog",
        "breed": "German Shepherd",
        "age_years": 1,
        "age_months": 4,
        "weight_kg": 28.0,
        "gender": "male",
        "is_neutered": False,
        "photo_url": "/images/german-shepherd.jpg",
        "microchip_id": "985-1410-0055-771",
        "allergies": [],
        "health_notes": "Very active adolescent shepherd. Currently undergoing agility and obedience training. Hip screen normal."
    }
]

# Seed Medical Records
SEED_MEDICAL_RECORDS: List[Dict[str, Any]] = [
    {
        "id": "rec-001",
        "pet_id": "11111111-1111-1111-1111-111111111111",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "record_type": "vet_visit",
        "title": "Annual Comprehensive Wellness Exam",
        "visit_date": str(TODAY - timedelta(days=60)),
        "clinic_name": "Metro Vet Specialty Hospital",
        "veterinarian_name": "Dr. Sarah Jenkins, DVM",
        "diagnosis": "Healthy adult canine. Mild bilateral otitis externa (ear canal redness).",
        "treatment": "Performed ear canal flushing and administered topical antifungal/antibacterial drops.",
        "prescriptions": [
            {"medicine": "Otomax Drops", "dosage": "4 drops BID", "frequency": "Twice daily", "days": 7}
        ],
        "weight_at_visit_kg": 31.2,
        "notes": "Ears cleared up nicely at home check. Heart auscultation clear, normal sinus rhythm.",
        "attachment_urls": []
    },
    {
        "id": "rec-002",
        "pet_id": "11111111-1111-1111-1111-111111111111",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "record_type": "allergy_note",
        "title": "Dietary Hypersensitivity Consultation",
        "visit_date": str(TODAY - timedelta(days=120)),
        "clinic_name": "Companion Animal Health Center",
        "veterinarian_name": "Dr. Rajiv Menon",
        "diagnosis": "Food-induced cutaneous allergic reaction to commercial chicken meal.",
        "treatment": "Initiated elimination diet with novel protein (hydrolyzed salmon / sweet potato).",
        "prescriptions": [
            {"medicine": "Apoquel 16mg", "dosage": "1 tablet daily", "frequency": "Once daily", "days": 14}
        ],
        "weight_at_visit_kg": 30.8,
        "notes": "Itching reduced by 90% within 10 days of starting diet transition.",
        "attachment_urls": []
    },
    {
        "id": "rec-003",
        "pet_id": "22222222-2222-2222-2222-222222222222",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "record_type": "vet_visit",
        "title": "Feline Dental Assessment & Ultrasonic Clean",
        "visit_date": str(TODAY - timedelta(days=45)),
        "clinic_name": "Feline Care Veterinary Clinic",
        "veterinarian_name": "Dr. Emily Carter",
        "diagnosis": "Mild stage-1 gingivitis on upper premolars; no loose teeth or resorption.",
        "treatment": "Supragingival ultrasonic scaling and fluoride polish under light anesthesia.",
        "prescriptions": [
            {"medicine": "Chlorhexidine Oral Gel", "dosage": "Small pea amount", "frequency": "Once daily", "days": 10}
        ],
        "weight_at_visit_kg": 4.2,
        "notes": "Gums completely restored to healthy pink. Recheck in 6 months.",
        "attachment_urls": []
    }
]

# Seed Vaccinations & Medications
SEED_VACCINATIONS: List[Dict[str, Any]] = [
    {
        "id": "vac-001",
        "pet_id": "11111111-1111-1111-1111-111111111111",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "vaccine_name": "DHPP Core Vaccine (Distemper, Parvo)",
        "category": "vaccination",
        "administered_date": str(TODAY - timedelta(days=370)),
        "next_due_date": str(TODAY - timedelta(days=5)), # Overdue
        "status": "overdue",
        "batch_number": "DHPP-9941A",
        "veterinarian": "Dr. Sarah Jenkins",
        "clinic_name": "Metro Vet Specialty Hospital",
        "reminder_days_before": 7,
        "reminder_sent": True,
        "notes": "Overdue booster! Schedule clinic visit promptly."
    },
    {
        "id": "vac-002",
        "pet_id": "11111111-1111-1111-1111-111111111111",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "vaccine_name": "Rabies (3-Year Canine Booster)",
        "category": "vaccination",
        "administered_date": str(TODAY - timedelta(days=300)),
        "next_due_date": str(TODAY + timedelta(days=65)),
        "status": "upcoming",
        "batch_number": "RB-Can-8842",
        "veterinarian": "Dr. Sarah Jenkins",
        "clinic_name": "Metro Vet Specialty Hospital",
        "reminder_days_before": 14,
        "reminder_sent": False,
        "notes": "Mandatory county requirement; certificate on file."
    },
    {
        "id": "vac-003",
        "pet_id": "11111111-1111-1111-1111-111111111111",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "vaccine_name": "Bordetella Bronchiseptica (Kennel Cough)",
        "category": "vaccination",
        "administered_date": str(TODAY - timedelta(days=180)),
        "next_due_date": str(TODAY + timedelta(days=185)),
        "status": "upcoming",
        "batch_number": "KC-Intra-210",
        "veterinarian": "Dr. Rajiv Menon",
        "clinic_name": "Companion Animal Health Center",
        "reminder_days_before": 7,
        "reminder_sent": False,
        "notes": "Intranasal booster for boarding and dog park safety."
    },
    {
        "id": "vac-004",
        "pet_id": "22222222-2222-2222-2222-222222222222",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "vaccine_name": "FVRCP 3-in-1 Feline Core Vaccine",
        "category": "vaccination",
        "administered_date": str(TODAY - timedelta(days=250)),
        "next_due_date": str(TODAY + timedelta(days=115)),
        "status": "upcoming",
        "batch_number": "FVR-FEL-3109",
        "veterinarian": "Dr. Emily Carter",
        "clinic_name": "Feline Care Veterinary Clinic",
        "reminder_days_before": 7,
        "reminder_sent": False,
        "notes": "Protects against Rhinotracheitis, Calicivirus, Panleukopenia."
    },
    {
        "id": "vac-005",
        "pet_id": "22222222-2222-2222-2222-222222222222",
        "user_id": "00000000-0000-0000-0000-000000000001",
        "vaccine_name": "Rabies (1-Year PureVax Feline)",
        "category": "vaccination",
        "administered_date": str(TODAY - timedelta(days=350)),
        "next_due_date": str(TODAY + timedelta(days=15)),
        "status": "upcoming",
        "batch_number": "PVX-Rabies-77",
        "veterinarian": "Dr. Emily Carter",
        "clinic_name": "Feline Care Veterinary Clinic",
        "reminder_days_before": 7,
        "reminder_sent": False,
        "notes": "Non-adjuvanted formulation for feline safety."
    }
]

# Verified Real Veterinary Hospitals & Clinics in Belagavi, Karnataka
SEED_CLINICS: List[Dict[str, Any]] = [
    {
        "id": "real-belgaum-vet-hospital",
        "name": "Belgaum Veterinary Hospital",
        "address": "Belgaum - Panaji Highway, Khade Bazar, Belagavi, Karnataka 590001",
        "rating": 4.5,
        "review_count": 210,
        "is_emergency_24x7": True,
        "phone": "+91 831 242 7438",
        "open_now": True,
        "opening_hours": "Open 24 Hours",
        "latitude": 15.8648870,
        "longitude": 74.5092920,
        "services": ["Government Veterinary Polyclinic", "Emergency Care", "Vaccinations", "Surgery"],
    },
    {
        "id": "real-soulmates-vet",
        "name": "Soulmates Vet Hospital",
        "address": "Kayaka Towers, Ground Floor, Behind UK27 Hotel, Ayodhya Nagar, Belagavi 590016",
        "rating": 4.8,
        "review_count": 320,
        "is_emergency_24x7": True,
        "phone": "+91 831 405 7274",
        "open_now": True,
        "opening_hours": "Open 24 Hours",
        "latitude": 15.8572666,
        "longitude": 74.5069343,
        "services": ["24/7 Emergency Care", "X-Ray & USG", "2D Echo", "Surgery", "Isolation Ward"],
    },
    {
        "id": "real-vcare-tilakwadi",
        "name": "V Care Speciality Pet Hospital",
        "address": "Roy Rd, Behind Lele Ground, Shivaji Colony, Tilakwadi, Belagavi 590006",
        "rating": 4.7,
        "review_count": 195,
        "is_emergency_24x7": False,
        "phone": "+91 80889 06090",
        "open_now": True,
        "opening_hours": "9:30 AM - 8:30 PM",
        "latitude": 15.8351497,
        "longitude": 74.4986471,
        "services": ["Consultations", "Emergency Surgery", "X-Ray & Ultrasound", "Vaccinations", "Pharmacy"],
    },
    {
        "id": "real-paws-care-heal",
        "name": "Paws Care and Heal Pet Clinic",
        "address": "Ganapati Temple Double Road, Near Hindalga, Hanuman Nagar, Belagavi 590019",
        "rating": 4.7,
        "review_count": 145,
        "is_emergency_24x7": False,
        "phone": "+91 94838 52691",
        "open_now": True,
        "opening_hours": "9:30 AM - 8:00 PM",
        "latitude": 15.8761096,
        "longitude": 74.4925933,
        "services": ["Clinical Exams", "Vaccinations", "Surgical Procedures", "Chronic Care"],
    },
    {
        "id": "real-vet-hospital-gondhali",
        "name": "The Veterinary Hospital (City Branch)",
        "address": "Gondhali Galli, Opposite Sanman Hotel, Belagavi 590001",
        "rating": 4.5,
        "review_count": 160,
        "is_emergency_24x7": False,
        "phone": "+91 94484 37234",
        "open_now": True,
        "opening_hours": "9:00 AM - 7:00 PM",
        "latitude": 15.8629000,
        "longitude": 74.5085854,
        "services": ["General Checkups", "X-Ray", "ECG", "Small & Large Animal Care"],
    },
    {
        "id": "real-govt-mahantesh-nagar",
        "name": "Government Multi-Speciality Veterinary Hospital",
        "address": "Mahantesh Nagar, Belagavi, Karnataka 590017",
        "rating": 4.4,
        "review_count": 130,
        "is_emergency_24x7": False,
        "phone": "+91 831 242 1940",
        "open_now": True,
        "opening_hours": "9:00 AM - 5:30 PM",
        "latitude": 15.8771393,
        "longitude": 74.5331811,
        "services": ["Multi-Speciality Care", "Mass Vaccination", "Health Certifications"],
    },
]
