import { Globe } from 'lucide-react';
import { useRef } from 'react';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { ScrambleText } from '../motion/ScrambleText';

interface TopNavProps {
  onOpenAdmin: () => void;
}

const CONSECUTIVE_CLICK_GAP_MS = 2500;

export function TopNav({ onOpenAdmin }: TopNavProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const copy = getCopy(locale).nav;
  const projectClickStateRef = useRef<{ count: number; lastAt: number }>({
    count: 0,
    lastAt: 0,
  });

  const scrollToSection = (id: string) => {
    audioEngine.playClick();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleProjectsNavClick = () => {
    const now = Date.now();
    const prev = projectClickStateRef.current;
    const nextCount = now - prev.lastAt <= CONSECUTIVE_CLICK_GAP_MS ? prev.count + 1 : 1;

    if (nextCount >= 3) {
      projectClickStateRef.current = { count: 0, lastAt: 0 };
      audioEngine.playClick();
      onOpenAdmin();
      return;
    }

    projectClickStateRef.current = { count: nextCount, lastAt: now };
    if (nextCount === 1) {
      scrollToSection('projects');
    } else {
      audioEngine.playClick();
    }
  };

  return (
    <header
      data-testid="top-header"
      className="sticky top-0 z-30 isolate border-b border-[#0A2540]/10 bg-[#DFF2FE]/82 backdrop-blur-[4px] md:bg-[#DFF2FE]/78 md:backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-2.5 sm:gap-8 sm:px-6 sm:py-4">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('hero');
          }}
          className="font-display text-xl font-bold tracking-tight text-[#0A2540] whitespace-nowrap shrink-0 sm:text-2xl"
        >
          JackDEV
        </a>

        <nav className="hidden items-center gap-7 text-base font-medium text-[#335470] md:flex">
          <a
            href="#projects"
            data-testid="nav-projects-link"
            onClick={(e) => {
              e.preventDefault();
              handleProjectsNavClick();
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            <ScrambleText text={copy.projects} />
          </a>
          <a
            href="#comparison-lab"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('comparison-lab');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            <ScrambleText text={copy.compare} />
          </a>
          <a
            href="#process"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('process');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            <ScrambleText text={copy.process} />
          </a>
          <a
            href="#packages"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('packages');
            }}
            className="transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            <ScrambleText text={copy.packages} />
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
          <button
            type="button"
            aria-label={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            onClick={() => {
              audioEngine.playClick();
              toggleLocale();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#0A2540]/18 px-2.5 py-1.5 text-xs font-semibold text-[#0A2540] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
          >
            <Globe className="h-3.5 w-3.5 text-[#0284C7] sm:h-4 sm:w-4" />
            <span>{locale === 'vi' ? 'VI / EN' : 'EN / VI'}</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('contact')}
            data-cursor="START"
            className="rounded-lg bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0 sm:px-5 sm:py-2.5 sm:text-base"
          >
            <ScrambleText text={copy.cta} />
          </button>
        </div>
      </div>

      {/* Slim horizontal quick-jump module bar on mobile (< md), total header stays well below 15% vh */}
      <nav
        aria-label={locale === 'vi' ? 'Điều hướng nhanh' : 'Mobile quick navigation'}
        data-testid="mobile-quick-nav"
        className="flex items-center gap-4 overflow-x-auto no-scrollbar border-t border-[#0A2540]/8 px-4 py-1.5 text-xs font-semibold text-[#335470] md:hidden"
      >
        <a
          href="#projects"
          data-testid="mobile-nav-projects-link"
          onClick={(e) => {
            e.preventDefault();
            handleProjectsNavClick();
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
      </nav>
    </header>
  );
}
