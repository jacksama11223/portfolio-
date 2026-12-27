import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type LenisRef, ReactLenis, useLenis } from 'lenis/react';
import { Volume2, VolumeX } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toaster } from 'sonner';
import { AdminPanel } from './components/admin/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/layout/TopNav';
import { CommandPalette } from './components/modals/CommandPalette';
import { ProjectCaseStudyDrawer } from './components/modals/ProjectCaseStudyDrawer';
import { RecruiterDossierModal } from './components/modals/RecruiterDossierModal';
import { StudioPreloader } from './components/motion/StudioPreloader';
import { UnseenVelocityMarquee } from './components/motion/UnseenVelocityMarquee';
import { ComparisonLab } from './components/sections/ComparisonLab';
import { ConversionHub } from './components/sections/ConversionHub';
import { HeroSection } from './components/sections/HeroSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import {
  type SectorSelectionPayload,
  StudioSectorsRail,
} from './components/sections/StudioSectorsRail';
import { TrustAndPackages } from './components/sections/TrustAndPackages';
import { DomWebGLSync } from './components/webgl/DomWebGLSync';
import { ShaderTransitionOverlay } from './components/webgl/ShaderTransitionOverlay';
import { StudioCursor } from './components/webgl/StudioCursor';
import { UnseenOceanBackdrop } from './components/webgl/UnseenOceanBackdrop';
import { SEED_COMPARISONS, SEED_PROJECTS } from './data/seedData';
import { audioEngine } from './lib/audioEngine';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './lib/firebase';
import {
  markNativeScrollPulse,
  markScrollActivity,
  scrollBridge,
  setBackgroundGpuPaused,
} from './lib/scrollBridge';
import { usePortfolioStore } from './store/usePortfolioStore';
import type { ComparisonPair, PortfolioProject } from './types/portfolio';

const VietnamDestination3DModal = lazy(() =>
  import('./components/webgl/VietnamDestination3DModal').then((m) => ({
    default: m.VietnamDestination3DModal,
  }))
);

const ShaderDebugLeva = lazy(() =>
  import('./components/webgl/ShaderDebugLeva').then((m) => ({
    default: m.ShaderDebugLeva,
  }))
);

gsap.registerPlugin(ScrollTrigger);

const queryClient = new QueryClient();

function LenisScrollSync() {
  useLenis((lenis) => {
    ScrollTrigger.update();
    markScrollActivity(
      typeof lenis.velocity === 'number' ? lenis.velocity : 0,
      typeof lenis.progress === 'number' ? lenis.progress : 0
    );
  });
  return null;
}

