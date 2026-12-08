import { ExplorerLevel, ExplorerStage } from '../types/plant';

export const EXPLORER_STAGES: ExplorerStage[] = [
  { id: 'seed', label: 'Seed', minPlants: 0, icon: 'grain' },
  { id: 'sprout', label: 'Sprout', minPlants: 3, icon: 'psychiatry' },
  { id: 'plant', label: 'Plant', minPlants: 6, icon: 'potted_plant' },
  { id: 'tree', label: 'Tree', minPlants: 10, icon: 'park' },
];

export function getExplorerStageByLevel(level: ExplorerLevel): ExplorerStage {
  return (
    EXPLORER_STAGES.find((stage) => stage.label.toLowerCase() === level.toLowerCase()) ??
    EXPLORER_STAGES[0]
  );
}
