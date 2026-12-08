export type DexStatus = 'locked' | 'seen' | 'unlocked';
export type ExplorerLevel = 'Seed' | 'Sprout' | 'Plant' | 'Tree';
export type ExplorerStageId = 'seed' | 'sprout' | 'plant' | 'tree';

export interface ExplorerStage {
  id: ExplorerStageId;
  label: ExplorerLevel;
  minPlants: number;
  icon: string;
}

export interface PlantStageItem {
  label: string;
  detail?: string;
}

export interface ApiPlant {
  id: number;
  commonName: string;
  hindiName: string | null;
  scientificName: string;
  family: string | null;
  type: string;
  hint: string | null;
  habitat: string | null;
  imageUrl: string | null;
  greeting: string | null;
  fact: string | null;
  sunlight: string | null;
  water: string | null;
  safetyTip: string | null;
  stages: PlantStageItem[] | null;
  sourceUrl: string | null;
  quizQuestion: string | null;
  quizOptions: string[];
}

export interface DexPlantItem {
  id: number;
  status: DexStatus;
  type: string;
  hint: string;
  plant?: ApiPlant;
}

export interface DexResponse {
  total: number;
  unlocked: number;
  level: ExplorerLevel;
  plants: DexPlantItem[];
}

export type ScanResultStatus = 'found' | 'low_confidence' | 'not_in_dex';

export interface MoreInfoSection {
  title: string;
  text: string;
}

export interface MoreInfo {
  sections: MoreInfoSection[];
  source_url: string | null;
  credit: string | null;
}

export interface PlantNetImage {
  url: string;
  author: string | null;
  license: string | null;
}

export interface PlantNetMatch {
  scientific_name: string;
  common_names: string[];
  genus: string;
  family: string;
  score: number;
  images: PlantNetImage[];
}

export interface ScanResponse {
  result: ScanResultStatus;
  confidence: number;
  plant: ApiPlant | null;
  dex_status: DexStatus | null;
  more_info: MoreInfo | null;
  photo?: string | null;
  plantnet?: PlantNetMatch[] | null;
}

export interface UnlockResponse {
  correct: boolean;
  dex_status: DexStatus;
  level: ExplorerLevel;
}

export type AppTab = 'home' | 'scan' | 'mydex';
