import { animate, svg } from 'animejs';
import { Briefcase, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import Typed from 'typed.js';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { InteractiveCVSection } from '../cv/InteractiveCVSection';
import { KineticHeading } from '../motion/KineticHeading';
import { ScrambleText } from '../motion/ScrambleText';
import { SplittingText } from '../motion/SplittingText';
import { CursorReactiveType } from '../webgl/CursorReactiveType';
import { HeroWebGLCanvas } from '../webgl/HeroWebGLCanvas';

export function HeroSection() {
  const locale = usePortfolioStore((s) => s.locale);
  const setRecruiterModalOpen = usePortfolioStore((s) => s.setRecruiterModalOpen);
  const setCommandPaletteOpen = usePortfolioStore((s) => s.setCommandPaletteOpen);
  const copy = getCopy(locale).hero;

  const [fboReady, setFboReady] = useState(false);
  const typedElRef = useRef<HTMLSpanElement>(null);
  const hairlinePathRef = useRef<SVGPathElement>(null);
  const statValueRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const { ref: statsRef, inView: statsInView } = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  // Typed.js animated role/slogan line directly above main Hero H1
  useEffect(() => {
    const el = typedElRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = copy.role;
      return;
    }

    const typed = new Typed(el, {
      strings: copy.typedRoles,
      typeSpeed: 42,
      backSpeed: 24,
      backDelay: 2200,
      startDelay: 120,
      loop: true,
      smartBackspace: true,
      showCursor: true,
      cursorChar: '_',
    });

    return () => {
      typed.destroy();
    };
  }, [copy.role, copy.typedRoles]);

  // Anime.js v5 vector hairline stroke + zero-re-render DOM count-up
  useEffect(() => {
    if (!statsInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const anims: Array<{ revert?: () => void }> = [];

    if (hairlinePathRef.current) {
      const drawAnim = animate(svg.createDrawable(hairlinePathRef.current), {
        draw: ['0 0', '0 1'],
        duration: 950,
        ease: 'outCubic',
      });
      anims.push(drawAnim);
    }

    const targets = [
      { idx: 0, target: 99.4, format: (v: number) => `${v.toFixed(1)}%` },
      { idx: 1, target: 60, format: (v: number) => `${Math.round(v)} FPS` },
      { idx: 3, target: 100, format: (v: number) => `${Math.round(v)}/100` },
    ];

    targets.forEach(({ idx, target, format }) => {
      const node = statValueRefs.current[idx];
      if (!node) return;
      const state = { val: 0 };
      const countAnim = animate(state, {
        val: target,
        duration: 850,
        ease: 'outExpo',
        onUpdate: () => {
          node.textContent = format(state.val);
        },
        onComplete: () => {
          node.textContent = copy.stats[idx]?.value ?? format(target);
        },
      });
      anims.push(countAnim);
    });

    return () => {
      anims.forEach((a) => a.revert?.());
    };
  }, [statsInView, copy.stats]);

  return (
    <section
      id="hero"
      className="relative z-10 bg-transparent px-4 pb-10 pt-5 sm:px-6 sm:pb-16 sm:pt-10 md:pt-16"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-5 sm:gap-10 lg:grid-cols-12">
        {/* Left: FBO Shader Reactive Headline + WCAG AAA Editorial Typography */}
        <div className="lg:col-span-6">
          <div
            data-testid="hero-typed-role"
            className="mb-2 flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[#991E0D] sm:mb-5 sm:text-base"
          >
            <span>01.</span>
            <span ref={typedElRef}>{copy.role}</span>
          </div>

          <div className="relative">
            <KineticHeading
              as="h1"
              text={copy.headline}
              immediate
              className={`font-display text-4xl font-bold leading-[0.98] tracking-tight text-[#061A2E] text-balance transition-opacity duration-300 sm:text-6xl lg:text-7xl xl:text-[100px] ${
                fboReady ? 'pointer-events-none select-none opacity-0' : 'opacity-100'
              }`}
            />
            <CursorReactiveType
              text={copy.headline}
              accentWord={locale === 'vi' ? 'tưởng' : 'idea'}
              onReadyChange={setFboReady}
            />
          </div>

          <SplittingText
            text={copy.subcopy}
            immediate
            className="mt-3 max-w-xl text-sm leading-relaxed text-[#183D5D] sm:mt-8 sm:text-xl lg:text-2xl"
          />

          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
            <button
              type="button"
              data-testid="open-recruiter-modal-btn"
              onClick={() => {
                audioEngine.playClick();
                setRecruiterModalOpen(true);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#025891] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#014675] whitespace-nowrap shrink-0 sm:px-5 sm:text-base"
            >
              <Briefcase className="h-4 w-4 shrink-0" />
              <span>{copy.recruiterBtn}</span>
            </button>

            <button
              type="button"
              data-testid="open-command-palette-btn"
              onClick={() => {
                audioEngine.playClick();
                setCommandPaletteOpen(true);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#061A2E]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#061A2E] transition-colors hover:border-[#025891] hover:text-[#024B7D] whitespace-nowrap shrink-0 sm:text-base"
            >
              <Search className="h-4 w-4 shrink-0 text-[#025891]" />
              <span>{copy.searchBtn}</span>
            </button>
          </div>
        </div>

        {/* Right: Alpha-pure Interactive 3-Layer Satellite Earth + Vietnam Flag */}
        <div className="lg:col-span-6">
          <HeroWebGLCanvas />
        </div>
      </div>

      {/* Anime.js SVG hairline + Clean open 4-column proof strip directly over the ocean canvas */}
      <div ref={statsRef} className="mx-auto mt-8 w-full max-w-[1360px] sm:mt-16">
        <svg
          aria-hidden="true"
          viewBox="0 0 1360 4"
          preserveAspectRatio="none"
          className="mb-4 h-1 w-full overflow-visible sm:mb-7"
        >
          <path
            ref={hairlinePathRef}
            d="M 0 2 L 1360 2"
            fill="none"
            stroke="rgba(2, 88, 145, 0.4)"
            strokeWidth="2"
          />
        </svg>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-2 md:grid-cols-4">
          {copy.stats.map((stat, idx) => (
            <div
              key={stat.label}
              className={`py-1.5 sm:py-2 ${
                idx > 0 ? 'md:border-l md:border-[#061A2E]/16 md:pl-8' : ''
              }`}
            >
              <div className="font-mono-tech text-2xl font-bold text-[#024B7D] sm:text-4xl lg:text-5xl">
                <span
                  ref={(el) => {
                    statValueRefs.current[idx] = el;
                  }}
                >
                  <ScrambleText text={stat.value} />
                </span>
              </div>
              <div className="mt-1 text-xs font-medium text-[#183D5D] sm:mt-1.5 sm:text-base lg:text-lg">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Candidate CV directly under the 3D Globe & Hero Proof Strip */}
      <InteractiveCVSection embeddedInHero />
    </section>
  );
}
