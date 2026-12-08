import { useState } from 'react';
import { DexPlantItem, DexStatus } from '../types/plant';
import { CachedPlantScanData } from '../utils/scanCache';
import { MoreInfoAccordion } from './MoreInfoAccordion';
import { PlantCardContent } from './PlantCardContent';
import { PlantImage } from './PlantImage';

interface PlantDetailModalProps {
  deviceId: string;
  item: DexPlantItem;
  cachedData?: CachedPlantScanData;
  onClose: () => void;
  onUnlocked: () => Promise<void> | void;
}

export function PlantDetailModal({
  deviceId,
  item,
  cachedData,
  onClose,
  onUnlocked,
}: PlantDetailModalProps) {
  const [status, setStatus] = useState<DexStatus>(item.status);
  const plant = item.plant;

  if (!plant) return null;

  const imageSrc = cachedData?.imageDataUrl ?? plant.imageUrl ?? '';

  const handleUnlocked = async (newStatus: DexStatus) => {
    setStatus(newStatus);
    await onUnlocked();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${plant.commonName} details`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg jungle-glass-card rounded-t-[28px] sm:rounded-[24px] max-h-[90vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Photo */}
        <div className="relative h-60 sm:h-64 w-full shrink-0 bg-jungle-bg">
          <PlantImage
            src={imageSrc}
            alt={plant.commonName}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plant details"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-jungle-bg/85 border border-jungle-border text-jungle-text shadow-md flex items-center justify-center hover:border-jungle-border-gold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jungle-gold"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5">
          <PlantCardContent
            deviceId={deviceId}
            plant={plant}
            dexStatus={status}
            onUnlocked={handleUnlocked}
          />
          {cachedData?.moreInfo && (
            <MoreInfoAccordion moreInfo={cachedData.moreInfo} />
          )}
        </div>
      </div>
    </div>
  );
}
