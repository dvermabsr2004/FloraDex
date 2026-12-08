import { useEffect, useMemo, useState } from 'react';
import { DexPlantItem, DexResponse } from '../types/plant';
import { CachedPlantScanData } from '../utils/scanCache';
import { PlantImage } from './PlantImage';

interface MyDexViewProps {
  dex: DexResponse;
  scanCache: Record<number, CachedPlantScanData>;
  initialTypeFilter?: string;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectPlant: (item: DexPlantItem) => void;
  onStartScan: () => void;
}

export function MyDexView({
  dex,
  scanCache,
  initialTypeFilter = 'All',
  isLoading,
  error,
  onRetry,
  onSelectPlant,
  onStartScan,
}: MyDexViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>(initialTypeFilter);

  useEffect(() => {
    setSelectedType(initialTypeFilter);
  }, [initialTypeFilter]);

  const totalCount = dex.total || 0;
  const unlockedCount = dex.unlocked || 0;
  const remainingCount = Math.max(0, totalCount - unlockedCount);
  const completePercent =
    totalCount > 0 ? Math.min(100, Math.round((unlockedCount / totalCount) * 100)) : 0;

  const categories = useMemo(() => {
    const types = Array.from(new Set(dex.plants.map((p) => p.type).filter(Boolean)));
    return ['All', ...types];
  }, [dex.plants]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return dex.plants.filter((item) => {
      const matchesType = selectedType === 'All' || item.type === selectedType;
      if (!query) return matchesType;

      const plant = item.plant;
      const matchesSearch =
        item.type.toLowerCase().includes(query) ||
        item.hint.toLowerCase().includes(query) ||
        Boolean(plant?.commonName.toLowerCase().includes(query)) ||
        Boolean(plant?.scientificName.toLowerCase().includes(query)) ||
        Boolean(plant?.habitat?.toLowerCase().includes(query));

      return matchesType && matchesSearch;
    });
  }, [dex.plants, searchQuery, selectedType]);

  return (
    <div className="flex flex-col gap-5">
      {/* Herbarium Vault Summary Card */}
      <article className="jungle-glass-card rounded-[24px] p-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="text-[11px] font-bold tracking-widest uppercase text-jungle-gold">
            Herbarium Vault
          </span>
          <h1 className="mt-0.5 font-headline text-[26px] leading-[32px] font-bold text-jungle-text">
            My Plant Dex
          </h1>
          <p className="mt-1 text-[13px] text-jungle-muted tabular-nums">
            {isLoading
              ? 'Loading your FloraDex...'
              : `${unlockedCount} Discovered · ${remainingCount} Remaining`}
          </p>
        </div>

        <div className="rounded-2xl border border-jungle-border-gold bg-jungle-bg/60 px-4 py-2.5 text-center shrink-0">
          <p className="font-headline text-[20px] leading-tight font-bold text-jungle-gold-light tabular-nums">
            {completePercent}%
          </p>
          <p className="text-[10px] font-extrabold tracking-widest uppercase text-jungle-muted">
            Complete
          </p>
        </div>
      </article>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Plant types">
          {categories.map((category) => {
            const isActive = selectedType === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedType(category)}
                className={`min-h-[38px] px-4 py-1.5 rounded-xl text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold'
                    : 'bg-jungle-card/70 text-jungle-muted border border-jungle-border hover:text-jungle-text'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <span
            className="material-symbols-outlined text-[18px] text-jungle-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plants or hints..."
            aria-label="Search plants or hints"
            className="w-full min-h-[40px] pl-10 pr-4 py-1.5 rounded-xl bg-jungle-card/80 border border-jungle-border text-[14px] text-jungle-text placeholder:text-jungle-muted/70 focus:outline-none focus:border-jungle-border-gold"
          />
        </div>
      </div>

      {error && (
        <article className="rounded-[20px] bg-jungle-coral-bg border border-jungle-coral/40 text-jungle-text p-4 flex items-center justify-between gap-3">
          <p className="text-[14px] font-bold">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-jungle-card text-jungle-gold-light border border-jungle-border-gold text-[13px] font-bold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </article>
      )}

      {/* Empty Search Result */}
      {!isLoading && filteredItems.length === 0 && (
        <article className="jungle-glass-card rounded-[24px] p-8 flex flex-col items-center text-center gap-3">
          <span className="w-14 h-14 rounded-full bg-jungle-bg/70 border border-jungle-border text-jungle-sage flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              eco
            </span>
          </span>
          <h2 className="font-headline text-[20px] font-bold text-jungle-text">
            No matching plants yet
          </h2>
          <p className="text-[14px] text-jungle-muted max-w-sm">
            Try clearing your filter or scan a new plant outdoors to add it to your field guide!
          </p>
          <button
            type="button"
            onClick={onStartScan}
            className="mt-1 min-h-[44px] px-5 py-2.5 rounded-xl jungle-gold-btn font-title text-[14px] font-extrabold uppercase cursor-pointer"
          >
            Scan a Plant
          </button>
        </article>
      )}

      {/* Dex Horizontal Tile List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {filteredItems.map((item) => {
          const dexNumber = `#${String(item.id).padStart(3, '0')}`;

          if (item.status === 'locked' || !item.plant) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={onStartScan}
                className="jungle-glass-card rounded-[20px] p-3.5 text-left flex items-center gap-4 border-dashed hover:border-jungle-border-gold transition-colors cursor-pointer"
              >
                <div className="w-16 h-16 rounded-2xl bg-jungle-bg/70 border border-jungle-border flex items-center justify-center shrink-0 text-jungle-muted">
                  <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                    add_a_photo
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wider uppercase text-jungle-sage tabular-nums">
                      {dexNumber} · {item.type}
                    </span>
                    <span className="text-[11px] font-bold text-jungle-muted shrink-0">
                      Locked
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-headline text-[18px] leading-snug font-bold text-jungle-text truncate">
                    Mystery {item.type}
                  </h3>
                  <p className="text-[12px] text-jungle-muted truncate">
                    Hint: {item.hint}
                  </p>
                </div>
              </button>
            );
          }

          const plant = item.plant;
          const isUnlocked = item.status === 'unlocked';
          const imageSrc = scanCache[item.id]?.imageDataUrl ?? plant.imageUrl ?? '';
          const subtitle =
            plant.fact ?? plant.greeting ?? plant.scientificName ?? item.hint;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPlant(item)}
              className="group jungle-glass-card rounded-[20px] p-3.5 text-left flex items-center gap-4 hover:border-jungle-border-gold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jungle-gold"
            >
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-jungle-bg border border-jungle-border shrink-0">
                <PlantImage
                  src={imageSrc}
                  alt={plant.commonName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-jungle-sage truncate tabular-nums">
                    {dexNumber} · {plant.type}
                    {plant.habitat ? ` · ${plant.habitat}` : ''}
                  </span>
                  <span
                    className={`text-[11px] font-extrabold shrink-0 ${
                      isUnlocked ? 'text-jungle-gold-light' : 'text-jungle-sage'
                    }`}
                  >
                    {isUnlocked ? 'Unlocked' : 'Seen · Quiz'}
                  </span>
                </div>

                <h3 className="mt-0.5 font-headline text-[18px] leading-snug font-bold text-jungle-text group-hover:text-jungle-gold-light transition-colors truncate">
                  {plant.commonName}
                </h3>

                {subtitle && (
                  <p className="text-[12px] text-jungle-muted truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
