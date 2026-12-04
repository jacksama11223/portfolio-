import { Globe } from 'lucide-react';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';

interface TopNavProps {
  onOpenAdmin: () => void;
}

export function TopNav({ onOpenAdmin }: TopNavProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const copy = getCopy(locale).nav;

  const scrollToSection = (id: string) => {
    audioEngine.playClick();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#0A2540]/10 bg-[#DFF2FE]/78 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('hero');
          }}
          className="font-display text-2xl font-bold tracking-tight text-[#0A2540] whitespace-nowrap shrink-0"
        >
          JackDEV
        </a>

        <nav className="hidden items-center gap-7 text-base font-medium text-[#335470] md:flex">
          <a
            href="#projects"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('projects');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            {copy.projects}
          </a>
          <a
            href="#comparison-lab"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('comparison-lab');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            {copy.compare}
          </a>
          <a
            href="#process"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('process');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            {copy.process}
          </a>
          <a
            href="#packages"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('packages');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            {copy.packages}
          </a>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onOpenAdmin();
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            {copy.admin}
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            onClick={() => {
              audioEngine.playClick();
              toggleLocale();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/18 px-3 py-2 text-sm font-semibold text-[#0A2540] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            <Globe className="h-4 w-4 text-[#0284C7]" />
            <span>{locale === 'vi' ? 'VI / EN' : 'EN / VI'}</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('contact')}
            data-cursor="START"
            className="rounded-lg bg-[#0284C7] px-5 py-2.5 text-base font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            {copy.cta}
          </button>
        </div>
      </div>
    </header>
  );
}
