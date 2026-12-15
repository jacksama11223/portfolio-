import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import AOS from 'aos';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Rellax from 'rellax';
import { Toaster } from 'sonner';
import { AdminPanel } from './components/admin/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/layout/TopNav';
import { CommandPalette } from './components/modals/CommandPalette';
import { ProjectCaseStudyDrawer } from './components/modals/ProjectCaseStudyDrawer';
import { RecruiterDossierModal } from './components/modals/RecruiterDossierModal';
import { UnseenVelocityMarquee } from './components/motion/UnseenVelocityMarquee';
import { ComparisonLab } from './components/sections/ComparisonLab';
import { ConversionHub } from './components/sections/ConversionHub';
import { HeroSection } from './components/sections/HeroSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import { TrustAndPackages } from './components/sections/TrustAndPackages';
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
import { scrollBridge } from './lib/scrollBridge';
import { usePortfolioStore } from './store/usePortfolioStore';
import type { ComparisonPair, PortfolioProject } from './types/portfolio';

const VietnamDestination3DModal = lazy(() =>
  import('./components/webgl/VietnamDestination3DModal').then((m) => ({
    default: m.VietnamDestination3DModal,
  }))
);

gsap.registerPlugin(ScrollTrigger);

const queryClient = new QueryClient();

function PortfolioApp() {
  const [adminOpen, setAdminOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/admin';
  });
  const [user, setUser] = useState<User | null>(null);
  const [firestoreProjects, setFirestoreProjects] = useState<PortfolioProject[]>([]);
  const [firestoreComparisons, setFirestoreComparisons] = useState<ComparisonPair[]>([]);
  const [transitionLabel, setTransitionLabel] = useState<string | null>(null);

  const locale = usePortfolioStore((s) => s.locale);
  const active3DSceneHubId = usePortfolioStore((s) => s.active3DSceneHubId);
  const setSelectedProjectId = usePortfolioStore((s) => s.setSelectedProjectId);
  const setSelectedComparisonId = usePortfolioStore((s) => s.setSelectedComparisonId);

  const openAdminWorkspace = useCallback(() => {
    setAdminOpen(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
      window.history.pushState({ admin: true }, '', '/admin');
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

  useEffect(() => {
    if (adminOpen) return;

    AOS.init({
      duration: 650,
      easing: 'ease-out-cubic',
      once: true,
      offset: 36,
    });

    const onPointerMove = (e: MouseEvent) => {
      scrollBridge.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollBridge.pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return () => window.removeEventListener('mousemove', onPointerMove);
    }

    const isMobileViewport = window.innerWidth < 768;
    const lenis = new Lenis({
      duration: isMobileViewport ? 0.85 : 0.95,
      lerp: isMobileViewport ? 0.14 : 0.1,
      smoothWheel: true,
    });
    lenis.on('scroll', (e: { progress?: number; velocity?: number }) => {
      ScrollTrigger.update();
      scrollBridge.progress = typeof e.progress === 'number' ? e.progress : 0;
      scrollBridge.velocity = typeof e.velocity === 'number' ? e.velocity : 0;
    });

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(500, 33);

    let rellaxInstance: any = null;
    if (window.innerWidth >= 1024 && document.querySelector('.rellax-layer')) {
      try {
        rellaxInstance = new Rellax('.rellax-layer', { center: true });
      } catch {
        rellaxInstance = null;
      }
    }

    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      gsap.ticker.remove(tickerFn);
      rellaxInstance?.destroy?.();
      lenis.destroy();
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
      (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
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
      (err) => handleFirestoreError(err, OperationType.LIST, 'comparisons')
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
    const label = locale === 'vi' ? project.titleVi : project.titleEn;
    setTransitionLabel(label);
    window.setTimeout(() => {
      setSelectedProjectId(project.id);
    }, 240);
    window.setTimeout(() => {
      setTransitionLabel(null);
    }, 520);
  };

  if (adminOpen) {
    return (
      <>
        <AdminPanel
          open={adminOpen}
          onClose={closeAdminWorkspace}
          user={user}
          projects={mergedProjects}
          comparisons={mergedComparisons}
        />
        <Toaster theme="light" position="top-right" richColors />
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#DFF2FE] text-[#0A2540]">
      <UnseenOceanBackdrop />
      <StudioCursor />
      <ShaderTransitionOverlay
        active={Boolean(transitionLabel)}
        label={transitionLabel || undefined}
      />
      <TopNav onOpenAdmin={openAdminWorkspace} />

      <main className="relative z-10">
        <HeroSection />
        <UnseenVelocityMarquee
          items={
            locale === 'vi'
              ? ['React 60FPS', 'Three.js 3D', 'GLSL Shaders', 'Figma Chuẩn Pixel', 'Nha Trang · Sài Gòn']
              : ['React 60FPS', 'Three.js Worlds', 'GLSL Shaders', 'Pixel Figma-to-Code', 'Vietnam Studio']
          }
        />
        <ProjectsSection
          projects={mergedProjects}
          onOpenProject={handleOpenProjectWithCurtain}
        />
        <UnseenVelocityMarquee
          accent
          reverseDefault
          items={
            locale === 'vi'
              ? ['GSAP ScrollTrigger', 'Sóng OGL Wave', 'Lenis Quán Tính', 'WebGL Trải Nghiệm']
              : ['GSAP ScrollTrigger', 'OGL Liquid Wave', 'Lenis Inertia', 'Interactive WebGL']
          }
        />
        <ComparisonLab comparisons={mergedComparisons} />
        <TrustAndPackages />
        <ConversionHub />
      </main>

      <footer className="relative z-10 border-t border-[#0A2540]/12 bg-transparent px-4 py-6 text-xs text-[#335470] sm:px-6 sm:py-10 sm:text-base">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 sm:gap-4">
          <span className="font-semibold text-[#0A2540]">
            © 2026 JackDEV — Frontend UI-to-Code Specialist
          </span>
          <span>Nha Trang & Ho Chi Minh City, Vietnam · Worldwide Remote</span>
        </div>
      </footer>

      {active3DSceneHubId && (
        <Suspense fallback={null}>
          <VietnamDestination3DModal projects={mergedProjects} />
        </Suspense>
      )}
      <ProjectCaseStudyDrawer projects={mergedProjects} />
      <RecruiterDossierModal projects={mergedProjects} />
      <CommandPalette projects={mergedProjects} />
      <Toaster theme="light" position="top-right" richColors />
    </div>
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
