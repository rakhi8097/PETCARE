import type { DetectionResult, BreedProbability } from './types';

interface BreedTraitMeta {
  displayName: string;
  species: string;
  temperament: string;
  origin: string;
  care_tips: string;
  hypoallergenic: boolean;
}

export const TM_BREED_META: Record<string, BreedTraitMeta> = {
  German_Shepherd: {
    displayName: 'German Shepherd',
    species: 'Dog',
    temperament: 'Confident, Courageous, Loyal, Trainable',
    origin: 'Germany',
    care_tips: 'Requires mental stimulation, agility training, and 2 hours daily physical activity. Regular de-shedding routine.',
    hypoallergenic: false,
  },
  Labrador_Retriever: {
    displayName: 'Labrador Retriever',
    species: 'Dog',
    temperament: 'Outgoing, Even-tempered, Gentle, Agile',
    origin: 'Canada / UK',
    care_tips: 'Enjoys retrieving and swimming. Daily brisk walks and strict portion control prevent obesity.',
    hypoallergenic: false,
  },
  Bulldog: {
    displayName: 'Bulldog',
    species: 'Dog',
    temperament: 'Docile, Willful, Friendly, Calm',
    origin: 'United Kingdom',
    care_tips: 'Brachycephalic (short snout); avoid heat and overexertion. Clean facial skin folds daily.',
    hypoallergenic: false,
  },
  Yorkshire_Terrier: {
    displayName: 'Yorkshire Terrier',
    species: 'Dog',
    temperament: 'Affectionate, Sprightly, Alert',
    origin: 'United Kingdom',
    care_tips: 'Silky single coat benefits from daily brushing. Use a harness instead of a collar to protect the trachea.',
    hypoallergenic: true,
  },
  Golden_Retriever: {
    displayName: 'Golden Retriever',
    species: 'Dog',
    temperament: 'Intelligent, Friendly, Devoted, Gentle',
    origin: 'Scotland',
    care_tips: 'Needs 60-90 mins daily exercise and brushing 2-3 times weekly. Clean ears after swimming.',
    hypoallergenic: false,
  },
  Poodle: {
    displayName: 'Poodle',
    species: 'Dog',
    temperament: 'Active, Alert, Highly Intelligent, Elegant',
    origin: 'Germany / France',
    care_tips: 'Low-shedding coat requires professional grooming or clipping every 4-6 weeks.',
    hypoallergenic: true,
  },
  Rottweiler: {
    displayName: 'Rottweiler',
    species: 'Dog',
    temperament: 'Loyal, Loving, Confident Guardian, Steady',
    origin: 'Germany',
    care_tips: 'Early socialization and positive-reinforcement training are essential. Daily moderate exercise.',
    hypoallergenic: false,
  },
  Beagle: {
    displayName: 'Beagle',
    species: 'Dog',
    temperament: 'Amiable, Curious, Merry, Determined',
    origin: 'United Kingdom',
    care_tips: 'Scent-driven hound; always leash in unfenced areas and clean pendulous ears weekly.',
    hypoallergenic: false,
  },
  Boxer: {
    displayName: 'Boxer',
    species: 'Dog',
    temperament: 'Playful, Energetic, Bright, Devoted',
    origin: 'Germany',
    care_tips: 'Short coat needs minimal brushing. Avoid intense exercise in midday heat due to short muzzle.',
    hypoallergenic: false,
  },
  Dachshund: {
    displayName: 'Dachshund',
    species: 'Dog',
    temperament: 'Clever, Devoted, Lively',
    origin: 'Germany',
    care_tips: 'Protect spinal column by using ramps instead of jumping off furniture. Keep body weight lean.',
    hypoallergenic: false,
  },
  siamese: {
    displayName: 'Siamese',
    species: 'Cat',
    temperament: 'Affectionate, Social, Vocal, Playful',
    origin: 'Thailand',
    care_tips: 'Craves companionship and interactive puzzle feeders. High-moisture wet food supports renal hydration.',
    hypoallergenic: true,
  },
  ragdoll: {
    displayName: 'Ragdoll',
    species: 'Cat',
    temperament: 'Gentle, Affectionate, Relaxed, Social',
    origin: 'United States',
    care_tips: 'Semi-long silky coat resists matting but benefits from brushing twice weekly. Thrives indoors.',
    hypoallergenic: false,
  },
  maine_coon: {
    displayName: 'Maine Coon',
    species: 'Cat',
    temperament: 'Gentle Giant, Friendly, Patient, Playful',
    origin: 'United States',
    care_tips: 'Needs sturdy scratching posts and weekly brushing of its water-resistant double coat.',
    hypoallergenic: false,
  },
  domestic_shorthair: {
    displayName: 'Domestic Shorthair',
    species: 'Cat',
    temperament: 'Adaptable, Playful, Independent, Affectionate',
    origin: 'Worldwide',
    care_tips: 'Weekly brushing keeps shedding low. Provide scratching posts and annual dental checkups.',
    hypoallergenic: false,
  },
  bengal: {
    displayName: 'Bengal',
    species: 'Cat',
    temperament: 'High Energy, Curious, Athletic',
    origin: 'United States',
    care_tips: 'Provide tall cat trees and climbing shelves. Grain-free, high-protein diet recommended.',
    hypoallergenic: true,
  },
  'Ayrshire cattle': {
    displayName: 'Ayrshire Cattle',
    species: 'Cattle',
    temperament: 'Hardy, Alert, Efficient Grazer, Resilient',
    origin: 'Scotland',
    care_tips: 'Ensure clean dry bedding, regular hoof trimming, and shade during peak summer heat.',
    hypoallergenic: false,
  },
  'Brown Swiss cattle': {
    displayName: 'Brown Swiss Cattle',
    species: 'Cattle',
    temperament: 'Docile, Calm, Strong, Long-lived',
    origin: 'Switzerland',
    care_tips: 'Maintain well-ventilated housing, quality forage, and routine parasite prevention.',
    hypoallergenic: false,
  },
  'Holstein Friesian cattle': {
    displayName: 'Holstein Friesian Cattle',
    species: 'Cattle',
    temperament: 'Gentle, Cooperative, High-Yielding',
    origin: 'Netherlands / Germany',
    care_tips: 'Requires strong cooling/ventilation in warm weather, routine footbaths, and abundant clean water.',
    hypoallergenic: false,
  },
  'Jersey cattle': {
    displayName: 'Jersey Cattle',
    species: 'Cattle',
    temperament: 'Curious, Gentle, Heat-Tolerant, Efficient',
    origin: 'Jersey (Channel Islands)',
    care_tips: 'Adapts well to warm climates; monitor calcium balance closely around calving.',
    hypoallergenic: false,
  },
  'Red Dane cattle': {
    displayName: 'Red Dane Cattle',
    species: 'Cattle',
    temperament: 'Calm, Robust, Fertile, Docile',
    origin: 'Denmark',
    care_tips: 'Routine hoof care, dry stalls, and regular herd vaccination schedule.',
    hypoallergenic: false,
  },
  buffalo: {
    displayName: 'Buffalo',
    species: 'Buffalo',
    temperament: 'Calm, Heat-Sensitive, Intelligent, Sturdy',
    origin: 'South Asia',
    care_tips: 'Provide daily wallowing or water sprinklers during hot weather and high-fiber green fodder.',
    hypoallergenic: false,
  },
  'Swakny White': {
    displayName: 'Swakny White',
    species: 'Livestock',
    temperament: 'Hardy, Agile, Social, Adaptable',
    origin: 'Regional Heritage Breed',
    care_tips: 'Keep dry elevated shelter, trim hooves every 6-8 weeks, and maintain deworming schedule.',
    hypoallergenic: false,
  },
  goat: {
    displayName: 'Goat',
    species: 'Goat',
    temperament: 'Curious, Intelligent, Agile, Social',
    origin: 'Worldwide',
    care_tips: 'Secure fencing, dry draft-free shelter, hoof trimming every 6 weeks, and annual CDT vaccine.',
    hypoallergenic: false,
  },
};

