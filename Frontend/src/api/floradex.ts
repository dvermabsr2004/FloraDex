import { API_URL } from '../config';
import {
  ApiPlant,
  DexPlantItem,
  DexResponse,
  DexStatus,
  ExplorerLevel,
  MoreInfo,
  MoreInfoSection,
  PlantNetImage,
  PlantNetMatch,
  PlantStageItem,
  ScanResponse,
  UnlockResponse,
} from '../types/plant';

type RawRecord = Record<string, unknown>;

function pickString(raw: RawRecord, keys: string[]): string | null {
  for (const key of keys) {
    const val = raw[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function normalizeStages(rawStages: unknown): PlantStageItem[] | null {
  if (!rawStages) return null;

  let parsed: unknown = rawStages;
  if (typeof rawStages === 'string') {
    const trimmed = rawStages.trim();
    if (!trimmed) return null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return trimmed
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label) => ({ label }));
    }
  }

  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  const items: PlantStageItem[] = [];
  for (const entry of parsed) {
    if (typeof entry === 'string' && entry.trim()) {
      items.push({ label: entry.trim() });
    } else if (entry && typeof entry === 'object') {
      const obj = entry as RawRecord;
      const label = pickString(obj, ['stage', 'name', 'title', 'label']);
      const detail = pickString(obj, ['description', 'detail', 'note', 'fact']) ?? undefined;
      if (label) {
        items.push({ label, detail });
      }
    }
  }

  return items.length > 0 ? items : null;
}

function normalizeOptions(rawOptions: unknown): string[] {
  if (!rawOptions) return [];
  let parsed: unknown = rawOptions;
  if (typeof rawOptions === 'string') {
    try {
      parsed = JSON.parse(rawOptions);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((opt): opt is string => typeof opt === 'string' && opt.trim().length > 0);
}

export function normalizePlant(raw: unknown): ApiPlant | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as RawRecord;

  const id = typeof r.id === 'number' ? r.id : Number(r.id);
  if (!Number.isFinite(id)) return null;

  const commonName =
    pickString(r, ['common_name', 'commonName', 'name', 'title']) ?? 'Unknown Plant';
  const scientificName =
    pickString(r, ['scientific_name', 'scientificName', 'latin_name']) ?? '';
  const type = pickString(r, ['type', 'category', 'plant_type']) ?? 'Plant';

  return {
    id,
    commonName,
    hindiName: pickString(r, ['hindi_name', 'hindiName', 'local_name']),
    scientificName,
    family: pickString(r, ['family']),
    type,
    hint: pickString(r, ['hint']),
    habitat: pickString(r, ['habitat']),
    imageUrl: pickString(r, ['image_url', 'imageUrl', 'photo_url', 'image']),
    greeting: pickString(r, ['ankur_greeting', 'greeting', 'intro']),
    fact: pickString(r, ['fun_fact', 'fact', 'description', 'ankur_fact', 'summary']),
    sunlight: pickString(r, ['sunlight', 'sunlight_need', 'sun']),
    water: pickString(r, ['water', 'water_need', 'watering']),
    safetyTip: pickString(r, ['safety_tip', 'safetyTip', 'safety']),
    stages: normalizeStages(r.stages),
    sourceUrl: pickString(r, ['source_url', 'sourceUrl']),
    quizQuestion: pickString(r, ['quiz_question', 'question', 'quiz']),
    quizOptions: normalizeOptions(r.quiz_options ?? r.options ?? r.answers),
  };
}

function normalizeLevel(val: unknown): ExplorerLevel {
  if (val === 'Seed' || val === 'Sprout' || val === 'Plant' || val === 'Tree') {
    return val;
  }
  return 'Seed';
}

function normalizeStatus(val: unknown): DexStatus {
  if (val === 'locked' || val === 'seen' || val === 'unlocked') {
    return val;
  }
  return 'locked';
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as RawRecord;
    if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
  } catch {
    // Ignore JSON parse errors
  }
  return `${fallback} (HTTP ${response.status})`;
}

