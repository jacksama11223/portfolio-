import {
  ArrowRight,
  Columns2,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  LockOpen,
  MapPin,
  MoveHorizontal,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { AnnotationPin, ComparisonPair } from '../../types/portfolio';
import { KineticHeading } from '../motion/KineticHeading';
import { LiveSandboxFrame } from '../sandboxes/LiveProjectSandboxes';

interface ComparisonLabProps {
  comparisons: ComparisonPair[];
}

async function compressMockupFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read error'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1200;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ComparisonLab({ comparisons }: ComparisonLabProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const selectedComparisonId = usePortfolioStore((s) => s.selectedComparisonId);
  const setSelectedComparisonId = usePortfolioStore((s) => s.setSelectedComparisonId);
  const comparisonViewMode = usePortfolioStore((s) => s.comparisonViewMode);
  const setComparisonViewMode = usePortfolioStore((s) => s.setComparisonViewMode);
  const syncScrollEnabled = usePortfolioStore((s) => s.syncScrollEnabled);
  const setSyncScrollEnabled = usePortfolioStore((s) => s.setSyncScrollEnabled);
  const showPins = usePortfolioStore((s) => s.showPins);
  const setShowPins = usePortfolioStore((s) => s.setShowPins);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);

  const [splitPercent, setSplitPercent] = useState(50);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [activePin, setActivePin] = useState<AnnotationPin | null>(null);
  const [tryOwnMode, setTryOwnMode] = useState(false);
  const [customMockupImage, setCustomMockupImage] = useState<string>('');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [appliedCustomUrl, setAppliedCustomUrl] = useState('');

  const splitStageRef = useRef<HTMLDivElement>(null);
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef(false);

  const copy = getCopy(locale).compare;
  const activePair =
    comparisons.find((c) => c.id === selectedComparisonId) || comparisons[0];

  if (!activePair) return null;

  const title = locale === 'vi' ? activePair.titleVi : activePair.titleEn;
  const summary = locale === 'vi' ? activePair.summaryVi : activePair.summaryEn;

  const handleSyncScroll = (source: 'left' | 'right') => {
    if (!syncScrollEnabled || syncingRef.current) return;
    const srcEl = source === 'left' ? leftScrollRef.current : rightScrollRef.current;
    const dstEl = source === 'left' ? rightScrollRef.current : leftScrollRef.current;
    if (!srcEl || !dstEl) return;

    const srcMax = srcEl.scrollHeight - srcEl.clientHeight;
    const dstMax = dstEl.scrollHeight - dstEl.clientHeight;
    if (srcMax <= 0 || dstMax <= 0) return;

    syncingRef.current = true;
    const ratio = srcEl.scrollTop / srcMax;
    dstEl.scrollTop = ratio * dstMax;
    window.requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  };

  const updateSplitFromClientX = (clientX: number) => {
    const rect = splitStageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(5, Math.min(95, Math.round(pct * 10) / 10)));
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressMockupFile(file);
      if (compressed.length > 215000) {
        toast.error(
          locale === 'vi'
            ? 'Ảnh quá lớn sau nén, vui lòng chọn ảnh nhỏ hơn.'
            : 'Compressed image still too large; choose a smaller screenshot.'
        );
        return;
      }
      setCustomMockupImage(compressed);
      setTryOwnMode(true);
      toast.success(
        locale === 'vi' ? 'Đã nạp bản thiết kế của bạn!' : 'Your mockup is loaded!'
      );
    } catch {
      toast.error(
        locale === 'vi' ? 'Không thể đọc tệp ảnh này.' : 'Unable to read image file.'
      );
    }
  };

  const handleApplyUrl = () => {
    const trimmed = customUrlInput.trim();
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      setAppliedCustomUrl(parsed.toString());
      setTryOwnMode(true);
      audioEngine.playClick();
      toast.success(
        locale === 'vi' ? 'Đã nạp URL tham chiếu!' : 'Reference URL loaded!'
      );
    } catch {
      toast.error(
        locale === 'vi'
          ? 'Vui lòng nhập URL hợp lệ bắt đầu bằng https://'
          : 'Please enter a valid URL starting with https://'
      );
    }
  };

  const handleCopyShare = async () => {
    audioEngine.playClick();
    const url = new URL(window.location.href);
    url.searchParams.set('compare', activePair.slug);
    try {
      await navigator.clipboard.writeText(url.toString());
      toast.success(
        locale === 'vi'
          ? 'Đã sao chép link cặp so sánh!'
          : 'Comparison share link copied!'
      );
    } catch {
      toast.info(url.toString());
    }
  };

  const handleBuildFromThis = () => {
    audioEngine.playClick();
    setPrefilledQuote({
      projectTitle: tryOwnMode ? 'Custom Reference Build' : title,
      referenceUrl: tryOwnMode ? appliedCustomUrl : activePair.liveUrl || '',
      mockupPreview: tryOwnMode ? customMockupImage : '',
    });
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const screens = [
    { label: copy.screens.desktop, img: activePair.desktopImage },
    { label: copy.screens.tablet, img: activePair.tabletImage || activePair.desktopImage },
    { label: copy.screens.mobile, img: activePair.mobileImage || activePair.desktopImage },
  ];

  return (
    <section
      id="comparison-lab"
      className="relative z-10 bg-transparent px-6 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-[1360px]">
        <div className="flex flex-col justify-between gap-6 border-b border-[#0A2540]/10 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-4xl">
            <p className="font-mono-tech text-base font-semibold text-[#0284C7]">
              03. {copy.kicker}
            </p>
            <KineticHeading
              as="h2"
              text={copy.title}
              className="mt-2 font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#0A2540] text-balance sm:text-6xl lg:text-7xl"
            />
          </div>

          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF]/80 px-5 py-3 text-base font-semibold text-[#0A2540] backdrop-blur-sm transition-colors hover:border-[#0284C7] hover:text-[#0284C7] whitespace-nowrap shrink-0"
          >
            <Copy className="h-4 w-4 text-[#0284C7]" />
            <span>{copy.copyShare}</span>
          </button>
        </div>

        {/* Controls Panel */}
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-[#0A2540]/15 bg-[#F4FAFF]/80 p-5 shadow-sm backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {comparisons.map((pair) => {
                const isSelected = !tryOwnMode && pair.id === activePair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setTryOwnMode(false);
                      setActivePin(null);
                      setSelectedComparisonId(pair.id);
                    }}
                    className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#0284C7] text-white font-semibold'
                        : 'border border-[#0A2540]/15 bg-[#F4FAFF] text-[#335470] hover:text-[#0A2540]'
                    }`}
                  >
                    {locale === 'vi' ? pair.titleVi.split('—')[0] : pair.titleEn.split('—')[0]}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setTryOwnMode(true);
                  setActivePin(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  tryOwnMode
                    ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0284C7]'
                    : 'border-[#0A2540]/20 bg-white text-[#0A2540] hover:border-[#0284C7]'
                }`}
              >
                <Upload className="h-4 w-4" />
                <span>{copy.tryOwnTab}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg border border-[#0A2540]/15 bg-[#ECF6FD] p-1">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setComparisonViewMode('split');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    comparisonViewMode === 'split'
                      ? 'bg-[#0284C7] text-white font-semibold'
                      : 'text-[#335470] hover:text-[#0A2540]'
                  }`}
                >
                  <MoveHorizontal className="h-4 w-4" />
                  <span>{copy.modeSplit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setComparisonViewMode('side-by-side');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    comparisonViewMode === 'side-by-side'
                      ? 'bg-[#0284C7] text-white font-semibold'
                      : 'text-[#335470] hover:text-[#0A2540]'
                  }`}
                >
                  <Columns2 className="h-4 w-4" />
                  <span>{copy.modeSide}</span>
                </button>
              </div>

              {comparisonViewMode === 'side-by-side' && (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setSyncScrollEnabled(!syncScrollEnabled);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    syncScrollEnabled
                      ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0284C7] font-semibold'
                      : 'border-[#0A2540]/15 text-[#335470]'
                  }`}
                >
                  {syncScrollEnabled ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <LockOpen className="h-4 w-4" />
                  )}
                  <span>{syncScrollEnabled ? copy.syncOn : copy.syncOff}</span>
                </button>
              )}

              {!tryOwnMode && (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setShowPins(!showPins);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showPins
                      ? 'border-[#0284C7]/40 bg-[#E0F2FE] text-[#0A2540] font-semibold'
                      : 'border-[#0A2540]/15 text-[#335470]'
                  }`}
                >
                  <MapPin className="h-4 w-4 text-[#0284C7]" />
                  <span>{showPins ? copy.pinsOn : copy.pinsOff}</span>
                </button>
              )}
            </div>
          </div>

          {tryOwnMode && (
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#0284C7]/35 bg-[#F4FAFF] p-5 md:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-[#0A2540]">
                  {copy.uploadLabel}
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="mt-2 block w-full cursor-pointer rounded-lg border border-[#0A2540]/15 bg-white px-3 py-2 text-sm text-[#335470] file:mr-3 file:rounded-md file:border-0 file:bg-[#0284C7] file:px-3.5 file:py-1.5 file:text-sm file:font-semibold file:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0A2540]">
                  {copy.urlLabel}
                </label>
                <div className="mt-2 flex gap-2">
                  <div className="flex flex-1 items-center gap-2 rounded-lg border border-[#0A2540]/15 bg-white px-3.5">
                    <Link2 className="h-4 w-4 text-[#335470]" />
                    <input
                      type="url"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      placeholder={copy.urlPlaceholder}
                      className="w-full bg-transparent py-2 text-sm text-[#0A2540] outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="rounded-lg bg-[#0284C7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    {copy.applyUrl}
                  </button>
                </div>
                <p className="mt-2 text-sm text-[#335470]">{copy.iframeNote}</p>
              </div>
            </div>
          )}

          {!tryOwnMode && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#0A2540]/10 pt-3.5 text-base">
              <p className="max-w-3xl text-[#335470]">{summary}</p>
              <div className="flex items-center gap-5 font-mono-tech text-sm">
                <span>
                  Match: <strong className="text-[#0284C7]">{activePair.fidelityPercent}</strong>
                </span>
                <span>
                  Build: <strong className="text-[#0A2540]">{activePair.turnaroundDays}d</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Quick Ratio Presets for Split View */}
        {comparisonViewMode === 'split' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#335470]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech font-semibold text-[#0284C7]">
                {locale === 'vi' ? 'Chế độ xem:' : 'View Ratio:'}
              </span>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSplitPercent(5);
                }}
                className={`rounded-md px-3 py-1 font-mono-tech text-xs transition-colors whitespace-nowrap shrink-0 ${
                  splitPercent <= 10
                    ? 'bg-[#0284C7] text-white font-semibold'
                    : 'border border-[#0A2540]/15 bg-white/70 hover:border-[#0284C7]'
                }`}
              >
                {locale === 'vi' ? '100% Web thật (Tương tác đầy đủ)' : '100% Live Web (Full Interactive)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSplitPercent(50);
                }}
                className={`rounded-md px-3 py-1 font-mono-tech text-xs transition-colors whitespace-nowrap shrink-0 ${
                  splitPercent >= 42 && splitPercent <= 58
                    ? 'bg-[#0284C7] text-white font-semibold'
                    : 'border border-[#0A2540]/15 bg-white/70 hover:border-[#0284C7]'
                }`}
              >
                50 / 50 Split Slider
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSplitPercent(95);
                }}
                className={`rounded-md px-3 py-1 font-mono-tech text-xs transition-colors whitespace-nowrap shrink-0 ${
                  splitPercent >= 90
                    ? 'bg-[#0284C7] text-white font-semibold'
                    : 'border border-[#0A2540]/15 bg-white/70 hover:border-[#0284C7]'
                }`}
              >
                {locale === 'vi' ? '100% Bản vẽ Figma' : '100% Figma Spec'}
              </button>
            </div>

            <span className="font-mono-tech text-[#335470]">
              {locale === 'vi'
                ? 'Kéo thanh chia hoặc click lướt trực tiếp trên web thật'
                : 'Drag center slider or interact freely on the live web'}
            </span>
          </div>
        )}

        {/* Comparison Viewport */}
        <div className="mt-4">
          {comparisonViewMode === 'split' ? (
            <div
              ref={splitStageRef}
              onPointerMove={(e) => {
                if (isDraggingSlider || e.buttons === 1) updateSplitFromClientX(e.clientX);
              }}
              onPointerUp={() => {
                if (isDraggingSlider) setIsDraggingSlider(false);
              }}
              className="relative h-[620px] w-full overflow-hidden rounded-2xl border border-[#0A2540]/15 bg-[#E8F6FE] shadow-sm"
            >
              {/* Transient drag shield overlay: active ONLY during slider dragging so iframe never drops mouse events */}
              {isDraggingSlider && (
                <div
                  className="absolute inset-0 z-35 cursor-ew-resize select-none bg-transparent"
                  onPointerMove={(e) => updateSplitFromClientX(e.clientX)}
                  onPointerUp={() => setIsDraggingSlider(false)}
                />
              )}

              {/* Right: Live Interactive Web Sandbox */}
              <div className="absolute inset-0 z-0">
                <div className="absolute right-4 top-4 z-20 flex items-center gap-2 rounded-lg border border-[#0284C7]/35 bg-[#F4FAFF]/92 px-3.5 py-1.5 text-sm font-semibold text-[#0284C7] shadow-sm backdrop-blur-md">
                  <span>{copy.rightLabel}</span>
                  {activePair.liveUrl && (
                    <a
                      href={activePair.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center text-[#0284C7] hover:underline"
                      title={activePair.liveUrl}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <LiveSandboxFrame
                  sandboxKey={activePair.sandboxKey}
                  liveUrl={tryOwnMode ? appliedCustomUrl : activePair.liveUrl}
                />
              </div>

              {/* Left: Figma Design Mockup (Scrollable down the full page) */}
              <div
                className="absolute inset-0 z-10 overflow-hidden bg-[#F4FAFF]"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                <div className="absolute left-4 top-4 z-20 rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF]/92 px-3.5 py-1.5 text-sm font-semibold text-[#0A2540] shadow-sm backdrop-blur-md">
                  {locale === 'vi' ? 'Bản thiết kế Figma / Ý tưởng' : copy.leftLabel}
                </div>
                <div className="studio-scroll h-full w-full overflow-y-auto">
                  <img
                    src={
                      tryOwnMode && customMockupImage
                        ? customMockupImage
                        : activePair.desktopImage
                    }
                    alt={copy.leftLabel}
                    referrerPolicy="no-referrer"
                    className="w-full object-cover object-top"
                  />
                </div>
              </div>

              {!tryOwnMode &&
                showPins &&
                activePair.pins.map((pin, idx) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setActivePin(activePin?.id === pin.id ? null : pin);
                    }}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    className="absolute z-30 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#0284C7] font-mono-tech text-sm font-bold text-white shadow-lg transition-transform hover:scale-110"
                  >
                    {idx + 1}
                  </button>
                ))}

              {/* Center Split Slider Handle with Pointer Capture & Keyboard Support */}
              <div
                role="slider"
                tabIndex={0}
                aria-label="Before and after split slider"
                aria-valuemin={5}
                aria-valuemax={95}
                aria-valuenow={Math.round(splitPercent)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') setSplitPercent((p) => Math.max(5, p - 3));
                  if (e.key === 'ArrowRight') setSplitPercent((p) => Math.min(95, p + 3));
                }}
                onPointerDown={(e) => {
                  setIsDraggingSlider(true);
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  updateSplitFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isDraggingSlider || (e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
                    updateSplitFromClientX(e.clientX);
                  }
                }}
                onPointerUp={(e) => {
                  setIsDraggingSlider(false);
                  try {
                    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                }}
                style={{ left: `${splitPercent}%` }}
                className="absolute bottom-0 top-0 z-30 w-1 -translate-x-1/2 cursor-ew-resize bg-[#0284C7]"
              >
                <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#0284C7] text-white shadow-xl transition-transform hover:scale-110 active:scale-95">
                  <MoveHorizontal className="h-5 w-5" />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
              <div className="flex h-[580px] flex-col overflow-hidden rounded-2xl border border-[#0A2540]/15 bg-[#F4FAFF]/85 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-[#0A2540]/12 px-5 py-3.5 text-sm">
                  <span className="font-semibold text-[#0A2540]">{copy.leftLabel}</span>
                  <span className="font-mono-tech text-[#335470]">Figma Multi-Screen</span>
                </div>
                <div
                  ref={leftScrollRef}
                  onScroll={() => handleSyncScroll('left')}
                  className="studio-scroll flex-1 overflow-y-auto bg-[#E8F6FE]"
                >
                  {tryOwnMode && customMockupImage ? (
                    <img
                      src={customMockupImage}
                      alt="Uploaded Figma Mockup"
                      className="w-full object-cover"
                    />
                  ) : (
                    <Swiper
                      modules={[Pagination]}
                      pagination={{ clickable: true }}
                      className="w-full"
                    >
                      {screens.map((scr) => (
                        <SwiperSlide key={scr.label}>
                          <div>
                            <div className="border-b border-[#0A2540]/10 bg-[#F4FAFF] px-4 py-2 font-mono-tech text-sm font-semibold text-[#0284C7]">
                              {scr.label}
                            </div>
                            <img
                              src={scr.img}
                              alt={scr.label}
                              referrerPolicy="no-referrer"
                              className="w-full object-cover"
                            />
                          </div>
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  )}
                </div>
              </div>

              <div className="flex h-[580px] flex-col overflow-hidden rounded-2xl border border-[#0284C7]/45 bg-[#F4FAFF]/85 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-[#0A2540]/12 px-5 py-3.5 text-sm">
                  <span className="font-semibold text-[#0284C7]">{copy.rightLabel}</span>
                  <span className="font-mono-tech text-[#335470]">Interactive Build</span>
                </div>
                <div className="min-h-0 flex-1">
                  <LiveSandboxFrame
                    sandboxKey={activePair.sandboxKey}
                    liveUrl={tryOwnMode ? appliedCustomUrl : activePair.liveUrl}
                    scrollRef={rightScrollRef}
                    onScroll={() => handleSyncScroll('right')}
                    iframeHint={tryOwnMode && appliedCustomUrl ? copy.iframeNote : undefined}
                  />
                </div>
              </div>
            </div>
          )}

          {activePin && !tryOwnMode && (
            <div className="mt-4 flex items-start justify-between gap-4 rounded-xl border border-[#0284C7]/40 bg-white p-5 shadow-sm">
              <div>
                <h4 className="font-display text-base font-semibold text-[#0284C7]">
                  {locale === 'vi' ? activePin.titleVi : activePin.titleEn}
                </h4>
                <p className="mt-1 text-base leading-relaxed text-[#335470]">
                  {locale === 'vi' ? activePin.detailVi : activePin.detailEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePin(null)}
                className="text-sm font-semibold text-[#335470] hover:text-[#0A2540]"
              >
                ✕
              </button>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleBuildFromThis}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#0369A1]"
            >
              <span>{copy.buildThisCta}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
