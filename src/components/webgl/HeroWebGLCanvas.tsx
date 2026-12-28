import { Canvas } from '@react-three/fiber';
import gsap from 'gsap';
import { Globe2, Layers, MapPin, Pause, Play } from 'lucide-react';
import {
  Component,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { GLOBE_HUBS } from '../../data/globeHubs';
import { audioEngine } from '../../lib/audioEngine';
import {
  scrollBridge,
  subscribeGpuPauseChange,
  subscribeHeroEarthReveal,
} from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { GlobeHub } from '../../types/portfolio';
import { Interactive2DEarth } from './Interactive2DEarth';
import { VietnamGlobeScene } from './VietnamGlobeScene';

const ReactGlobeOverlay = lazy(() =>
  import('./ReactGlobeOverlay').then((m) => ({ default: m.ReactGlobeOverlay }))
);

class WebGLCanvasBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function HeroWebGLCanvas() {
  const locale = usePortfolioStore((s) => s.locale);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);
  const cameraPreset = usePortfolioStore((s) => s.cameraPreset);
  const globeEngineMode = usePortfolioStore((s) => s.globeEngineMode);
  const setGlobeEngineMode = usePortfolioStore((s) => s.setGlobeEngineMode);
  const activeGlobeHubId = usePortfolioStore((s) => s.activeGlobeHubId);
  const setActiveGlobeHub = usePortfolioStore((s) => s.setActiveGlobeHub);
  const setActive3DSceneHubId = usePortfolioStore((s) => s.setActive3DSceneHubId);
  const setDetectedLowFps = usePortfolioStore((s) => s.setDetectedLowFps);

  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [modalPaused, setModalPaused] = useState(() => scrollBridge.modalPaused);

  useEffect(() => {
    setModalPaused(scrollBridge.modalPaused);
    return subscribeGpuPauseChange(() => {
      setModalPaused(scrollBridge.modalPaused);
    });
  }, []);

  // Gentle arrival settle as the golden-star iris portal reveals the 3D Earth
  useEffect(() => {
    return subscribeHeroEarthReveal(() => {
      const el = containerRef.current;
      if (!el) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        el,
        { scale: 0.94 },
        { scale: 1, duration: 0.65, ease: 'power3.out', force3D: true, clearProps: 'transform' }
      );
    });
  }, []);

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth < 768 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  });
  const [contextLost, setContextLost] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [focusSignal, setFocusSignal] = useState(0);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  useEffect(() => {
    const checkViewport = () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setIsMobile(window.innerWidth < 768 || reduced);
    };
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Pause WebGL rendering entirely when off-screen to prevent scroll lag on mobile/desktop
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.05, rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldRender2D =
    performanceMode === 'lite' || (performanceMode === 'auto' && detectedLowFps);

  const activeHub = GLOBE_HUBS.find((h) => h.id === activeGlobeHubId) || GLOBE_HUBS[0];

  const handleEnterDestinationScene = (hub: GlobeHub) => {
    audioEngine.playClick();
    setAutoRotate(false);
    setActiveGlobeHub(hub.id, hub.projectId, hub.testimonialIndex);
    setFocusSignal((s) => s + 1);
    setActive3DSceneHubId(hub.id);
  };

  const fallback2D = (
    <div data-testid="interactive-2d-earth" className="flex h-full items-center justify-center p-2">
      <Interactive2DEarth
        locale={locale}
        onSelectHub={(hub) => handleEnterDestinationScene(hub)}
      />
    </div>
  );

  return (
    <div className="flex w-full flex-col">
      {/* Alpha-Pure Borderless 3-Layer Earth floating cleanly over UnseenOceanBackdrop */}
      <div
        ref={containerRef}
        data-testid="hero-earth-canvas"
        data-cursor={locale === 'vi' ? 'BẤM XEM CẢNH 3D' : 'ENTER 3D SCENE'}
        className="relative h-[310px] w-full sm:h-[520px] lg:h-[560px]"
      >
        {shouldRender2D || contextLost ? (
          fallback2D
        ) : (
          <WebGLCanvasBoundary fallback={fallback2D}>
            {globeEngineMode === 'react-globe' ? (
              <Suspense fallback={fallback2D}>
                <ReactGlobeOverlay
                  activeHubId={activeGlobeHubId}
                  onSelectHub={(hub) => handleEnterDestinationScene(hub)}
                />
              </Suspense>
            ) : (
              <Canvas
                frameloop={inView ? (modalPaused ? 'never' : 'always') : 'never'}
                dpr={isSoftwareGl ? 0.65 : isMobile ? 1 : [1, 1.35]}
                camera={{ position: [0, 48, 280], fov: 38, near: 1, far: 1400 }}
                style={{ background: 'transparent', touchAction: 'pan-y' }}
                gl={{
                  alpha: true,
                  premultipliedAlpha: false,
                  antialias: !isSoftwareGl && !isMobile,
                  powerPreference: isMobile ? 'default' : 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.06,
                  outputColorSpace: THREE.SRGBColorSpace,
                }}
                onCreated={({ gl, scene }) => {
                  gl.setClearColor(0x000000, 0);
                  scene.background = null;
                  const canvas = gl.domElement;
                  canvas.addEventListener('webglcontextlost', (e) => {
                    e.preventDefault();
                    setContextLost(true);
                  });
                  canvas.addEventListener('webglcontextrestored', () => {
                    setContextLost(false);
                  });
                }}
              >
                <Suspense fallback={null}>
                  <VietnamGlobeScene
                    isSoftwareGl={isSoftwareGl}
                    isMobile={isMobile}
                    cameraPreset={cameraPreset}
                    zoomDistance={280}
                    autoRotate={autoRotate}
                    focusHubSignal={focusSignal}
                    activeHubId={activeGlobeHubId}
                    onSelectHub={(hub) => handleEnterDestinationScene(hub)}
                    onLowFpsDetected={() => setDetectedLowFps(true)}
                  />
                </Suspense>
              </Canvas>
            )}
          </WebGLCanvasBoundary>
        )}
      </div>

      {/* Minimal borderless hub trigger links directly in open ink */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {GLOBE_HUBS.map((hub) => {
            const active = hub.id === activeGlobeHubId;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => handleEnterDestinationScene(hub)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-base ${
                  active
                    ? 'bg-[#025891] text-white font-semibold'
                    : 'text-[#061A2E] hover:bg-[#025891]/12'
                }`}
              >
                <MapPin
                  className={`h-3 w-3 sm:h-4 sm:w-4 ${
                    active ? 'text-[#FACC15]' : hub.isOrigin ? 'text-[#991E0D]' : 'text-[#024B7D]'
                  }`}
                />
                <span>{hub.city}</span>
              </button>
            );
          })}
        </div>

        {!shouldRender2D && (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setGlobeEngineMode(
                  globeEngineMode === 'three-r3f' ? 'react-globe' : 'three-r3f'
                );
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-[#024B7D] hover:underline whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
            >
              {globeEngineMode === 'three-r3f' ? (
                <Globe2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
              <span>
                {globeEngineMode === 'three-r3f'
                  ? 'react-globe.gl View'
                  : '3-Layer Three.js + Flag'}
              </span>
            </button>

            {globeEngineMode === 'three-r3f' && (
              <button
                type="button"
                aria-label={autoRotate ? 'Pause spin' : 'Auto spin'}
                onClick={() => {
                  audioEngine.playClick();
                  setAutoRotate((r) => !r);
                }}
                className="p-1.5 text-[#061A2E] hover:text-[#025891] sm:p-2"
              >
                {autoRotate ? <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
              </button>
            )}
          </div>
        )}
      </div>

      <p className="mt-1 font-mono-tech text-xs text-[#183D5D] sm:mt-1.5 sm:text-sm">
        {activeHub.city} · {activeHub.lat.toFixed(2)}°N, {activeHub.lng.toFixed(2)}°E —{' '}
        {locale === 'vi'
          ? 'Bấm vào địa điểm để bay xuống cảnh 3D'
          : 'Click any hub to enter 3D scene'}
      </p>
    </div>
  );
}