function PortfolioApp() {
  const [adminOpen, setAdminOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/admin';
  });
  const [user, setUser] = useState<User | null>(null);
  const [firestoreProjects, setFirestoreProjects] = useState<PortfolioProject[]>([]);
  const [firestoreComparisons, setFirestoreComparisons] = useState<ComparisonPair[]>([]);
  const [transitionState, setTransitionState] = useState<{
    label: string;
    subtitle?: string;
    imageUrl?: string;
    accentLabel?: string;
  } | null>(null);
  const transitionTimersRef = useRef<number[]>([]);
  const lenisRef = useRef<LenisRef>(null);

  const locale = usePortfolioStore((s) => s.locale);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const setSoundEnabled = usePortfolioStore((s) => s.setSoundEnabled);
  const active3DSceneHubId = usePortfolioStore((s) => s.active3DSceneHubId);
  const selectedProjectId = usePortfolioStore((s) => s.selectedProjectId);
  const recruiterModalOpen = usePortfolioStore((s) => s.recruiterModalOpen);
  const openRecruiterDossier = usePortfolioStore((s) => s.openRecruiterDossier);
  const commandPaletteOpen = usePortfolioStore((s) => s.commandPaletteOpen);
  const setSelectedProjectId = usePortfolioStore((s) => s.setSelectedProjectId);
  const setSelectedComparisonId = usePortfolioStore((s) => s.setSelectedComparisonId);

  const clearTransitionTimers = useCallback(() => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
  }, []);

  useEffect(() => clearTransitionTimers, [clearTransitionTimers]);

  const anyStoreOverlayOpen =
    adminOpen ||
    Boolean(selectedProjectId) ||
    Boolean(active3DSceneHubId) ||
    recruiterModalOpen ||
    commandPaletteOpen;

  useEffect(() => {
    setBackgroundGpuPaused('app-overlays', anyStoreOverlayOpen);
    return () => setBackgroundGpuPaused('app-overlays', false);
  }, [anyStoreOverlayOpen]);

  const isShaderDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === 'shader';
  }, []);

  const openAdminWorkspace = useCallback(() => {
    setAdminOpen(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      if (window.location.pathname !== '/admin') {
        window.history.pushState({ admin: true }, '', '/admin');
      }
    }
  }, []);

  const closeAdminWorkspace = useCallback(() => {
    setAdminOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
      window.history.pushState({ admin: false }, '', '/');
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setAdminOpen(window.location.pathname === '/admin');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Unified Lenis (autoRaf: false) driven strictly by gsap.ticker + passive pointer/scroll bridge
  useEffect(() => {
    if (adminOpen) return;

    const onPointerMove = (e: MouseEvent) => {
      scrollBridge.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollBridge.pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onNativeScroll = () => {
      markNativeScrollPulse(window.scrollY);
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onNativeScroll, { passive: true });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return () => {
        window.removeEventListener('mousemove', onPointerMove);
        window.removeEventListener('scroll', onNativeScroll);
      };
    }

    const tickerFn = (time: number) => {
      const lenis = lenisRef.current?.lenis;
      if (lenis) {
        lenis.raf(time * 1000);
      }
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('scroll', onNativeScroll);
      gsap.ticker.remove(tickerFn);
    };
  }, [adminOpen]);

  useEffect(() => {
    testFirestoreConnection();

    const unsubAuth = onAuthStateChanged(auth, (current) => {
      setUser(current);
    });

    const unsubProjects = onSnapshot(
      query(collection(db, 'projects'), orderBy('orderIndex', 'asc')),
      (snap) => {
        const items: PortfolioProject[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            slug: String(data.slug || d.id),
            titleVi: String(data.titleVi || ''),
            titleEn: String(data.titleEn || ''),
            categoryVi: String(data.categoryVi || ''),
            categoryEn: String(data.categoryEn || ''),
            clientName: String(data.clientName || ''),
            year: String(data.year || '2026'),
            coverImage: String(data.coverImage || ''),
            sandboxKey: String(data.sandboxKey || 'morphic-agency'),
            liveUrl: data.liveUrl ? String(data.liveUrl) : '',
            techStack: Array.isArray(data.techStack) ? data.techStack : ['React'],
            challengeVi: String(data.challengeVi || ''),
            challengeEn: String(data.challengeEn || ''),
            processVi: String(data.processVi || ''),
            processEn: String(data.processEn || ''),
            resultVi: String(data.resultVi || ''),
            resultEn: String(data.resultEn || ''),
            lighthouseScore: Number(data.lighthouseScore ?? 98),
            loadTimeSec: String(data.loadTimeSec || '0.7s'),
            fpsTarget: Number(data.fpsTarget ?? 60),
            deliveryDays: Number(data.deliveryDays ?? 7),
            orderIndex: Number(data.orderIndex ?? 99),
            fromFirestore: true,
          };
        });
        setFirestoreProjects(items);
      },
      (err) => console.warn('Firestore projects listener notice:', err)
    );

    const unsubComparisons = onSnapshot(
      query(collection(db, 'comparisons'), orderBy('orderIndex', 'asc')),
      (snap) => {
        const items: ComparisonPair[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            slug: String(data.slug || d.id),
            titleVi: String(data.titleVi || ''),
            titleEn: String(data.titleEn || ''),
            summaryVi: String(data.summaryVi || ''),
            summaryEn: String(data.summaryEn || ''),
            desktopImage: String(data.desktopImage || ''),
            tabletImage: data.tabletImage ? String(data.tabletImage) : undefined,
            mobileImage: data.mobileImage ? String(data.mobileImage) : undefined,
            sandboxKey: String(data.sandboxKey || 'fintech'),
            liveUrl: data.liveUrl ? String(data.liveUrl) : '',
            fidelityPercent: String(data.fidelityPercent || '99.5%'),
            turnaroundDays: Number(data.turnaroundDays ?? 7),
            pins: Array.isArray(data.pins) ? data.pins : [],
            orderIndex: Number(data.orderIndex ?? 99),
            fromFirestore: true,
          };
        });
        setFirestoreComparisons(items);
      },
      (err) => console.warn('Firestore comparisons listener notice:', err)
    );

    return () => {
      unsubAuth();
      unsubProjects();
      unsubComparisons();
    };
  }, []);

  const mergedProjects = useMemo(
    () => [...SEED_PROJECTS, ...firestoreProjects],
    [firestoreProjects]
  );

  const mergedComparisons = useMemo(
    () => [...SEED_COMPARISONS, ...firestoreComparisons],
    [firestoreComparisons]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const projSlug = params.get('project');
    const cmpSlug = params.get('compare');
    if (projSlug) {
      const match = mergedProjects.find((p) => p.slug === projSlug || p.id === projSlug);
      if (match) setSelectedProjectId(match.id);
    }
    if (cmpSlug) {
      const match = mergedComparisons.find((c) => c.slug === cmpSlug || c.id === cmpSlug);
      if (match) {
        setSelectedComparisonId(match.id);
        window.setTimeout(() => {
          document.getElementById('comparison-lab')?.scrollIntoView({ behavior: 'smooth' });
        }, 300);
      }
    }
  }, [mergedProjects, mergedComparisons, setSelectedProjectId, setSelectedComparisonId]);

  const handleOpenProjectWithCurtain = (project: PortfolioProject) => {
    audioEngine.playClick();
    clearTransitionTimers();
    const label = locale === 'vi' ? project.titleVi : project.titleEn;
    setTransitionState({
      label,
      subtitle: project.clientName,
      imageUrl: project.coverImage || undefined,
      accentLabel: 'JACKDEV PROJECT',
    });
    const t1 = window.setTimeout(() => {
      setSelectedProjectId(project.id);
    }, 320);
    const t2 = window.setTimeout(() => {
      setTransitionState(null);
    }, 620);
    transitionTimersRef.current.push(t1, t2);
  };

  const handleSelectSector = useCallback(
    (sector: SectorSelectionPayload) => {
      clearTransitionTimers();
      setTransitionState({
        label: sector.label,
        subtitle: sector.subtitle,
        imageUrl: sector.imageUrl,
        accentLabel:
          sector.id === 'cv'
            ? locale === 'vi'
              ? 'HỒ SƠ ỨNG VIÊN ATS'
              : 'CANDIDATE ATS DOSSIER'
            : 'JACKDEV STUDIO',
      });

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const openDelay = reduced ? 80 : 540;
      const exitDelay = reduced ? 160 : 760;

      const t1 = window.setTimeout(() => {
        if (sector.id === 'cv') {
          openRecruiterDossier({ tab: 'cv', fullscreen: true });
          return;
        }
        const targetMap: Record<Exclude<SectorSelectionPayload['id'], 'cv'>, string> = {
          projects: 'projects',
          compare: 'comparison-lab',
          contact: 'contact',
        };
        const targetEl = document.getElementById(targetMap[sector.id]);
        if (targetEl) {
          const top = targetEl.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      }, openDelay);

      const t2 = window.setTimeout(() => {
        setTransitionState(null);
      }, exitDelay);

      transitionTimersRef.current.push(t1, t2);
    },
    [clearTransitionTimers, locale, openRecruiterDossier]
  );

  const handleToggleSound = async () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    await audioEngine.setEnabled(next);
  };

  return (
    <MotionConfig reducedMotion="user">
      <StudioPreloader />

      {adminOpen ? (
        <div key="admin-workspace-view">
          <AdminPanel
            open={adminOpen}
            onClose={closeAdminWorkspace}
            user={user}
            projects={mergedProjects}
            comparisons={mergedComparisons}
          />
          <Toaster theme="light" position="top-right" richColors />
        </div>
      ) : (
        <div key="portfolio-main-view">
            <ReactLenis
              root
              ref={lenisRef}
              options={{
                autoRaf: false,
                lerp: 0.09,
                smoothWheel: true,
              }}
            >
              <LenisScrollSync />
              <div className="relative min-h-screen bg-[#E8F3FC] text-[#061A2E]">
                <DomWebGLSync />
                <UnseenOceanBackdrop />
                <StudioCursor />
                <ShaderTransitionOverlay
                  active={Boolean(transitionState)}
                  label={transitionState?.label}
                  subtitle={transitionState?.subtitle}
                  imageUrl={transitionState?.imageUrl}
                  accentLabel={transitionState?.accentLabel}
                />
                <TopNav onOpenAdmin={openAdminWorkspace} />

                <main className="relative z-10">
                  <HeroSection />
                  <UnseenVelocityMarquee
                    items={
                      locale === 'vi'
                        ? [
                            'React 60FPS',
                            'Three.js 3D',
                            'GLSL Shaders',
                            'Figma Chuẩn Pixel',
                            'Nha Trang · Sài Gòn',
                          ]
                        : [
                            'React 60FPS',
                            'Three.js Worlds',
                            'GLSL Shaders',
                            'Pixel Figma-to-Code',
                            'Vietnam Studio',
                          ]
                    }
                  />
                  <StudioSectorsRail onSelectSector={handleSelectSector} />
                  <ProjectsSection
                    projects={mergedProjects}
                    onOpenProject={handleOpenProjectWithCurtain}
                  />
                  <UnseenVelocityMarquee
                    accent
                    reverseDefault
                    items={
                      locale === 'vi'
                        ? [
                            'GSAP SplitText',
                            'Sóng OGL & ASCII',
                            'Lenis Quán Tính',
                            'WebGL Trải Nghiệm',
                          ]
                        : [
                            'GSAP SplitText',
                            'OGL Wave & ASCII',
                            'Lenis Inertia',
                            'Interactive WebGL',
                          ]
                    }
                  />
                  <ComparisonLab comparisons={mergedComparisons} />
                  <TrustAndPackages />
                  <ConversionHub />
                </main>

                <footer className="relative z-10 border-t border-[#061A2E]/15 bg-transparent px-4 py-6 text-xs text-[#183D5D] sm:px-6 sm:py-10 sm:text-base">
                  <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 sm:gap-4">
                    <span className="font-semibold text-[#061A2E]">
                      © 2026 JackDEV — Frontend UI-to-Code Specialist
                    </span>
                    <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                      <span>Nha Trang & Ho Chi Minh City, Vietnam · Worldwide Remote</span>
                      <button
                        type="button"
                        data-testid="footer-sound-toggle"
                        aria-pressed={soundEnabled}
                        onClick={handleToggleSound}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#061A2E]/20 bg-[#F3F9FE]/90 px-3 py-1.5 text-xs font-semibold text-[#061A2E] transition-colors hover:border-[#025891] hover:text-[#024B7D]"
                      >
                        {soundEnabled ? (
                          <Volume2 className="h-3.5 w-3.5 text-[#025891]" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5 text-[#183D5D]" />
                        )}
                        <span>
                          {soundEnabled
                            ? locale === 'vi'
                              ? 'Âm thanh: Bật'
                              : 'Sound: On'
                            : locale === 'vi'
                              ? 'Âm thanh: Tắt'
                              : 'Sound: Off'}
                        </span>
                      </button>
                    </div>
                  </div>
                </footer>

                {active3DSceneHubId && (
                  <Suspense fallback={null}>
                    <VietnamDestination3DModal projects={mergedProjects} />
                  </Suspense>
                )}
                {isShaderDebugMode && (
                  <Suspense fallback={null}>
                    <ShaderDebugLeva />
                  </Suspense>
                )}
                <ProjectCaseStudyDrawer projects={mergedProjects} />
                <RecruiterDossierModal projects={mergedProjects} />
                <CommandPalette projects={mergedProjects} />
                <Toaster theme="light" position="top-right" richColors />
              </div>
            </ReactLenis>
        </div>
      )}
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <PortfolioApp />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
