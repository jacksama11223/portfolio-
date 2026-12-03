import { ChevronDown, ChevronUp, Compass, Cpu, Globe, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';

export function StudioDock() {
  const [collapsed, setCollapsed] = useState(false);
  const locale = usePortfolioStore((s) => s.locale);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const setSoundEnabled = usePortfolioStore((s) => s.setSoundEnabled);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const setPerformanceMode = usePortfolioStore((s) => s.setPerformanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);
  const cameraPreset = usePortfolioStore((s) => s.cameraPreset);
  const setCameraPreset = usePortfolioStore((s) => s.setCameraPreset);

  const copy = getCopy(locale).dock;
  const isLite = performanceMode === 'lite' || (performanceMode === 'auto' && detectedLowFps);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')
      ) {
        setCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleSound = async () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    await audioEngine.toggle(next);
  };

  const handleTogglePerf = () => {
    audioEngine.playClick();
    setPerformanceMode(isLite ? 'full' : 'lite');
  };

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center">
      <button
        type="button"
        onClick={() => {
          audioEngine.playClick();
          setCollapsed((v) => !v);
        }}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#0A2540]/15 bg-white/95 px-3.5 py-1.5 text-sm font-medium text-[#335470] transition-colors hover:text-[#0A2540] whitespace-nowrap shrink-0"
      >
        {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        <span>{collapsed ? copy.show : copy.hide}</span>
      </button>

      {!collapsed && (
        <div className="pointer-events-auto flex max-w-[94vw] flex-wrap items-center justify-center gap-2 rounded-xl border border-[#0A2540]/15 bg-white/95 px-3.5 py-2.5 shadow-xl">
          <div className="hidden items-center gap-1 border-r border-[#0A2540]/12 pr-2.5 md:flex">
            <Compass className="mr-1 h-4 w-4 text-[#0284C7]" />
            {copy.presets.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setCameraPreset(index);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraPreset === index
                    ? 'bg-[#0284C7] text-white font-semibold'
                    : 'text-[#335470] hover:bg-[#ECF6FD] hover:text-[#0A2540]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              toggleLocale();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0A2540]/15 bg-[#F4FAFF] px-3 py-1.5 text-sm font-semibold text-[#0A2540] transition-colors hover:border-[#0284C7] whitespace-nowrap shrink-0"
          >
            <Globe className="h-4 w-4 text-[#0284C7]" />
            <span>{locale === 'vi' ? 'VI / EN' : 'EN / VI'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0284C7] font-semibold'
                : 'border-[#0A2540]/15 bg-[#F4FAFF] text-[#335470] hover:text-[#0A2540]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>{soundEnabled ? copy.soundOn : copy.soundOff}</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePerf}
            className={`hidden items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 sm:inline-flex ${
              isLite
                ? 'border-[#0A2540]/15 bg-[#F4FAFF] text-[#335470]'
                : 'border-[#0284C7]/35 bg-[#E0F2FE] text-[#0A2540] hover:border-[#0284C7]'
            }`}
          >
            <Cpu className="h-4 w-4 text-[#0284C7]" />
            <span>{isLite ? copy.liteOn : copy.liteOff}</span>
          </button>
        </div>
      )}
    </div>
  );
}