let cachedModel: any = null;
let loadingPromise: Promise<any> | null = null;

export async function loadPetClassifierModel() {
  if (cachedModel) return cachedModel;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    await import('@tensorflow/tfjs');
    const tmImage = await import('@teachablemachine/image');
    const model = await tmImage.load(
      '/models/pet-classifier/model.json',
      '/models/pet-classifier/metadata.json'
    );
    cachedModel = model;
    return model;
  })();

  try {
    return await loadingPromise;
  } catch (err) {
    loadingPromise = null;
    throw err;
  }
}

export function formatClassMeta(rawClassName: string): BreedTraitMeta {
  if (TM_BREED_META[rawClassName]) {
    return TM_BREED_META[rawClassName];
  }
  const clean = rawClassName.replace(/_/g, ' ').trim();
  const displayName = clean.replace(/\b\w/g, (c) => c.toUpperCase());
  const lower = rawClassName.toLowerCase();
  let species = 'Dog';
  if (lower.includes('cat') || lower.includes('siamese') || lower.includes('ragdoll') || lower.includes('bengal')) {
    species = 'Cat';
  } else if (lower.includes('cattle')) {
    species = 'Cattle';
  } else if (lower.includes('buffalo')) {
    species = 'Buffalo';
  } else if (lower.includes('goat')) {
    species = 'Goat';
  }
  return {
    displayName,
    species,
    temperament: 'Friendly, Alert, Adaptable',
    origin: 'International',
    care_tips: 'Balanced nutrition, clean hydration, and routine wellness checks.',
    hypoallergenic: false,
  };
}

