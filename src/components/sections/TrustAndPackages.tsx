import { animate, svg } from 'animejs';
import { ArrowRight, Check, Code2, Cpu, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useInView } from 'react-intersection-observer';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { cn } from '../../lib/cn';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { BlurReveal } from '../motion/BlurReveal';
import { KineticHeading } from '../motion/KineticHeading';
import { ScrambleText } from '../motion/ScrambleText';
import { SplittingText } from '../motion/SplittingText';

export function TrustAndPackages() {
  const locale = usePortfolioStore((s) => s.locale);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);
  const highlightedTestimonialIndex = usePortfolioStore(
    (s) => s.highlightedTestimonialIndex
  );
  const copy = getCopy(locale);

  const timelinePathRef = useRef<SVGPathElement>(null);
  const skillLevelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const { ref: skillsSectionRef, inView: skillsInView } = useInView({
    triggerOnce: true,
    threshold: 0.14,
  });

  useEffect(() => {
    if (!skillsInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      copy.process.skills.columns.forEach((col, cIdx) => {
        col.items.forEach((item, iIdx) => {
          const el = skillLevelRefs.current[`${cIdx}-${iIdx}`];
          if (el) el.textContent = `${item.level}%`;
        });
      });
      return;
    }

    const anims: Array<{ revert?: () => void }> = [];

    if (timelinePathRef.current) {
      const pathAnim = animate(svg.createDrawable(timelinePathRef.current), {
        draw: ['0 0', '0 1'],
        duration: 1050,
        ease: 'outCubic',
      });
      anims.push(pathAnim);
    }

    copy.process.skills.columns.forEach((col, cIdx) => {
      col.items.forEach((item, iIdx) => {
        const key = `${cIdx}-${iIdx}`;
        const el = skillLevelRefs.current[key];
        if (!el) return;
        const obj = { val: 0 };
        const numAnim = animate(obj, {
          val: item.level,
          duration: 850,
          delay: (cIdx * 3 + iIdx) * 70,
          ease: 'outExpo',
          onUpdate: () => {
            el.textContent = `${Math.round(obj.val)}%`;
          },
          onComplete: () => {
            el.textContent = `${item.level}%`;
          },
        });
        anims.push(numAnim);
      });
    });

    return () => {
      anims.forEach((a) => a.revert?.());
    };
  }, [skillsInView, copy.process.skills.columns]);

  const handleSelectPackage = (pkgName: string) => {
    audioEngine.playClick();
    setPrefilledQuote({ projectTitle: pkgName });
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section
        id="process"
        className="relative z-10 bg-transparent px-4 py-12 sm:px-6 sm:py-24 lg:py-28"
      >
        <div className="mx-auto max-w-[1360px]">
          <div className="grid grid-cols-1 items-start gap-6 sm:gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-base">
                04. {copy.process.kicker}
              </p>
              <KineticHeading
                as="h2"
                text={copy.process.title}
                className="mt-1.5 font-display text-3xl font-bold leading-[1.0] tracking-tight text-[#0A2540] text-balance sm:mt-2 sm:text-6xl"
              />
              <BlurReveal
                aos
                className="rellax-layer mt-4 overflow-hidden rounded-xl border border-[#0A2540]/12 sm:mt-8 sm:rounded-2xl"
              >
                <div data-rellax-speed="-0.6">
                  <img
                    src="/src/assets/images/jackdev_studio_desk_1796313413992.jpg"
                    alt="JackDEV Studio Workspace"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </BlurReveal>
            </div>

            <div className="grid grid-cols-1 border-t border-[#0A2540]/12 sm:grid-cols-2 lg:col-span-7">
              {copy.process.steps.map((step, idx) => (
                <BlurReveal
                  key={step.day}
                  aos
                  delayMs={idx * 70}
                  className={cn(
                    'border-b border-[#0A2540]/12 p-4 sm:p-8',
                    idx % 2 === 1 ? 'sm:border-l sm:border-[#0A2540]/12' : ''
                  )}
                >
                  <div className="font-mono-tech text-xs font-bold text-[#0284C7] sm:text-base">
                    {step.day}
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-[#0A2540] sm:mt-3 sm:text-2xl lg:text-3xl">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#335470] sm:mt-3 sm:text-lg">
                    {step.desc}
                  </p>
                </BlurReveal>
              ))}
            </div>
          </div>

          {/* Upgraded Frontend & 3D Skills Matrix inside Process Section */}
          <div
            ref={skillsSectionRef}
            data-testid="process-skills-matrix"
            className="mt-10 border-t border-[#0A2540]/12 pt-8 sm:mt-16 sm:pt-14"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 1360 12"
              preserveAspectRatio="none"
              className="mb-5 h-3 w-full overflow-visible sm:mb-7"
            >
              <path
                ref={timelinePathRef}
                d="M 0 6 C 340 2, 680 10, 1020 5 C 1190 2, 1280 6, 1360 6"
                fill="none"
                stroke="#0284C7"
                strokeOpacity="0.4"
                strokeWidth="2"
              />
            </svg>

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-sm">
                  {copy.process.skills.kicker}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0A2540] sm:text-4xl">
                  {copy.process.skills.title}
                </h3>
              </div>
              <SplittingText
                text={copy.process.skills.subtitle}
                className="max-w-xl text-xs leading-relaxed text-[#335470] sm:text-base"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-9 sm:gap-7 lg:grid-cols-2">
              {copy.process.skills.columns.map((col, cIdx) => (
                <BlurReveal
                  key={col.group}
                  aos
                  delayMs={cIdx * 90}
                  testId={`skill-group-${cIdx}`}
                  className="rounded-xl border border-[#0A2540]/14 isolate bg-[#E8F6FE]/72 backdrop-blur-[4px] p-4 shadow-sm md:bg-[#E8F6FE]/50 md:backdrop-blur-sm sm:rounded-2xl sm:p-7"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[#0A2540]/10 pb-3 sm:pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0284C7]/12 text-[#0284C7] sm:h-9 sm:w-9">
                        {cIdx === 0 ? (
                          <Code2 className="h-4 w-4 sm:h-5 sm:w-5" />
                        ) : (
                          <Cpu className="h-4 w-4 sm:h-5 sm:w-5" />
                        )}
                      </span>
                      <span className="font-display text-base font-bold text-[#0A2540] sm:text-xl">
                        {col.group}
                      </span>
                    </div>
                    <span className="animate__animated animate__fadeIn rounded-md bg-[#E0F2FE] px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[#0284C7] sm:text-xs">
                      {col.badge}
                    </span>
                  </div>

                  <div className="mt-4 space-y-4 sm:mt-5 sm:space-y-5">
                    {col.items.map((item, iIdx) => (
                      <div key={item.name}>
                        <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                          <span className="font-semibold text-[#0A2540]">{item.name}</span>
                          <span className="font-mono-tech font-bold text-[#0284C7]">
                            <span
                              ref={(el) => {
                                skillLevelRefs.current[`${cIdx}-${iIdx}`] = el;
                              }}
                            >
                              <ScrambleText text={`${item.level}%`} />
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0A2540]/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#22D3EE] transition-[width] duration-700 ease-out"
                            style={{ width: `${skillsInView ? item.level : 0}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#335470] sm:text-sm">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </BlurReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        id="testimonials"
        className="relative z-10 bg-transparent px-4 py-12 sm:px-6 sm:py-24 lg:py-28"
      >
        <div className="mx-auto max-w-[1360px]">
          <p className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-base">
            05. {copy.testimonials.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.testimonials.title}
            className="mt-1.5 font-display text-3xl font-bold leading-[1.0] tracking-tight text-[#0A2540] text-balance sm:mt-2 sm:text-6xl lg:text-7xl"
          />

          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-12 sm:gap-8 md:grid-cols-3">
            {copy.testimonials.items.map((item, idx) => {
              const isIlluminated = highlightedTestimonialIndex === idx;
              return (
                <BlurReveal key={item.name} aos delayMs={idx * 80} className="h-full">
                  <blockquote
                    className={cn(
                      'flex h-full flex-col justify-between rounded-xl border p-5 transition-all sm:rounded-2xl sm:p-8 isolate backdrop-blur-[4px] md:backdrop-blur-sm',
                      isIlluminated
                        ? 'border-[#0284C7] bg-[#E8F6FE]/86 shadow-lg ring-2 ring-[#0284C7] md:bg-[#E8F6FE]/85'
                        : 'border-[#0A2540]/14 bg-[#E8F6FE]/72 md:bg-[#E8F6FE]/45'
                    )}
                  >
                    <div>
                      {isIlluminated && (
                        <div className="animate__animated animate__pulse animate__infinite animate__slow mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] sm:mb-3 sm:text-base">
                          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span>
                            {locale === 'vi' ? 'Khu vực đang chọn' : 'Active Region'}
                          </span>
                        </div>
                      )}
                      <p className="font-editorial text-base leading-relaxed text-[#0A2540] sm:text-2xl lg:text-[26px]">
                        “{item.quote}”
                      </p>
                    </div>
                    <footer className="mt-4 border-t border-[#0A2540]/12 pt-3.5 sm:mt-8 sm:pt-5">
                      <div className="font-display text-base font-bold text-[#0A2540] sm:text-lg">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-xs text-[#335470] sm:mt-1 sm:text-base">{item.role}</div>
                      <div className="mt-1.5 font-mono-tech text-xs font-semibold text-[#0284C7] sm:mt-2 sm:text-base">
                        <ScrambleText text={item.outcome} />
                      </div>
                    </footer>
                  </blockquote>
                </BlurReveal>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="packages"
        className="relative z-10 bg-transparent px-4 py-12 sm:px-6 sm:py-24 lg:py-28"
      >
        <div className="mx-auto max-w-[1360px]">
          <p className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-base">
            06. {copy.packages.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.packages.title}
            className="mt-1.5 font-display text-3xl font-bold leading-[1.0] tracking-tight text-[#0A2540] text-balance sm:mt-2 sm:text-6xl lg:text-7xl"
          />

          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-12 sm:gap-8 lg:grid-cols-3">
            {copy.packages.items.map((pkg, idx) => (
              <BlurReveal key={pkg.name} aos delayMs={idx * 80} className="h-full">
                <div
                  className={cn(
                    'flex h-full flex-col justify-between rounded-xl border p-5 sm:rounded-2xl sm:p-8 isolate backdrop-blur-[4px] md:backdrop-blur-sm',
                    idx === 1
                      ? 'border-[#0284C7] bg-[#E8F6FE]/86 shadow-sm md:bg-[#E8F6FE]/80'
                      : 'border-[#0A2540]/14 bg-[#E8F6FE]/72 md:bg-[#E8F6FE]/45'
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-base">
                        {pkg.timeline}
                      </div>
                      {idx === 1 && (
                        <span className="animate__animated animate__pulse animate__infinite animate__slow rounded-md bg-[#0284C7]/12 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#0284C7]">
                          {locale === 'vi' ? 'Nổi bật' : 'Flagship'}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-[#0A2540] sm:mt-3 sm:text-2xl lg:text-3xl">
                      {pkg.name}
                    </h3>
                    <div className="mt-1.5 font-mono-tech text-xl font-bold text-[#0284C7] sm:mt-2 sm:text-2xl">
                      <ScrambleText text={pkg.price} />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#335470] sm:mt-3 sm:text-lg">
                      {pkg.desc}
                    </p>
                    <ul className="mt-4 space-y-2 border-t border-[#0A2540]/12 pt-3.5 text-sm text-[#0A2540] sm:mt-6 sm:space-y-3 sm:pt-5 sm:text-lg">
                      {pkg.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 sm:gap-2.5">
                          <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#0284C7] sm:mt-1.5 sm:h-4 sm:w-4" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPackage(pkg.name)}
                    className={cn(
                      'mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors sm:mt-8 sm:px-5 sm:py-3.5 sm:text-lg',
                      idx === 1
                        ? 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
                        : 'border border-[#0A2540]/20 bg-transparent text-[#0A2540] hover:border-[#0284C7] hover:text-[#0284C7]'
                    )}
                  >
                    <ScrambleText text={locale === 'vi' ? 'Chọn gói' : 'Select'} />
                    <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
              </BlurReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
