import { useCallback, useEffect, useState } from 'react';
import { fetchDex } from './api/floradex';
import { HomeView } from './components/HomeView';
import { MyDexView } from './components/MyDexView';
import { PlantDetailModal } from './components/PlantDetailModal';
import { ScanView } from './components/ScanView';
import { getExplorerStageByLevel } from './data/plants';
import { AppTab, DexPlantItem, DexResponse } from './types/plant';
import { getDeviceId } from './utils/deviceId';
import { CachedPlantScanData, loadScanCache, savePlantScanCache } from './utils/scanCache';

const EMPTY_DEX: DexResponse = {
  total: 0,
  unlocked: 0,
  level: 'Seed',
  plants: [],
};

const RECENT_KEY_PREFIX = 'floradex_recent_plants_v1_';

function loadRecentPlantIds(deviceId: string): number[] {
  try {
    const raw = localStorage.getItem(`${RECENT_KEY_PREFIX}${deviceId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => typeof id === 'number')
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [deviceId] = useState<string>(() => getDeviceId());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [dex, setDex] = useState<DexResponse>(EMPTY_DEX);
  const [dexTypeFilter, setDexTypeFilter] = useState<string>('All');
  const [recentPlantIds, setRecentPlantIds] = useState<number[]>(() =>
    loadRecentPlantIds(deviceId)
  );
  const [scanCache, setScanCache] = useState<Record<number, CachedPlantScanData>>(() =>
    loadScanCache(deviceId)
  );
  const [isDexLoading, setIsDexLoading] = useState<boolean>(true);
  const [dexError, setDexError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<DexPlantItem | null>(null);

  const handleSelectPlant = useCallback(
    (item: DexPlantItem) => {
      setSelectedItem(item);
      if (item.status !== 'locked' && item.plant) {
        setRecentPlantIds((prev) => {
          const next = [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 6);
          try {
            localStorage.setItem(`${RECENT_KEY_PREFIX}${deviceId}`, JSON.stringify(next));
          } catch {
            // Ignore storage quota errors
          }
          return next;
        });
      }
    },
    [deviceId]
  );

  const handleOpenDexWithType = useCallback((type: string) => {
    setDexTypeFilter(type);
    setActiveTab('mydex');
  }, []);

  const handlePlantScanned = useCallback(
    (plantId: number, data: CachedPlantScanData) => {
      setScanCache(savePlantScanCache(deviceId, plantId, data));
    },
    [deviceId]
  );

  const loadDex = useCallback(async () => {
    setIsDexLoading(true);
    setDexError(null);
    try {
      const data = await fetchDex(deviceId);
      setDex(data);
      setSelectedItem((prev) => {
        if (!prev) return null;
        return data.plants.find((p) => p.id === prev.id) ?? prev;
      });
    } catch (err: unknown) {
      setDexError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the FloraDex server.'
      );
    } finally {
      setIsDexLoading(false);
    }
  }, [deviceId]);

  useEffect(() => {
    loadDex();
  }, [loadDex]);

  const currentStage = getExplorerStageByLevel(dex.level);

  return (
    <div className="min-h-screen jungle-canopy-bg text-jungle-text font-body flex flex-col">
      <div className="w-full max-w-md md:max-w-3xl lg:max-w-5xl mx-auto flex flex-col flex-1 px-4 sm:px-6 pt-5 pb-28 md:pb-10 gap-5">
        {/* Top Brand Header */}
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jungle-gold rounded-xl shrink-0"
          >
            <span className="w-11 h-11 rounded-full bg-jungle-card-elevated border border-jungle-border-gold text-jungle-sage inline-flex items-center justify-center shadow-md">
              <span
                className="material-symbols-outlined text-[22px] material-symbols-filled"
                aria-hidden="true"
              >
                eco
              </span>
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-headline text-[22px] leading-[26px] font-bold text-jungle-text whitespace-nowrap">
                  FloraDex
                </span>
                <span className="px-2 py-0.5 rounded-md bg-jungle-gold/15 border border-jungle-border-gold text-jungle-gold-light text-[10px] font-extrabold tracking-wider uppercase">
                  Wild
                </span>
              </div>
              <span className="text-[12px] text-jungle-sage leading-tight">
                Your Jungle Adventure Begins
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links (Home, Scan, My Dex only) */}
          <nav aria-label="Desktop Navigation" className="hidden md:flex items-center gap-2 bg-jungle-card/80 border border-jungle-border rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`min-h-[38px] px-4 rounded-xl text-[14px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold/60'
                  : 'text-jungle-muted hover:text-jungle-text'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scan')}
              className={`min-h-[38px] px-4 rounded-xl text-[14px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'scan'
                  ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold/60'
                  : 'text-jungle-muted hover:text-jungle-text'
              }`}
            >
              Scan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mydex')}
              className={`min-h-[38px] px-4 rounded-xl text-[14px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'mydex'
                  ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold/60'
                  : 'text-jungle-muted hover:text-jungle-text'
              }`}
            >
              My Dex
            </button>
          </nav>

          {/* Explorer Stage Indicator */}
          <button
            type="button"
            onClick={() => setActiveTab('mydex')}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full bg-jungle-card-elevated border border-jungle-border-gold text-jungle-gold-light hover:bg-jungle-surface-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[15px] material-symbols-filled"
              aria-hidden="true"
            >
              star
            </span>
            <span className="font-label text-[12px] tracking-[0.4px] font-bold uppercase">
              {currentStage.label}
            </span>
          </button>
        </header>

        {/* Main Active Screen */}
        <main className="flex-1 flex flex-col">
          {activeTab === 'home' && (
            <HomeView
              dex={dex}
              recentPlantIds={recentPlantIds}
              scanCache={scanCache}
              isLoading={isDexLoading}
              error={dexError}
              onRetry={loadDex}
              onStartScan={() => setActiveTab('scan')}
              onOpenDexType={handleOpenDexWithType}
              onSelectPlant={handleSelectPlant}
            />
          )}

          {activeTab === 'scan' && (
            <ScanView
              deviceId={deviceId}
              onDexChanged={loadDex}
              onPlantScanned={handlePlantScanned}
              onGoToDex={() => handleOpenDexWithType('All')}
            />
          )}

          {activeTab === 'mydex' && (
            <MyDexView
              dex={dex}
              scanCache={scanCache}
              initialTypeFilter={dexTypeFilter}
              isLoading={isDexLoading}
              error={dexError}
              onRetry={loadDex}
              onSelectPlant={handleSelectPlant}
              onStartScan={() => setActiveTab('scan')}
            />
          )}
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar (Mobile / Tablet: Home, Scan, My Dex) */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-jungle-bg-deep/95 backdrop-blur-md border-t border-jungle-border"
      >
        <div className="max-w-md mx-auto px-4 h-[74px] grid grid-cols-3 gap-2 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 py-2 rounded-2xl transition-colors cursor-pointer ${
              activeTab === 'home'
                ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold/50'
                : 'text-jungle-muted hover:text-jungle-text'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'home' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              home
            </span>
            <span className="font-label text-[11px] font-bold">
              Home
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            aria-current={activeTab === 'scan' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 py-2 rounded-2xl transition-colors cursor-pointer ${
              activeTab === 'scan'
                ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold/50'
                : 'text-jungle-muted hover:text-jungle-text'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'scan' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              photo_camera
            </span>
            <span className="font-label text-[11px] font-bold">
              Scan
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('mydex')}
            aria-current={activeTab === 'mydex' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 py-2 rounded-2xl transition-colors cursor-pointer ${
              activeTab === 'mydex'
                ? 'bg-jungle-surface-soft text-jungle-gold-light border border-jungle-border-gold/50'
                : 'text-jungle-muted hover:text-jungle-text'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'mydex' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              menu_book
            </span>
            <span className="font-label text-[11px] font-bold">
              My Dex
            </span>
          </button>
        </div>
      </nav>

      {/* Plant Detail Modal */}
      {selectedItem && selectedItem.plant && (
        <PlantDetailModal
          deviceId={deviceId}
          item={selectedItem}
          cachedData={scanCache[selectedItem.id]}
          onClose={() => setSelectedItem(null)}
          onUnlocked={loadDex}
        />
      )}
    </div>
  );
}
