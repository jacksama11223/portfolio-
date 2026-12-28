import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, FileText, Layers, Mail, SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import comparePrismImg from '../../assets/images/sector_compare_prism_1798382242665.jpg';
import contactSignalImg from '../../assets/images/sector_contact_signal_1798382242566.jpg';
import cvLetterImg from '../../assets/images/sector_cv_letter_1798382239924.jpg';
import projectsMonolithImg from '../../assets/images/sector_projects_monolith_1798382240951.jpg';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type SectorTargetId = 'cv' | 'projects' | 'compare' | 'contact';

export interface SectorSelectionPayload {
  id: SectorTargetId;
  label: string;
  subtitle: string;
  imageUrl: string;
}

interface StudioSectorsRailProps {
  onSelectSector: (sector: SectorSelectionPayload) => void;
}

const SECTOR_VISUALS: Record<
  SectorTargetId,
  {
    imageUrl: string;
    icon: typeof FileText;
    fallbackGradient: string;
  }
> = {
  cv: {
    imageUrl: cvLetterImg,
    icon: FileText,
    fallbackGradient: 'from-[#061A2E] via-[#063861] to-[#024B7D]',
  },
  projects: {
    imageUrl: projectsMonolithImg,
    icon: Layers,
    fallbackGradient: 'from-[#07213B] via-[#05406C] to-[#025891]',
  },
  compare: {
    imageUrl: comparePrismImg,
    icon: SlidersHorizontal,
    fallbackGradient: 'from-[#061D33] via-[#0A3A60] to-[#024B7D]',
  },
  contact: {
    imageUrl: contactSignalImg,
    icon: Mail,
    fallbackGradient: 'from-[#061A2E] via-[#033A63] to-[#025891]',
  },
};

