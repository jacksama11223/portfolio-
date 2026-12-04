import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Columns2, ExternalLink, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import Tilt from 'react-parallax-tilt';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';
import { KineticHeading } from '../motion/KineticHeading';
import { LiquidShaderImage } from '../webgl/LiquidShaderImage';

gsap.registerPlugin(ScrollTrigger);

interface ProjectsSectionProps {
  projects: PortfolioProject[];
  onOpenProject: (project: PortfolioProject) => void;
}

const TECH_FILTERS = ['All', 'React', 'Three.js', 'GSAP', 'TypeScript', 'Tailwind'];

export function ProjectsSection({ projects, onOpenProject }: ProjectsSectionProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const activeTechFilter = usePortfolioStore((s) => s.activeTechFilter);
  const setActiveTechFilter = usePortfolioStore((s) => s.setActiveTechFilter);
  const highlightedProjectId = usePortfolioStore((s) => s.highlightedProjectId);
  const setSelectedComparisonId = usePortfolioStore((s) => s.setSelectedComparisonId);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  const sectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const copy = getCopy(locale).projects;
  const disableTilt =
    performanceMode === 'lite' || (performanceMode === 'auto' && detectedLowFps);

  const handleJumpToComparison = (project: PortfolioProject) => {
    const map: Record<string, string> = {
      'duc-english': 'cmp-duc-english',
      'treasury-flow': 'cmp-fintech',
      'maison-aura': 'cmp-luxury',
      'motionflow-studio': 'cmp-motion',
      'lan-rung-sanctuary': 'cmp-resort',
      'morphic-studio': 'cmp-morphic',
    };
    const targetId = map[project.id] || (project.liveUrl ? 'cmp-duc-english' : 'cmp-fintech');
    setSelectedComparisonId(targetId);
    document.getElementById('comparison-lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  const filtered = projects.filter((project) => {
    if (activeTechFilter === 'All') return true;
    return project.techStack.some((t) =>
      t.toLowerCase().includes(activeTechFilter.toLowerCase())
    );
  });

  // React-safe GSAP ScrollTrigger scrub progress paired with CSS lg:sticky pinning
  useEffect(() => {
    const section = sectionRef.current;
    const bar = progressBarRef.current;
    if (!section || !bar) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top 96px',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          bar.style.transform = `scaleX(${Math.max(0.08, self.progress)})`;
        },
      });
    }, section);

    return () => ctx.revert();
  }, [filtered.length]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="relative z-10 bg-transparent px-6 py-24 sm:py-28"
    >
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Left Sticky Editorial Intro & Filters */}
        <div className="lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-24">
            <p className="font-mono-tech text-base font-semibold text-[#0284C7]">
              02. {copy.kicker}
            </p>
            <KineticHeading
              as="h2"
              text={copy.title}
              className="font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#0A2540] text-balance sm:text-6xl lg:text-7xl"
            />
            <p className="text-lg leading-relaxed text-[#335470]">
              {locale === 'vi'
                ? 'Chọn công nghệ hoặc bấm vào từng dự án để xem live WebGL & case study chi tiết.'
                : 'Filter by technology or click any flagship card to inspect live WebGL builds.'}
            </p>

            <div className="h-1 w-full overflow-hidden rounded-full bg-[#0A2540]/12">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#0284C7]"
                style={{ transform: 'scaleX(0.08)' }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {TECH_FILTERS.map((tech) => {
                const active = activeTechFilter === tech;
                return (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setActiveTechFilter(tech);
                    }}
                    className={`rounded-lg px-4 py-2 text-base font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0284C7] text-white font-semibold'
                        : 'border border-[#0A2540]/18 text-[#0A2540] hover:border-[#0284C7]'
                    }`}
                  >
                    {tech === 'All' ? copy.allFilter : tech}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Scrolling Showcase Gallery with Permanently Visible Previews + OGL Liquid Wave */}
        <div className="lg:col-span-8">
          <div className="divide-y divide-[#0A2540]/12">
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
                  className={`group cursor-pointer py-10 transition-colors first:pt-0 ${
                    isHighlighted
                      ? 'my-4 rounded-2xl bg-[#E0F2FE]/55 px-6 ring-2 ring-[#0284C7]'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 text-base text-[#335470]">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-editorial text-3xl font-semibold italic text-[#0284C7]">
                        {num}
                      </span>
                      <span className="font-medium text-[#0A2540]">{category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tech">{project.year}</span>
                    </div>

                    {isHighlighted && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7]">
                        <Sparkles className="h-4 w-4" />
                        <span>{locale === 'vi' ? 'Điểm mốc Địa cầu' : 'Earth Focus'}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0A2540] transition-colors group-hover:text-[#0284C7] sm:text-5xl">
                    {title}
                  </h3>

                  <div className="mt-6">
                    <Tilt
                      tiltEnable={!disableTilt}
                      tiltMaxAngleX={4}
                      tiltMaxAngleY={4}
                      transitionSpeed={900}
                      className={`relative overflow-hidden rounded-2xl border border-[#0A2540]/14 bg-transparent ${
                        project.liveUrl ? 'aspect-[1200/630]' : 'aspect-[16/9]'
                      }`}
                    >
                      <LiquidShaderImage
                        src={project.coverImage}
                        alt={title}
                        className="h-full w-full"
                      />
                    </Tilt>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-base">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold text-[#0284C7]">{project.clientName}</span>
                      <span aria-hidden="true" className="text-[#0A2540]/30">·</span>
                      <span className="font-mono-tech font-semibold text-[#0A2540]">
                        {project.lighthouseScore}/100 · {project.fpsTarget} FPS
                      </span>
                      <span aria-hidden="true" className="text-[#0A2540]/30">·</span>
                      <span className="font-mono-tech font-medium text-[#335470]">
                        {project.techStack.slice(0, 3).join(' · ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioEngine.playClick();
                          handleJumpToComparison(project);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0284C7]/35 bg-[#E0F2FE]/80 px-3 py-1.5 text-xs font-semibold text-[#0284C7] hover:bg-[#0284C7] hover:text-white transition-colors whitespace-nowrap shrink-0"
                        title={locale === 'vi' ? 'Cuộn xem so sánh Figma ↔ Web thật' : 'Compare Figma spec with live web'}
                      >
                        <Columns2 className="h-3.5 w-3.5" />
                        <span>{copy.compareFigmaBtn}</span>
                      </button>

                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono-tech text-sm font-semibold text-[#0A2540] hover:text-[#0284C7]"
                        >
                          <span>{project.liveUrl.replace(/^https?:\/\//, '')}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] group-hover:text-[#0369A1]">
                        <span>{copy.inspectBtn}</span>
                        <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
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
