import { getCopy } from '../../data/i18n';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { KineticHeading } from '../motion/KineticHeading';
import { HeroWebGLCanvas } from '../webgl/HeroWebGLCanvas';

export function HeroSection() {
  const locale = usePortfolioStore((s) => s.locale);
  const copy = getCopy(locale).hero;

  return (
    <section
      id="hero"
      className="relative z-10 bg-transparent px-6 pb-16 pt-10 md:pt-16"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left: Oversized sculptural kinetic display typography */}
        <div className="lg:col-span-6">
          <div className="mb-5 font-mono-tech text-base font-semibold text-[#0284C7]">
            01. {copy.role}
          </div>

          <KineticHeading
            as="h1"
            text={copy.headline}
            immediate
            className="font-display text-6xl font-bold leading-[0.94] tracking-tight text-[#0A2540] text-balance sm:text-7xl xl:text-[104px]"
          />

          <p className="mt-8 max-w-xl text-xl leading-relaxed text-[#335470] sm:text-2xl">
            {copy.subcopy}
          </p>
        </div>

        {/* Right: Alpha-pure Interactive 3-Layer Satellite Earth + Vietnam Flag + Rellax Depth */}
        <div className="rellax-layer lg:col-span-6" data-rellax-speed="1">
          <HeroWebGLCanvas />
        </div>
      </div>

      {/* Clean open 4-column proof strip directly over the ocean canvas */}
      <div className="mx-auto mt-16 grid w-full max-w-[1360px] grid-cols-2 border-t border-[#0A2540]/12 pt-8 md:grid-cols-4">
        {copy.stats.map((stat, idx) => (
          <div
            key={stat.label}
            className={`py-2 ${idx > 0 ? 'md:border-l md:border-[#0A2540]/12 md:pl-8' : ''}`}
          >
            <div className="font-mono-tech text-4xl font-bold text-[#0284C7] sm:text-5xl">
              {stat.value}
            </div>
            <div className="mt-1.5 text-base font-medium text-[#335470] sm:text-lg">
              {stat.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