export async function classifyImageWithTM(
  imageSource: HTMLImageElement | HTMLCanvasElement
): Promise<DetectionResult> {
  const start = performance.now();
  const model = await loadPetClassifierModel();
  const predictions: Array<{ className: string; probability: number }> = await model.predict(imageSource);
  const sorted = [...predictions].sort((a, b) => b.probability - a.probability);
  const top3 = sorted.slice(0, 3);

  const primaryMeta = formatClassMeta(top3[0].className);
  const primaryConf = Number(top3[0].probability.toFixed(4));

  const topBreeds: BreedProbability[] = top3.map((item) => {
    const meta = formatClassMeta(item.className);
    return {
      breed: meta.displayName,
      species: meta.species,
      confidence: Number(item.probability.toFixed(4)),
      temperament: meta.temperament,
      origin: meta.origin,
      care_tips: meta.care_tips,
      hypoallergenic: meta.hypoallergenic,
    };
  });

  const width =
    imageSource instanceof HTMLImageElement ? imageSource.naturalWidth || imageSource.width : imageSource.width;
  const height =
    imageSource instanceof HTMLImageElement ? imageSource.naturalHeight || imageSource.height : imageSource.height;

  return {
    detected: true,
    animal_count: 1,
    detected_species: [primaryMeta.species],
    primary_species: primaryMeta.species,
    primary_breed: primaryMeta.displayName,
    primary_confidence: primaryConf,
    top_breeds: topBreeds,
    bounding_boxes: [
      {
        ymin: 0.08,
        xmin: 0.1,
        ymax: 0.92,
        xmax: 0.9,
        label: `${primaryMeta.species}: ${primaryMeta.displayName}`,
        confidence: primaryConf,
      },
    ],
    image_width: width || 224,
    image_height: height || 224,
    processing_time_ms: Math.round(performance.now() - start),
    model_info: 'Teachable Machine MobileNetV2 (23-Class High Accuracy)',
    is_simulated: false,
  };
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
