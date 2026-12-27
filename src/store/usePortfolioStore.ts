import localforage from 'localforage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type {
  ComparisonViewMode,
  GlobeEngineMode,
  Locale,
  PerformanceMode,
  PrefilledQuoteData,
} from '../types/portfolio';

const localforageStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const value = await localforage.getItem<string>(name);
      return value ?? null;
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await localforage.setItem(name, value);
    } catch {
      // ignore storage quota errors gracefully
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await localforage.removeItem(name);
    } catch {
      // ignore
    }
  },
};

interface PortfolioState {
  locale: Locale;
  soundEnabled: boolean;
  performanceMode: PerformanceMode;
  detectedLowFps: boolean;
  cameraPreset: number;
  globeEngineMode: GlobeEngineMode;
  activeGlobeHubId: string;
  active3DSceneHubId: string | null;
  highlightedProjectId: string | null;
  highlightedTestimonialIndex: number | null;
  activeTechFilter: string;
  selectedProjectId: string | null;
  selectedComparisonId: string;
  comparisonViewMode: ComparisonViewMode;
  syncScrollEnabled: boolean;
  showPins: boolean;
  prefilledQuote: PrefilledQuoteData | null;
  recruiterModalOpen: boolean;
  recruiterDefaultTab: 'brief' | 'cv';
  recruiterFullscreen: boolean;
  commandPaletteOpen: boolean;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setPerformanceMode: (mode: PerformanceMode) => void;
  setDetectedLowFps: (low: boolean) => void;
  setCameraPreset: (preset: number) => void;
  setGlobeEngineMode: (mode: GlobeEngineMode) => void;
  setActiveGlobeHub: (
    hubId: string,
    projectId: string,
    testimonialIndex: number
  ) => void;
  setActive3DSceneHubId: (id: string | null) => void;
  setHighlightedProjectId: (id: string | null) => void;
  setHighlightedTestimonialIndex: (idx: number | null) => void;
  setActiveTechFilter: (tech: string) => void;
  setSelectedProjectId: (id: string | null) => void;
  setSelectedComparisonId: (id: string) => void;
  setComparisonViewMode: (mode: ComparisonViewMode) => void;
  setSyncScrollEnabled: (sync: boolean) => void;
  setShowPins: (show: boolean) => void;
  setPrefilledQuote: (data: PrefilledQuoteData | null) => void;
  setRecruiterModalOpen: (open: boolean) => void;
  openRecruiterDossier: (opts?: { tab?: 'brief' | 'cv'; fullscreen?: boolean }) => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set) => ({
      locale: 'vi',
      soundEnabled: false,
      performanceMode: 'auto',
      detectedLowFps: false,
      cameraPreset: 0,
      globeEngineMode: 'three-r3f',
      activeGlobeHubId: 'nha-trang',
      active3DSceneHubId: null,
      highlightedProjectId: null,
      highlightedTestimonialIndex: null,
      activeTechFilter: 'All',
      selectedProjectId: null,
      selectedComparisonId: 'cmp-hau-tan-the',
      comparisonViewMode: 'split',
      syncScrollEnabled: true,
      showPins: true,
      prefilledQuote: null,
      recruiterModalOpen: false,
      recruiterDefaultTab: 'brief',
      recruiterFullscreen: false,
      commandPaletteOpen: false,
      setLocale: (locale) => set({ locale }),
      toggleLocale: () =>
        set((state) => ({ locale: state.locale === 'vi' ? 'en' : 'vi' })),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setPerformanceMode: (performanceMode) => set({ performanceMode }),
      setDetectedLowFps: (detectedLowFps) => set({ detectedLowFps }),
      setCameraPreset: (cameraPreset) => set({ cameraPreset }),
      setGlobeEngineMode: (globeEngineMode) => set({ globeEngineMode }),
      setActiveGlobeHub: (activeGlobeHubId, highlightedProjectId, highlightedTestimonialIndex) =>
        set({
          activeGlobeHubId,
          highlightedProjectId,
          highlightedTestimonialIndex,
          activeTechFilter: 'All',
        }),
      setActive3DSceneHubId: (active3DSceneHubId) => set({ active3DSceneHubId }),
      setHighlightedProjectId: (highlightedProjectId) => set({ highlightedProjectId }),
      setHighlightedTestimonialIndex: (highlightedTestimonialIndex) =>
        set({ highlightedTestimonialIndex }),
      setActiveTechFilter: (activeTechFilter) => set({ activeTechFilter }),
      setSelectedProjectId: (selectedProjectId) => set({ selectedProjectId }),
      setSelectedComparisonId: (selectedComparisonId) =>
        set({ selectedComparisonId }),
      setComparisonViewMode: (comparisonViewMode) =>
        set({ comparisonViewMode }),
      setSyncScrollEnabled: (syncScrollEnabled) => set({ syncScrollEnabled }),
      setShowPins: (showPins) => set({ showPins }),
      setPrefilledQuote: (prefilledQuote) => set({ prefilledQuote }),
      setRecruiterModalOpen: (recruiterModalOpen) =>
        set(() => ({
          recruiterModalOpen,
          ...(recruiterModalOpen
            ? {}
            : { recruiterDefaultTab: 'brief', recruiterFullscreen: false }),
        })),
      openRecruiterDossier: (opts) =>
        set({
          recruiterModalOpen: true,
          recruiterDefaultTab: opts?.tab ?? 'brief',
          recruiterFullscreen: opts?.fullscreen ?? false,
        }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
    }),
    {
      name: 'jackdev-portfolio-prefs',
      storage: createJSONStorage(() => localforageStorage),
      partialize: (state) => ({
        locale: state.locale,
        performanceMode: state.performanceMode,
        globeEngineMode: state.globeEngineMode,
      }),
    }
  )
);
