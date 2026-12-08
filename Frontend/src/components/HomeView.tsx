import { useMemo, useState } from 'react';
import { DexPlantItem, DexResponse } from '../types/plant';
import { CachedPlantScanData } from '../utils/scanCache';
import { PlantImage } from './PlantImage';

interface HomeViewProps {
  dex: DexResponse;
  recentPlantIds: number[];
  scanCache: Record<number, CachedPlantScanData>;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onStartScan: () => void;
  onOpenDexType: (type: string) => void;
  onSelectPlant: (item: DexPlantItem) => void;
}

interface FloraCategoryCard {
  type: 'Tree' | 'Shrub' | 'Herb' | 'Climber';
  label: string;
  description: string;
  icon: string;
}

const FLORA_CATEGORIES: FloraCategoryCard[] = [
  {
    type: 'Tree',
    label: 'Trees',
    description: 'Tall, with a woody trunk',
    icon: 'park',
  },
  {
    type: 'Shrub',
    label: 'Shrubs',
    description: 'Bushy, many stems',
    icon: 'nature',
  },
  {
    type: 'Herb',
    label: 'Herbs',
    description: 'Soft stems',
    icon: 'eco',
  },
  {
    type: 'Climber',
    label: 'Climbers',
    description: 'Grow up using support',
    icon: 'yard',
  },
];

const IDENTIFYING_TOOLS = [
  { label: 'Flower Identifier', icon: 'local_florist' },
  { label: 'Tree Identifier', icon: 'park' },
  { label: 'Leaf Identifier', icon: 'eco' },
  { label: 'Weed Identifier', icon: 'grass' },
  { label: 'Houseplant Identifier', icon: 'potted_plant' },
  { label: 'Grass Identifier', icon: 'grain' },
  { label: 'Succulent Identifier', icon: 'spa', highlighted: true },
  { label: 'Cactus Identifier', icon: 'nature' },
  { label: 'Mushroom Identifier', icon: 'forest' },
  { label: 'Shrub Identifier', icon: 'yard' },
  { label: 'Herb Identifier', icon: 'psychiatry' },
  { label: 'Fruit Identifier', icon: 'nutrition' },
  { label: 'Bark Identifier', icon: 'carpenter' },
  { label: 'Seed Identifier', icon: 'lens_blur' },
];

const DISCOVER_ITEMS = [
  { icon: 'badge', label: 'Names' },
  { icon: 'account_tree', label: 'Family' },
  { icon: 'landscape', label: 'Habitat' },
  { icon: 'psychiatry', label: 'Growth type' },
  { icon: 'photo_library', label: 'Reference photos' },
  { icon: 'manage_search', label: 'Possible matches' },
  { icon: 'auto_stories', label: 'Quick facts' },
];