export async function fetchDex(deviceId: string): Promise<DexResponse> {
  const url = `${API_URL}/api/dex?device_id=${encodeURIComponent(deviceId)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Could not load your FloraDex'));
  }

  const data = (await response.json()) as RawRecord;
  const rawPlants = Array.isArray(data.plants) ? data.plants : [];

  const plants: DexPlantItem[] = rawPlants
    .filter((item): item is RawRecord => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const id = typeof item.id === 'number' ? item.id : Number(item.id);
      const status = normalizeStatus(item.status);
      const normalizedPlant = item.plant ? normalizePlant(item.plant) ?? undefined : undefined;
      return {
        id,
        status,
        type: pickString(item, ['type']) ?? 'Plant',
        hint: pickString(item, ['hint']) ?? 'Keep exploring to discover this plant!',
        plant: normalizedPlant,
      };
    });

  return {
    total: typeof data.total === 'number' ? data.total : plants.length,
    unlocked: typeof data.unlocked === 'number' ? data.unlocked : 0,
    level: normalizeLevel(data.level),
    plants,
  };
}

function normalizeMoreInfo(raw: unknown): MoreInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as RawRecord;
  const rawSections = Array.isArray(r.sections) ? r.sections : [];

  const sections: MoreInfoSection[] = rawSections
    .filter((item): item is RawRecord => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      title: pickString(item, ['title']) ?? 'Did you know?',
      text: pickString(item, ['text']) ?? '',
    }))
    .filter((s) => s.text.length > 0);

  const sourceUrl = pickString(r, ['source_url', 'sourceUrl']);
  const credit = pickString(r, ['credit']);

  if (sections.length === 0 && !sourceUrl && !credit) {
    return null;
  }

  return {
    sections,
    source_url: sourceUrl,
    credit,
  };
}

function normalizePlantNetMatches(raw: unknown): PlantNetMatch[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const matches: PlantNetMatch[] = [];
  for (const entry of raw.slice(0, 3)) {
    if (!entry || typeof entry !== 'object') continue;
    const r = entry as RawRecord;
    const scientificName = pickString(r, ['scientific_name', 'scientificName']);
    if (!scientificName) continue;

    const commonNames = Array.isArray(r.common_names)
      ? r.common_names.filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
      : [];

    const images: PlantNetImage[] = Array.isArray(r.images)
      ? r.images
          .filter((img): img is RawRecord => Boolean(img && typeof img === 'object'))
          .map((img) => ({
            url: pickString(img, ['url']) ?? '',
            author: pickString(img, ['author']),
            license: pickString(img, ['license']),
          }))
          .filter((img) => img.url.length > 0)
      : [];

    matches.push({
      scientific_name: scientificName,
      common_names: commonNames,
      genus: pickString(r, ['genus']) ?? '',
      family: pickString(r, ['family']) ?? '',
      score: typeof r.score === 'number' ? r.score : 0,
      images,
    });
  }

  return matches.length > 0 ? matches : null;
}

function normalizeScanResponse(data: RawRecord): ScanResponse {
  const result =
    data.result === 'found' || data.result === 'low_confidence' || data.result === 'not_in_dex'
      ? data.result
      : 'low_confidence';

  return {
    result,
    confidence: typeof data.confidence === 'number' ? data.confidence : 0,
    plant: normalizePlant(data.plant),
    dex_status: data.dex_status ? normalizeStatus(data.dex_status) : null,
    more_info: normalizeMoreInfo(data.more_info),
    photo: pickString(data, ['photo']),
    plantnet: normalizePlantNetMatches(data.plantnet),
  };
}

export async function scanPlant(imageBlob: Blob, deviceId: string): Promise<ScanResponse> {
  const formData = new FormData();
  formData.append('image', imageBlob, 'plant.jpg');
  formData.append('device_id', deviceId);

  const response = await fetch(`${API_URL}/api/scan`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'The plant scanner could not reach the server'));
  }

  const data = (await response.json()) as RawRecord;
  return normalizeScanResponse(data);
}

export async function unlockPlant(
  deviceId: string,
  plantId: number,
  answerIndex: number
): Promise<UnlockResponse> {
  const response = await fetch(`${API_URL}/api/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      device_id: deviceId,
      plant_id: plantId,
      answer_index: answerIndex,
    }),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Could not check your quiz answer'));
  }

  const data = (await response.json()) as RawRecord;
  return {
    correct: Boolean(data.correct),
    dex_status: normalizeStatus(data.dex_status),
    level: normalizeLevel(data.level),
  };
}
