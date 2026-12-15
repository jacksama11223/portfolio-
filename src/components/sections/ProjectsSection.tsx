import { useAutoAnimate } from '@formkit/auto-animate/react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Binary, Columns2, ExternalLink, Sparkles, Waves } from 'lucide-react';
import { useRef, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { cn } from '../../lib/cn';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';
import { BlurReveal } from '../motion/BlurReveal';
import { KineticHeading } from '../motion/KineticHeading';
import { ScrambleText } from '../motion/ScrambleText';
import { SplittingText } from '../motion/SplittingText';
import { LiquidShaderImage, type ProjectShaderMode } from '../webgl/LiquidShaderImage';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ProjectsSectionProps {
  projects: PortfolioProject[];
  onOpenProject: (project: PortfolioProject) => void;
}

const TECH_FILTERS = ['All', 'React', 'TypeScript', 'Tailwind', 'Game', 'PWA'];

export function ProjectsSection({ projects, onOpenProject }: ProjectsSectionProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const activeTechFilter = usePortfolioStore((s) => s.activeTechFilter);
  const setActiveTechFilter = usePortfolioStore((s) => s.setActiveTechFilter);
  const highlightedProjectId = usePortfolioStore((s) => s.highlightedProjectId);
  const setSelectedComparisonId = usePortfolioStore((s) => s.setSelectedComparisonId);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  const [shaderMode, setShaderMode] = useState<ProjectShaderMode>('wave');
  const sectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [projectListRef] = useAutoAnimate<HTMLDivElement>({
    duration: 360,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  });

  const copy = getCopy(locale).projects;
  const disableTilt =
    performanceMode === 'lite' || (performanceMode === 'auto' && detectedLowFps);

  const handleJumpToComparison = (project: PortfolioProject) => {
    const map: Record<string, string> = {
      'hau-tan-the': 'cmp-hau-tan-the',
      'duc-english': 'cmp-duc-english',
    };
    const targetId = map[project.id] || 'cmp-hau-tan-the';
    setSelectedComparisonId(targetId);
    document.getElementById('comparison-lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  const filtered = projects.filter((project) => {
    if (activeTechFilter === 'All') return true;
    return project.techStack.some((t) =>
      t.toLowerCase().includes(activeTechFilter.toLowerCase())
    );
  });

  useGSAP(
    () => {
      const section = sectionRef.current;
      const bar = progressBarRef.current;
      if (!section || !bar) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 96px',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            bar.style.transform = `scaleX(${Math.max(0.08, self.progress)})`;
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [filtered.length] }
  );

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="relative z-10 bg-transparent px-4 py-12 sm:px-6 sm:py-24 lg:py-28"
    >
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-6 sm:gap-12 lg:grid-cols-12">
        {/* Left Sticky Editorial Intro, Shader Mode Toggle & Filters */}
        <div className="lg:col-span-4">
          <div className="space-y-3.5 sm:space-y-6 lg:sticky lg:top-24">
            <p className="font-mono-tech text-xs font-semibold text-[#991E0D] sm:text-base">
              02. {copy.kicker}
            </p>
            <KineticHeading
              as="h2"
              text={copy.title}
              className="font-display text-3xl font-bold leading-[1.0] tracking-tight text-[#061A2E] text-balance sm:text-6xl lg:text-7xl"
            />
            <SplittingText
              text={
                locale === 'vi'
                  ? 'Chọn chế độ shader Wave / ASCII hoặc lọc công nghệ để mở web live & case study.'
                  : 'Switch Wave / ASCII Liquid shader modes or filter tech to inspect live builds.'
              }
              className="text-sm leading-relaxed text-[#183D5D] sm:text-lg"
            />

            <div className="scroll-view-divider h-1 w-full overflow-hidden rounded-full bg-[#061A2E]/15">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#025891]"
                style={{ transform: 'scaleX(0.08)' }}
              />
            </div>

            {/* Dual Shader Mode Toggle: Wave | ASCII Liquid */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#061A2E]/18 bg-[#F3F9FE]/90 p-1">
              <button
                type="button"
                data-testid="shader-mode-wave"
                onClick={() => {
                  audioEngine.playClick();
                  setShaderMode('wave');
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm',
                  shaderMode === 'wave'
                    ? 'bg-[#025891] text-white'
                    : 'text-[#183D5D] hover:text-[#061A2E]'
                )}
              >
                <Waves className="h-3.5 w-3.5" />
                <span>Wave Shader</span>
              </button>
              <button
                type="button"
                data-testid="shader-mode-ascii"
                onClick={() => {
                  audioEngine.playClick();
                  setShaderMode('ascii');
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm',
                  shaderMode === 'ascii'
                    ? 'bg-[#025891] text-white'
                    : 'text-[#183D5D] hover:text-[#061A2E]'
                )}
              >
                <Binary className="h-3.5 w-3.5" />
                <span>ASCII Liquid</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:gap-2 sm:pt-2">
              {TECH_FILTERS.map((tech) => {
                const active = activeTechFilter === tech;
                return (
                  <button
                    key={tech}
                    type="button"
                    data-testid={`tech-filter-${tech.toLowerCase()}`}
                    onClick={() => {
                      audioEngine.playClick();
                      setActiveTechFilter(tech);
                    }}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:px-4 sm:py-2 sm:text-base',
                      active
                        ? 'bg-[#025891] text-white font-semibold'
                        : 'border border-[#061A2E]/22 text-[#061A2E] hover:border-[#025891]'
                    )}
                  >
                    {tech === 'All' ? copy.allFilter : tech}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Scrolling Showcase Gallery (AutoAnimate owns layout transitions, BlurReveal owns scroll entrance) */}
        <div className="lg:col-span-8">
          <div
            ref={projectListRef}
            data-testid="projects-auto-animate-list"
            className="divide-y divide-[#061A2E]/15"
          >
            {filtered.map((project, index) => {
              const title = locale === 'vi' ? project.titleVi : project.titleEn;
              const category = locale === 'vi' ? project.categoryVi : project.categoryEn;
              const num = String(index + 1).padStart(2, '0');
              const isHighlighted = highlightedProjectId === project.id;

              return (
                <article
                  id={`project-card-${project.id}`}
                  key={project.id}
                  onClick={() => onOpenProject(project)}
                  onMouseEnter={() => audioEngine.playHover()}
                  data-cursor="OPEN LIVE"
                  className={cn(
                    'group cursor-pointer py-6 transition-colors first:pt-0 sm:py-10',
                    isHighlighted
                      ? 'my-3 rounded-2xl bg-[#D7ECFC]/90 px-4 ring-2 ring-[#025891] sm:my-4 sm:px-6'
                      : ''
                  )}
                >
                  <BlurReveal>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#183D5D] sm:gap-3 sm:text-base">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <span className="font-editorial-variable text-xl font-semibold italic text-[#991E0D] sm:text-3xl">
                          {num}
                        </span>
                        <span className="font-semibold text-[#061A2E]">{category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tech">{project.year}</span>
                        {project.liveUrl && (
                          <span className="rounded bg-[#D7ECFC] px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#024B7D]">
                            {copy.liveBadge}
                          </span>
                        )}
                      </div>

                      {isHighlighted && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#024B7D]">
                          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span>{locale === 'vi' ? 'Điểm mốc Địa cầu' : 'Earth Focus'}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#061A2E] transition-colors group-hover:text-[#024B7D] sm:mt-3 sm:text-4xl lg:text-5xl">
                      {title}
                    </h3>
                  </BlurReveal>

                  <div className="mt-3 sm:mt-6">
                    <Tilt
                      tiltEnable={!disableTilt}
                      tiltMaxAngleX={4}
                      tiltMaxAngleY={4}
                      transitionSpeed={900}
                      className={cn(
                        'relative overflow-hidden rounded-xl border border-[#061A2E]/16 bg-transparent sm:rounded-2xl',
                        project.liveUrl ? 'aspect-[1200/630]' : 'aspect-[16/9]'
                      )}
                    >
                      <LiquidShaderImage
                        src={project.coverImage}
                        alt={title}
                        shaderMode={shaderMode}
                        className="h-full w-full"
                      />
                    </Tilt>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:mt-5 sm:gap-4 sm:text-base">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="font-semibold text-[#024B7D]">{project.clientName}</span>
                      <span aria-hidden="true" className="text-[#061A2E]/35">·</span>
                      <span className="font-mono-tech font-semibold text-[#061A2E]">
                        <ScrambleText text={`${project.lighthouseScore}/100 · ${project.fpsTarget} FPS`} />
                      </span>
                      <span aria-hidden="true" className="text-[#061A2E]/35">·</span>
                      <span className="font-mono-tech font-medium text-[#183D5D]">
                        {project.techStack.slice(0, 3).join(' · ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioEngine.playClick();
                          handleJumpToComparison(project);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#025891]/40 bg-[#D7ECFC]/95 px-2.5 py-1 text-xs font-semibold text-[#024B7D] hover:bg-[#025891] hover:text-white transition-colors whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3 sm:py-1.5"
                        title={locale === 'vi' ? 'Cuộn xem so sánh Figma ↔ Web thật' : 'Compare Figma spec with live web'}
                      >
                        <Columns2 className="h-3.5 w-3.5" />
                        <ScrambleText text={copy.compareFigmaBtn} />
                      </button>

                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono-tech text-xs font-semibold text-[#061A2E] hover:text-[#024B7D] sm:text-sm"
                        >
                          <span>{project.liveUrl.replace(/^https?:\/\//, '')}</span>
                          <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        </a>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold text-[#024B7D] group-hover:text-[#014675] sm:gap-1.5">
                        <ScrambleText text={copy.inspectBtn} />
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-5 sm:w-5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
