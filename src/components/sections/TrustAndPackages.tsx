import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { KineticHeading } from '../motion/KineticHeading';

export function TrustAndPackages() {
  const locale = usePortfolioStore((s) => s.locale);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);
  const highlightedTestimonialIndex = usePortfolioStore(
    (s) => s.highlightedTestimonialIndex
  );
  const copy = getCopy(locale);

  const handleSelectPackage = (pkgName: string) => {
    audioEngine.playClick();
    setPrefilledQuote({ projectTitle: pkgName });
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section
        id="process"
        className="relative z-10 bg-transparent px-6 py-24 sm:py-28"
      >
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono-tech text-base font-semibold text-[#0284C7]">
              04. {copy.process.kicker}
            </p>
            <KineticHeading
              as="h2"
              text={copy.process.title}
              className="mt-2 font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#0A2540] text-balance sm:text-6xl"
            />
            <div
              className="rellax-layer mt-8 overflow-hidden rounded-2xl border border-[#0A2540]/12"
              data-rellax-speed="-0.6"
            >
              <img
                src="/src/assets/images/jackdev_studio_desk_1796313413992.jpg"
                alt="JackDEV Studio Workspace"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 border-t border-[#0A2540]/12 sm:grid-cols-2 lg:col-span-7">
            {copy.process.steps.map((step, idx) => (
              <div
                key={step.day}
                className={`border-b border-[#0A2540]/12 p-8 ${
                  idx % 2 === 1 ? 'sm:border-l sm:border-[#0A2540]/12' : ''
                }`}
              >
                <div className="font-mono-tech text-base font-bold text-[#0284C7]">
                  {step.day}
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold text-[#0A2540] sm:text-3xl">
                  {step.title}
                </h3>
                <p className="mt-3 text-lg leading-relaxed text-[#335470]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="testimonials"
        className="relative z-10 bg-transparent px-6 py-24 sm:py-28"
      >
        <div className="mx-auto max-w-[1360px]">
          <p className="font-mono-tech text-base font-semibold text-[#0284C7]">
            05. {copy.testimonials.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.testimonials.title}
            className="mt-2 font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#0A2540] text-balance sm:text-6xl lg:text-7xl"
          />

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {copy.testimonials.items.map((item, idx) => {
              const isIlluminated = highlightedTestimonialIndex === idx;
              return (
                <blockquote
                  key={item.name}
                  className={`flex flex-col justify-between rounded-2xl border p-8 transition-all backdrop-blur-sm ${
                    isIlluminated
                      ? 'border-[#0284C7] bg-[#E8F6FE]/85 shadow-lg ring-2 ring-[#0284C7]'
                      : 'border-[#0A2540]/14 bg-[#E8F6FE]/45'
                  }`}
                >
                  <div>
                    {isIlluminated && (
                      <div className="mb-3 inline-flex items-center gap-1.5 text-base font-semibold text-[#0284C7]">
                        <Sparkles className="h-4 w-4" />
                        <span>
                          {locale === 'vi' ? 'Khu vực đang chọn' : 'Active Region'}
                        </span>
                      </div>
                    )}
                    <p className="font-editorial text-2xl leading-relaxed text-[#0A2540] sm:text-[26px]">
                      “{item.quote}”
                    </p>
                  </div>
                  <footer className="mt-8 border-t border-[#0A2540]/12 pt-5">
                    <div className="font-display text-lg font-bold text-[#0A2540]">
                      {item.name}
                    </div>
                    <div className="mt-1 text-base text-[#335470]">{item.role}</div>
                    <div className="mt-2 font-mono-tech text-base font-semibold text-[#0284C7]">
                      {item.outcome}
                    </div>
                  </footer>
                </blockquote>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="packages"
        className="relative z-10 bg-transparent px-6 py-24 sm:py-28"
      >
        <div className="mx-auto max-w-[1360px]">
          <p className="font-mono-tech text-base font-semibold text-[#0284C7]">
            06. {copy.packages.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.packages.title}
            className="mt-2 font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#0A2540] text-balance sm:text-6xl lg:text-7xl"
          />

          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-3">
            {copy.packages.items.map((pkg, idx) => (
              <div
                key={pkg.name}
                className={`flex flex-col justify-between rounded-2xl border p-8 backdrop-blur-sm ${
                  idx === 1
                    ? 'border-[#0284C7] bg-[#E8F6FE]/80 shadow-sm'
                    : 'border-[#0A2540]/14 bg-[#E8F6FE]/45'
                }`}
              >
                <div>
                  <div className="font-mono-tech text-base font-semibold text-[#0284C7]">
                    {pkg.timeline}
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-bold text-[#0A2540] sm:text-3xl">
                    {pkg.name}
                  </h3>
                  <div className="mt-2 font-mono-tech text-2xl font-bold text-[#0284C7]">
                    {pkg.price}
                  </div>
                  <p className="mt-3 text-lg leading-relaxed text-[#335470]">
                    {pkg.desc}
                  </p>
                  <ul className="mt-6 space-y-3 border-t border-[#0A2540]/12 pt-5 text-lg text-[#0A2540]">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-1.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPackage(pkg.name)}
                  className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-lg font-semibold transition-colors ${
                    idx === 1
                      ? 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
                      : 'border border-[#0A2540]/20 bg-transparent text-[#0A2540] hover:border-[#0284C7] hover:text-[#0284C7]'
                  }`}
                >
                  <span>{locale === 'vi' ? 'Chọn gói' : 'Select'}</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
