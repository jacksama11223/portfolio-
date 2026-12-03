import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import Tilt from 'react-parallax-tilt';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';
import { KineticHeading } from '../motion/KineticHeading';
import { CurtainsWaveImage, CurtainsWaveProvider } from '../webgl/CurtainsWaveGallery';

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
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  const sectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const copy = getCopy(locale).projects;
  const disableTilt =
    performanceMode === 'lite' || (performanceMode === 'auto' && detectedLowFps);

  const filtered = projects.filter((project) => {
    if (activeTechFilter === 'All') return true;
    return project.techStack.some((t) =>
      t.toLowerCase().includes(activeTechFilter.toLowerCase())
    );
  });

  // React-safe GSAP ScrollTrigger scrub progress paired with CSS lg:sticky pinning (never reparents React DOM nodes)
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

            {/* GSAP ScrollTrigger Scrub Progress Line */}
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#0A2540]/10">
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
                        : 'border border-[#0A2540]/15 text-[#0A2540] hover:border-[#0284C7]'
                    }`}
                  >
                    {tech === 'All' ? copy.allFilter : tech}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Scrolling Showcase Gallery with CurtainsJS Scroll-Velocity Wave & Parallax Tilt */}
        <div className="lg:col-span-8">
          <CurtainsWaveProvider>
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
                        ? 'my-4 rounded-2xl px-6 ring-2 ring-[#0284C7] bg-white/65'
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
                        className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-[#0A2540]/12"
                      >
                        <CurtainsWaveImage
                          src={project.coverImage}
                          alt={title}
                          className="h-full w-full"
                        />
                        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl bg-white/95 px-4 py-2.5 text-base shadow-sm">
                          <span className="font-semibold text-[#0284C7]">{project.clientName}</span>
                          <span className="font-mono-tech font-semibold text-[#0A2540]">
                            {project.lighthouseScore}/100 · {project.fpsTarget} FPS
                          </span>
                        </div>
                      </Tilt>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-base">
                      <span className="font-mono-tech font-medium text-[#335470]">
                        {project.techStack.slice(0, 3).join(' · ')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] group-hover:text-[#0369A1]">
                        <span>{copy.inspectBtn}</span>
                        <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </CurtainsWaveProvider>
        </div>
      </div>
    </section>
  );
}