export function StudioSectorsRail({ onSelectSector }: StudioSectorsRailProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const copy = getCopy(locale).sectors;

  const [hoveredId, setHoveredId] = useState<SectorTargetId | null>(null);
  const [failedImages, setFailedImages] = useState<Partial<Record<SectorTargetId, boolean>>>({});

  const sectionRef = useRef<HTMLElement>(null);
  const pinWrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const panelImgRefs = useRef<Partial<Record<SectorTargetId, HTMLDivElement | null>>>({});
  const quickMoveRefs = useRef<
    Partial<Record<SectorTargetId, { x: (v: number) => void; y: (v: number) => void }>>
  >({});

  const sectors = useMemo(
    () =>
      copy.items.map((item) => {
        const id = item.id as SectorTargetId;
        return {
          ...item,
          id,
          ...SECTOR_VISUALS[id],
        };
      }),
    [copy.items]
  );

  const activeSector = useMemo(
    () => sectors.find((s) => s.id === hoveredId) ?? null,
    [sectors, hoveredId]
  );

  // Desktop horizontal pinned scroll (GSAP ScrollTrigger + Lenis inertia)
  useGSAP(
    () => {
      const section = sectionRef.current;
      const pinWrap = pinWrapRef.current;
      const track = trackRef.current;
      if (!section || !pinWrap || !track) return;

      const mm = gsap.matchMedia();

      // Prepare ultra-lightweight quickTo setters for cursor parallax on hover images
      (Object.keys(SECTOR_VISUALS) as SectorTargetId[]).forEach((id) => {
        const target = panelImgRefs.current[id];
        if (!target) return;
        quickMoveRefs.current[id] = {
          x: gsap.quickTo(target, 'x', { duration: 0.55, ease: 'power3.out' }),
          y: gsap.quickTo(target, 'y', { duration: 0.55, ease: 'power3.out' }),
        };
      });

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - pinWrap.clientWidth);

        if (getScrollDistance() <= 4) return;

        const tween = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: pinWrap,
            start: 'top top',
            end: () => `+=${Math.round(getScrollDistance() * 1.15)}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });

        const handleResize = () => {
          ScrollTrigger.refresh();
        };
        window.addEventListener('resize', handleResize);

        return () => {
          window.removeEventListener('resize', handleResize);
          tween.scrollTrigger?.kill();
          tween.kill();
          gsap.set(track, { clearProps: 'transform' });
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [locale] }
  );

  const handlePointerMove = useCallback(
    (id: SectorTargetId, e: React.MouseEvent<HTMLButtonElement>) => {
      const mover = quickMoveRefs.current[id];
      if (!mover) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      mover.x(nx * 24);
      mover.y(ny * 18);
    },
    []
  );

  const handlePointerLeave = useCallback((id: SectorTargetId) => {
    setHoveredId((prev) => (prev === id ? null : prev));
    const mover = quickMoveRefs.current[id];
    if (mover) {
      mover.x(0);
      mover.y(0);
    }
  }, []);

  const handleActivate = useCallback(
    (sector: (typeof sectors)[number]) => {
      audioEngine.playClick();
      onSelectSector({
        id: sector.id,
        label: sector.transitionLabel,
        subtitle: sector.transitionSub,
        imageUrl: sector.imageUrl,
      });
    },
    [onSelectSector]
  );

  return (
    <section
      id="studio-sectors"
      ref={sectionRef}
      data-testid="studio-sectors-rail"
      data-theme-ocean="true"
      className="relative z-20 w-full scroll-mt-0 bg-gradient-to-br from-[#061A2E] via-[#052E52] to-[#024B7D] text-[#F8FAFC]"
    >
      <div
        ref={pinWrapRef}
        className="relative flex min-h-[82vh] w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#061A2E] via-[#052E52] to-[#024B7D] md:h-screen"
      >
        {/* Subtle full-rail atmospheric diagonal ocean light ray */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            backgroundImage:
              'linear-gradient(125deg, transparent 36%, rgba(125, 211, 252, 0.12) 49%, rgba(186, 230, 253, 0.06) 51%, transparent 64%)',
          }}
        />

        {/* Subtle full-rail atmospheric image echo behind hovered column */}
        <AnimatePresence>
          {activeSector && !failedImages[activeSector.id] && (
            <motion.div
              key={`ambient-${activeSector.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 will-change-[opacity]"
            >
              <img
                src={activeSector.imageUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full scale-105 object-cover blur-md transform-gpu"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Header Bar Matching Unfable Minimal Hairline Grammar on Ocean Navy */}
        <div className="relative z-10 flex items-center justify-between border-b border-[#BAE6FD]/20 px-5 py-5 sm:px-10 sm:py-6">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-4xl">
              {copy.kicker}
            </h2>
          </div>

          <span className="hidden font-mono-tech text-xs font-medium tracking-wide text-[#BAE6FD]/78 md:inline-block">
            {copy.scrollHint}
          </span>
          <span className="font-mono-tech text-xs font-medium tracking-wide text-[#BAE6FD]/78 md:hidden">
            {copy.swipeHint}
          </span>
        </div>

        {/* Horizontal Scroll Track (GSAP pinned on Desktop, natural snap-scroll on Mobile) */}
        <div className="no-scrollbar relative z-10 flex flex-1 items-stretch overflow-x-auto snap-x snap-mandatory md:overflow-hidden">
          <div
            ref={trackRef}
            className="flex h-full w-max flex-row items-stretch will-change-transform"
          >
            {sectors.map((sector) => {
              const Icon = sector.icon;
              const isActive = hoveredId === sector.id;
              const hasFailed = Boolean(failedImages[sector.id]);

              return (
                <button
                  key={sector.id}
                  type="button"
                  data-testid={`sector-card-${sector.id}`}
                  onMouseEnter={() => {
                    audioEngine.playHover();
                    setHoveredId(sector.id);
                  }}
                  onMouseMove={(e) => handlePointerMove(sector.id, e)}
                  onMouseLeave={() => handlePointerLeave(sector.id)}
                  onFocus={() => setHoveredId(sector.id)}
                  onBlur={() => handlePointerLeave(sector.id)}
                  onClick={() => handleActivate(sector)}
                  className="group relative flex h-[66vh] min-h-[430px] w-[84vw] shrink-0 snap-center flex-col justify-between overflow-hidden border-r border-[#BAE6FD]/18 bg-transparent p-6 text-left outline-none transition-colors hover:bg-[#024B7D]/20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#38BDF8] sm:w-[60vw] sm:p-8 md:h-full md:w-[34vw] md:min-w-[360px] md:max-w-[540px] lg:p-10"
                >
                  {/* Hover Image Reveal Layer with smooth scale & GSAP quickTo parallax */}
                  <div
                    ref={(el) => {
                      panelImgRefs.current[sector.id] = el;
                    }}
                    data-testid={`sector-img-wrap-${sector.id}`}
                    className={`pointer-events-none absolute inset-[-24px] z-0 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? 'opacity-100' : 'opacity-22 md:opacity-0'
                    }`}
                  >
                    {!hasFailed ? (
                      <>
                        <img
                          src={sector.imageUrl}
                          alt={sector.title}
                          data-testid={`sector-img-${sector.id}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [sector.id]: true }))
                          }
                          className={`h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isActive ? 'scale-100' : 'scale-105'
                          }`}
                        />
                        {/* Deep ocean navy tint glaze harmonizes obsidian renders cleanly into the ocean theme */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[#024B7D]/45 mix-blend-screen"
                        />
                      </>
                    ) : (
                      <div
                        className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${sector.fallbackGradient}`}
                      >
                        <Icon className="h-24 w-24 text-[#BAE6FD]/20" />
                      </div>
                    )}
                  </div>

                  {/* Subtle diagonal ocean-blue light hairline echoing unfable.studio */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-500 ${
                      isActive ? 'opacity-85' : 'opacity-15'
                    }`}
                    style={{
                      backgroundImage:
                        'linear-gradient(135deg, transparent 49.4%, rgba(186, 230, 253, 0.34) 50%, transparent 50.6%)',
                    }}
                  />

                  {/* Measured ocean-navy bottom contrast scrim so giant white display type always clears WCAG AAA */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#061A2E]/94 via-[#052E52]/36 to-[#061A2E]/48"
                  />

                  {/* Top Row: Quiet Editorial Index + Open Affordance Arrow */}
                  <div className="relative z-10 flex w-full items-center justify-between">
                    <span className="font-mono-tech text-xs font-medium tracking-wider text-[#BAE6FD]/70 transition-colors group-hover:text-[#F8FAFC]">
                      {sector.index}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono-tech text-xs text-[#BAE6FD] transition-all duration-300 ${
                        isActive
                          ? 'translate-x-0 translate-y-0 opacity-100'
                          : '-translate-x-1 translate-y-1 opacity-0 md:opacity-0'
                      }`}
                    >
                      <span>{copy.openLabel}</span>
                      <ArrowUpRight className="h-4 w-4 text-[#F8FAFC]" />
                    </span>
                  </div>

                  {/* Bottom-Left Giant Unfable-Style Title & Single-Line Subtitle */}
                  <div className="relative z-10 mt-auto">
                    <div className="font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-medium leading-[1.04] tracking-tight text-[#F8FAFC] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5">
                      {sector.title}
                    </div>
                    <p
                      className={`mt-2.5 max-w-[30ch] text-sm leading-snug text-[#E0F2FE]/80 transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isActive
                          ? 'translate-y-0 opacity-100'
                          : 'translate-y-1.5 opacity-85 md:opacity-55'
                      }`}
                    >
                      {sector.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline bottom edge */}
        <div aria-hidden="true" className="relative z-10 h-px w-full bg-[#BAE6FD]/20" />
      </div>
    </section>
  );
}
