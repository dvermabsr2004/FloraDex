import { MoreInfo } from '../types/plant';

export interface CachedPlantScanData {
  imageDataUrl?: string;
  moreInfo?: MoreInfo | null;
}

const CACHE_KEY_PREFIX = 'floradex_scan_cache_v1_';

export function loadScanCache(deviceId: string): Record<number, CachedPlantScanData> {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${deviceId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<number, CachedPlantScanData>) : {};
  } catch {
    return {};
  }
}

export function savePlantScanCache(
  deviceId: string,
  plantId: number,
  data: CachedPlantScanData
): Record<number, CachedPlantScanData> {
  const current = loadScanCache(deviceId);
  const existing = current[plantId] ?? {};
  const next: Record<number, CachedPlantScanData> = {
    ...current,
    [plantId]: {
      imageDataUrl: data.imageDataUrl ?? existing.imageDataUrl,
      moreInfo: data.moreInfo !== undefined ? data.moreInfo : existing.moreInfo,
    },
  };

  try {
    localStorage.setItem(`${CACHE_KEY_PREFIX}${deviceId}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }

  return next;
}