export function HomeView({
  dex,
  recentPlantIds,
  scanCache,
  isLoading,
  error,
  onRetry,
  onStartScan,
  onOpenDexType,
  onSelectPlant,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const discoveredItems = useMemo(
    () => dex.plants.filter((item) => item.status !== 'locked' && Boolean(item.plant)),
    [dex.plants]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return discoveredItems.filter((item) => {
      const p = item.plant!;
      return (
        p.commonName.toLowerCase().includes(q) ||
        Boolean(p.hindiName?.toLowerCase().includes(q)) ||
        p.scientificName.toLowerCase().includes(q) ||
        Boolean(p.family?.toLowerCase().includes(q))
      );
    });
  }, [discoveredItems, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, { discovered: number; total: number }> = {
      Tree: { discovered: 0, total: 0 },
      Shrub: { discovered: 0, total: 0 },
      Herb: { discovered: 0, total: 0 },
      Climber: { discovered: 0, total: 0 },
    };

    for (const item of dex.plants) {
      const key = item.type;
      if (!counts[key]) {
        counts[key] = { discovered: 0, total: 0 };
      }
      counts[key].total += 1;
      if (item.status !== 'locked') {
        counts[key].discovered += 1;
      }
    }
    return counts;
  }, [dex.plants]);

  const recentPlants = useMemo(() => {
    const byId = new Map<number, DexPlantItem>();
    for (const item of discoveredItems) {
      byId.set(item.id, item);
    }
    return recentPlantIds
      .map((id) => byId.get(id))
      .filter((item): item is DexPlantItem => Boolean(item))
      .slice(0, 4);
  }, [discoveredItems, recentPlantIds]);

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <article className="rounded-[20px] bg-jungle-coral-bg border border-jungle-coral/40 text-jungle-text p-4 flex items-center justify-between gap-3">
          <p className="text-[14px] font-bold">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-jungle-card text-jungle-gold-light border border-jungle-border-gold text-[13px] font-bold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </article>
      )}

      {/* 1. Hero */}
      <article className="jungle-glass-card rounded-[24px] p-5 sm:p-6 relative overflow-hidden flex flex-col gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(116,198,141,0.16),transparent_60%)]"
        />
        <div className="relative flex flex-col gap-3">
          <span className="self-start inline-flex items-center gap-2 px-3 py-1 rounded-full bg-jungle-bg/70 border border-jungle-border text-[11px] font-bold tracking-widest uppercase text-jungle-gold-light">
            <span className="w-2 h-2 rounded-full bg-jungle-gold" aria-hidden="true" />
            FloraDex Field Guide
          </span>

          <div>
            <h1 className="font-headline text-[28px] sm:text-[32px] leading-[34px] sm:leading-[38px] font-bold text-jungle-text">
              Your Pocket Plant <span className="italic text-jungle-gold-light">Encyclopedia</span>
            </h1>
            <p className="mt-1.5 text-[14px] sm:text-[15px] text-jungle-muted">
              Scan, discover and collect the plants around you
            </p>
          </div>

          <button
            type="button"
            onClick={onStartScan}
            className="mt-1 jungle-gold-btn w-full min-h-[54px] px-5 py-3.5 rounded-2xl font-title text-[15px] font-extrabold tracking-wider uppercase flex items-center justify-center gap-2.5 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px] material-symbols-filled" aria-hidden="true">
              photo_camera
            </span>
            <span>Scan a Plant</span>
          </button>
        </div>
      </article>

      {/* 2. Search Bar */}
      <section className="flex flex-col gap-3">
        <div className="relative">
          <span
            className="material-symbols-outlined text-[20px] text-jungle-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your discovered plants"
            aria-label="Search your discovered plants"
            className="w-full min-h-[50px] pl-12 pr-4 py-2.5 rounded-2xl bg-jungle-card/90 border border-jungle-border text-[15px] text-jungle-text placeholder:text-jungle-muted/80 focus:outline-none focus:border-jungle-border-gold"
          />
        </div>

        {searchQuery.trim().length > 0 && (
          <div className="jungle-glass-card rounded-[20px] p-4 flex flex-col gap-2.5">
            {searchMatches.length === 0 ? (
              <p className="text-[14px] text-jungle-muted text-center py-2">
                No discovered plants match &ldquo;{searchQuery.trim()}&rdquo;. Scan a plant to add it!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {searchMatches.map((item) => {
                  const plant = item.plant!;
                  const imageSrc = scanCache[item.id]?.imageDataUrl ?? plant.imageUrl ?? '';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPlant(item)}
                      className="min-h-[60px] rounded-xl bg-jungle-bg/65 border border-jungle-border p-2.5 flex items-center gap-3 text-left hover:border-jungle-border-gold transition-colors cursor-pointer"
                    >
                      <PlantImage
                        src={imageSrc}
                        alt={plant.commonName}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 border border-jungle-border"
                      />
                      <div className="min-w-0">
                        <p className="font-headline text-[15px] font-bold text-jungle-text truncate">
                          {plant.commonName}
                        </p>
                        <p className="text-[12px] italic text-jungle-muted truncate">
                          {plant.scientificName}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Explore Flora */}
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h2 className="font-headline text-[22px] font-bold text-jungle-text">
              Explore Flora
            </h2>
            <p className="text-[13px] text-jungle-muted">
              Choose a plant type to explore your FloraDex collection.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenDexType('All')}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-jungle-card/80 border border-jungle-border text-[13px] font-bold text-jungle-text hover:border-jungle-border-gold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FLORA_CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.type] ?? { discovered: 0, total: 0 };
            return (
              <button
                key={cat.type}
                type="button"
                onClick={() => onOpenDexType(cat.type)}
                className="group jungle-glass-card rounded-[18px] px-4 py-3.5 min-h-[76px] text-left flex items-center justify-between gap-3 hover:bg-jungle-surface-soft/75 hover:border-jungle-border-gold active:scale-[0.99] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-jungle-surface-soft border border-jungle-border-gold/40 text-jungle-gold-light flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[24px] material-symbols-filled" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-[15px] font-bold text-jungle-text group-hover:text-jungle-gold-light transition-colors truncate">
                      {cat.label}
                    </h3>
                    <p className="text-[12px] text-jungle-muted truncate">
                      {cat.description} ·{' '}
                      <span className="font-bold text-jungle-sage tabular-nums">
                        {isLoading ? '...' : `${count.discovered} of ${count.total} discovered`}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="text-[16px] text-jungle-sage group-hover:text-jungle-gold-light group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden="true">
                  →
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Explore our identifying tools */}
      <section className="flex flex-col gap-3.5">
        <div className="flex items-start sm:items-center justify-between gap-3 px-1">
          <div>
            <h2 className="font-headline text-[22px] font-bold text-jungle-text">
              Explore our identifying tools
            </h2>
            <p className="text-[13px] text-jungle-muted">
              Choose a specific plant identifier to start scanning.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartScan}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-jungle-card/80 border border-jungle-border text-[13px] font-bold text-jungle-text hover:border-jungle-border-gold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all tools</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          {IDENTIFYING_TOOLS.map((tool) => (
            <button
              key={tool.label}
              type="button"
              onClick={onStartScan}
              className={`group rounded-[16px] px-3 sm:px-4 py-2.5 sm:py-3 min-h-[56px] text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                tool.highlighted
                  ? 'bg-jungle-surface-soft/95 border border-jungle-border-gold shadow-md'
                  : 'jungle-glass-card hover:bg-jungle-surface-soft/75 hover:border-jungle-border-gold'
              }`}
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-jungle-bg/70 border border-jungle-border text-jungle-sage flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] sm:text-[19px] material-symbols-filled" aria-hidden="true">
                    {tool.icon}
                  </span>
                </span>
                <span className="font-title text-[12px] sm:text-[13px] leading-tight font-bold text-jungle-text group-hover:text-jungle-gold-light transition-colors line-clamp-2">
                  {tool.label}
                </span>
              </div>
              <span className="text-[13px] sm:text-[14px] text-jungle-sage group-hover:text-jungle-gold-light group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5. What can you discover? */}
      <section className="flex flex-col gap-3.5">
        <div className="px-1">
          <h2 className="font-headline text-[20px] font-bold text-jungle-text">
            What can you discover?
          </h2>
          <p className="text-[13px] text-jungle-muted">
            Every scan reveals botanical details on your plant card.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {DISCOVER_ITEMS.map((entry) => (
            <button
              key={entry.label}
              type="button"
              onClick={onStartScan}
              className="group jungle-glass-card rounded-[16px] px-3.5 py-3 min-h-[58px] text-left flex items-center justify-between gap-2 hover:bg-jungle-surface-soft/75 hover:border-jungle-border-gold transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-jungle-surface-soft border border-jungle-border text-jungle-sage flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {entry.icon}
                  </span>
                </span>
                <span className="font-title text-[13px] font-bold text-jungle-text truncate">
                  {entry.label}
                </span>
              </div>
              <span className="text-[14px] text-jungle-muted group-hover:text-jungle-gold-light transition-colors shrink-0" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Recently Discovered */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-[20px] font-bold text-jungle-text px-1">
          Recently Discovered
        </h2>

        {recentPlants.length === 0 ? (
          <article className="jungle-glass-card rounded-[20px] p-5 flex items-center justify-between gap-3">
            <p className="text-[14px] text-jungle-muted">
              Open any discovered plant in My Dex to see your recent finds here!
            </p>
            <button
              type="button"
              onClick={() => onOpenDexType('All')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-jungle-surface-soft border border-jungle-border-gold text-jungle-gold-light text-[13px] font-bold shrink-0 cursor-pointer"
            >
              My Dex
            </button>
          </article>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentPlants.map((item) => {
              const plant = item.plant!;
              const imageSrc = scanCache[item.id]?.imageDataUrl ?? plant.imageUrl ?? '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectPlant(item)}
                  className="group jungle-glass-card rounded-[20px] p-3.5 min-h-[76px] text-left flex items-center gap-3.5 hover:border-jungle-border-gold transition-colors cursor-pointer"
                >
                  <PlantImage
                    src={imageSrc}
                    alt={plant.commonName}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-jungle-border"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-jungle-sage truncate">
                      {plant.type}
                    </p>
                    <p className="font-headline text-[17px] font-bold text-jungle-text truncate group-hover:text-jungle-gold-light transition-colors">
                      {plant.commonName}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. Footer Note */}
      <footer className="rounded-[20px] bg-jungle-card/80 border border-jungle-border-gold/40 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-jungle-muted">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[16px] text-jungle-gold-light shrink-0" aria-hidden="true">
            shield
          </span>
          <span className="font-semibold">
            Don&apos;t touch or taste unknown plants. Explore with an adult.
          </span>
        </div>
        <span className="font-bold text-jungle-sage shrink-0">
          Powered by Pl@ntNet
        </span>
      </footer>
    </div>
  );
}
