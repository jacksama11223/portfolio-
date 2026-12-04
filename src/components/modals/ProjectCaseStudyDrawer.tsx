import {
  ArrowRight,
  Columns2,
  Copy,
  ExternalLink,
  Gauge,
  MonitorPlay,
  Sparkles,
  X,
} from 'lucide-react';
import { Dialog, Tabs } from 'radix-ui';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';
import { LiveSandboxFrame } from '../sandboxes/LiveProjectSandboxes';

interface ProjectCaseStudyDrawerProps {
  projects: PortfolioProject[];
}

export function ProjectCaseStudyDrawer({ projects }: ProjectCaseStudyDrawerProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const selectedProjectId = usePortfolioStore((s) => s.selectedProjectId);
  const setSelectedProjectId = usePortfolioStore((s) => s.setSelectedProjectId);
  const setSelectedComparisonId = usePortfolioStore((s) => s.setSelectedComparisonId);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);
  const [activeTab, setActiveTab] = useState<'live' | 'preview' | 'case'>('live');
  const [reelProgress, setReelProgress] = useState(35);

  useEffect(() => {
    if (selectedProjectId) {
      setActiveTab('live');
    }
  }, [selectedProjectId]);

  const copy = getCopy(locale).projects;
  const project = projects.find((p) => p.id === selectedProjectId) || null;

  if (!project) return null;

  const title = locale === 'vi' ? project.titleVi : project.titleEn;
  const category = locale === 'vi' ? project.categoryVi : project.categoryEn;
  const challenge = locale === 'vi' ? project.challengeVi : project.challengeEn;
  const processText = locale === 'vi' ? project.processVi : project.processEn;
  const result = locale === 'vi' ? project.resultVi : project.resultEn;

  const handleCopyShare = async () => {
    audioEngine.playClick();
    const url = new URL(window.location.href);
    url.searchParams.set('project', project.slug);
    try {
      await navigator.clipboard.writeText(url.toString());
      toast.success(
        locale === 'vi' ? 'Đã sao chép link dự án!' : 'Project share link copied!'
      );
    } catch {
      toast.info(url.toString());
    }
  };

  const handleRequestSimilar = () => {
    audioEngine.playClick();
    setPrefilledQuote({
      projectTitle: title,
      referenceUrl: project.liveUrl || '',
    });
    setSelectedProjectId(null);
    window.setTimeout(() => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  const handleJumpCompare = () => {
    audioEngine.playClick();
    const map: Record<string, string> = {
      'duc-english': 'cmp-duc-english',
      'treasury-flow': 'cmp-fintech',
      'maison-aura': 'cmp-luxury',
      'motionflow-studio': 'cmp-motion',
      'lan-rung-sanctuary': 'cmp-resort',
      'morphic-studio': 'cmp-morphic',
    };
    const targetId =
      map[project.id] || (project.liveUrl ? 'cmp-duc-english' : 'cmp-fintech');
    setSelectedComparisonId(targetId);
    setSelectedProjectId(null);
    window.setTimeout(() => {
      document.getElementById('comparison-lab')?.scrollIntoView({ behavior: 'smooth' });
    }, 180);
  };

  const isLiveFullscreen = activeTab === 'live';

  return (
    <Dialog.Root
      open={Boolean(project)}
      onOpenChange={(open) => {
        if (!open) setSelectedProjectId(null);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0A2540]/75" />
        <Dialog.Content
          data-testid="project-fullscreen-drawer"
          className="fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden rounded-none border-0 bg-white text-[#0A2540]"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>

          <Tabs.Root
            value={activeTab}
            onValueChange={(v) => {
              audioEngine.playClick();
              setActiveTab(v as 'live' | 'preview' | 'case');
            }}
            className="relative flex min-h-0 flex-1 flex-col"
          >
            {isLiveFullscreen ? (
              /* Floating slim translucent action bar so live site owns 100vw x 100vh underneath */
              <div className="pointer-events-none fixed left-3 right-3 top-3 z-50 flex flex-wrap items-center justify-between gap-2">
                <div className="pointer-events-auto flex items-center gap-1 rounded-xl bg-white/92 p-1 shadow-lg backdrop-blur-md">
                  <Tabs.List className="flex items-center gap-1">
                    <Tabs.Trigger
                      value="live"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#335470] transition-colors data-[state=active]:bg-[#0284C7] data-[state=active]:text-white whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{copy.tabs.live}</span>
                    </Tabs.Trigger>
                    <Tabs.Trigger
                      value="preview"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#335470] transition-colors hover:text-[#0A2540] data-[state=active]:bg-[#0284C7] data-[state=active]:text-white whitespace-nowrap shrink-0"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" />
                      <span>{copy.tabs.preview}</span>
                    </Tabs.Trigger>
                    <Tabs.Trigger
                      value="case"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#335470] transition-colors hover:text-[#0A2540] data-[state=active]:bg-[#0284C7] data-[state=active]:text-white whitespace-nowrap shrink-0"
                    >
                      <Gauge className="h-3.5 w-3.5" />
                      <span>{copy.tabs.caseStudy}</span>
                    </Tabs.Trigger>
                  </Tabs.List>
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-white/92 p-1 shadow-lg backdrop-blur-md">
                  <button
                    type="button"
                    onClick={handleJumpCompare}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0284C7] hover:bg-[#E0F2FE] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{copy.compareFigmaBtn}</span>
                  </button>
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0A2540] hover:text-[#0284C7] whitespace-nowrap shrink-0"
                      title={project.liveUrl}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <Dialog.Close
                    aria-label="Close"
                    data-testid="project-drawer-close-btn"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0A2540] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0284C7] transition-colors whitespace-nowrap shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{locale === 'vi' ? 'Đóng' : 'Close'}</span>
                  </Dialog.Close>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0A2540]/12 px-6 py-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm text-[#335470]">
                      <span className="font-semibold text-[#0284C7]">{category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.clientName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tech">{project.year}</span>
                    </div>
                    <h2 className="mt-1 truncate font-display text-xl font-bold text-[#0A2540] sm:text-2xl">
                      {title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleJumpCompare}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0284C7]/35 bg-[#E0F2FE]/80 px-3.5 py-2 text-sm font-semibold text-[#0284C7] hover:bg-[#0284C7] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Columns2 className="h-4 w-4" />
                      <span>{copy.compareFigmaBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyShare}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2 text-sm font-medium text-[#0A2540] hover:border-[#0284C7] whitespace-nowrap shrink-0"
                    >
                      <Copy className="h-4 w-4 text-[#0284C7]" />
                      <span className="hidden sm:inline">{copy.copyLink}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRequestSimilar}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                    >
                      <span>{copy.requestSimilar}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <Dialog.Close
                      aria-label="Close"
                      data-testid="project-drawer-close-btn"
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] p-2 text-[#335470] hover:text-[#0A2540]"
                    >
                      <X className="h-4 w-4" />
                    </Dialog.Close>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0A2540]/10 bg-[#ECF6FD] px-6 py-2.5">
                  <Tabs.List className="flex items-center gap-1.5 overflow-x-auto">
                    <Tabs.Trigger
                      value="live"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-[#335470] transition-colors data-[state=active]:bg-[#0284C7] data-[state=active]:text-white whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>{copy.tabs.live}</span>
                    </Tabs.Trigger>
                    <Tabs.Trigger
                      value="preview"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-[#335470] transition-colors data-[state=active]:bg-[#0284C7] data-[state=active]:text-white whitespace-nowrap shrink-0"
                    >
                      <MonitorPlay className="h-4 w-4" />
                      <span>{copy.tabs.preview}</span>
                    </Tabs.Trigger>
                    <Tabs.Trigger
                      value="case"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-[#335470] transition-colors data-[state=active]:bg-[#0284C7] data-[state=active]:text-white whitespace-nowrap shrink-0"
                    >
                      <Gauge className="h-4 w-4" />
                      <span>{copy.tabs.caseStudy}</span>
                    </Tabs.Trigger>
                  </Tabs.List>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>{copy.openExternal}</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </>
            )}

            <Tabs.Content
              value="live"
              data-testid="project-live-viewport"
              className="h-screen w-screen flex-1 overflow-hidden border-0 bg-white p-0"
            >
              <LiveSandboxFrame
                sandboxKey={project.sandboxKey}
                liveUrl={project.liveUrl}
                hideToolbar
              />
            </Tabs.Content>

            {!isLiveFullscreen && (
              <div className="studio-scroll min-h-0 flex-1 overflow-y-auto bg-[#F4FAFF] p-6">
                <Tabs.Content value="preview" className="mx-auto max-w-[1280px] space-y-4">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-[#0A2540]/15 bg-white">
                  <img
                    src={project.coverImage}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain transition-transform duration-300"
                    style={{
                      transform: `scale(${1 + (reelProgress / 100) * 0.08}) translateX(${
                        (reelProgress - 50) * -0.06
                      }%)`,
                    }}
                  />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center gap-4 rounded-xl border border-[#0A2540]/15 bg-white/95 px-4 py-3 shadow-sm">
                    <span className="font-mono-tech text-sm font-semibold text-[#0284C7] whitespace-nowrap shrink-0">
                      Motion Scrub {reelProgress}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={reelProgress}
                      onChange={(e) => setReelProgress(Number(e.target.value))}
                      className="w-full accent-[#0284C7]"
                    />
                  </div>
                </div>
              </Tabs.Content>

              <Tabs.Content value="case" className="space-y-8">
                <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#0A2540]/12 bg-white p-6 sm:grid-cols-4">
                  <div>
                    <div className="text-sm text-[#335470]">{copy.metrics.lighthouse}</div>
                    <div className="mt-1 font-mono-tech text-3xl font-bold text-[#0284C7]">
                      {project.lighthouseScore}/100
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-[#335470]">{copy.metrics.load}</div>
                    <div className="mt-1 font-mono-tech text-3xl font-bold text-[#0A2540]">
                      {project.loadTimeSec}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-[#335470]">{copy.metrics.fps}</div>
                    <div className="mt-1 font-mono-tech text-3xl font-bold text-[#0A2540]">
                      {project.fpsTarget} FPS
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-[#335470]">{copy.metrics.delivery}</div>
                    <div className="mt-1 font-mono-tech text-3xl font-bold text-[#0A2540]">
                      {project.deliveryDays} {copy.metrics.days}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  <div className="rounded-xl border border-[#0A2540]/12 bg-white p-6">
                    <h4 className="font-display text-lg font-bold text-[#0284C7]">
                      {copy.narrative.challenge}
                    </h4>
                    <p className="mt-3 text-base leading-relaxed text-[#335470]">
                      {challenge}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#0A2540]/12 bg-white p-6">
                    <h4 className="font-display text-lg font-bold text-[#0284C7]">
                      {copy.narrative.process}
                    </h4>
                    <p className="mt-3 text-base leading-relaxed text-[#335470]">
                      {processText}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#0A2540]/12 bg-white p-6">
                    <h4 className="font-display text-lg font-bold text-[#0284C7]">
                      {copy.narrative.result}
                    </h4>
                    <p className="mt-3 text-base leading-relaxed text-[#335470]">
                      {result}
                    </p>
                  </div>
                </div>
              </Tabs.Content>
              </div>
            )}
          </Tabs.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
