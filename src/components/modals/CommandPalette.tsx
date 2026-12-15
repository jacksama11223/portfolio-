import { Command } from 'cmdk';
import { Briefcase, Layers3, Mail, Search, Sparkles, Workflow, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect } from 'react';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';

interface CommandPaletteProps {
  projects: PortfolioProject[];
}

export function CommandPalette({ projects }: CommandPaletteProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const open = usePortfolioStore((s) => s.commandPaletteOpen);
  const setOpen = usePortfolioStore((s) => s.setCommandPaletteOpen);
  const setRecruiterModalOpen = usePortfolioStore((s) => s.setRecruiterModalOpen);
  const setSelectedProjectId = usePortfolioStore((s) => s.setSelectedProjectId);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!usePortfolioStore.getState().commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  const jumpToSection = (id: string) => {
    audioEngine.playClick();
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0A2540]/55 backdrop-blur-xs" />
        <Dialog.Content
          data-testid="command-palette-modal"
          className="fixed left-1/2 top-[12%] z-50 w-[92vw] max-w-[640px] -translate-x-1/2 overflow-hidden rounded-2xl border border-[#0A2540]/18 bg-white text-[#0A2540] shadow-2xl"
        >
          <Dialog.Title className="sr-only">
            {locale === 'vi' ? 'Tìm nhanh & Điều hướng' : 'Quick Search & Navigation'}
          </Dialog.Title>
          <Command className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-[#0A2540]/12 px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-[#0284C7]" />
              <Command.Input
                data-testid="command-palette-input"
                autoFocus
                placeholder={
                  locale === 'vi'
                    ? 'Tìm dự án, mở CV HR 30s, hoặc so sánh Figma...'
                    : 'Search projects, open 30s CV, or jump to Figma comparison...'
                }
                className="w-full bg-transparent text-sm text-[#0A2540] outline-none placeholder:text-[#335470]/70 sm:text-base"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="rounded-md p-1 text-[#335470] hover:bg-[#ECF6FD] hover:text-[#0A2540]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <Command.List className="studio-scroll max-h-[380px] overflow-y-auto p-2.5 text-sm">
              <Command.Empty className="py-8 text-center text-sm text-[#335470]">
                {locale === 'vi'
                  ? 'Không tìm thấy mục phù hợp. Thử tìm: CV, Figma, Dự án, Liên hệ...'
                  : 'No matching action. Try: CV, Figma, Projects, Contact...'}
              </Command.Empty>

              <Command.Group
                heading={locale === 'vi' ? 'Nhà tuyển dụng (HR & Tech Lead)' : 'Recruiter Fast-Track'}
                className="px-2 py-1 text-xs font-semibold text-[#335470]"
              >
                <Command.Item
                  value="cv hr dossier 30s pdf interview ho so"
                  onSelect={() => {
                    audioEngine.playClick();
                    setOpen(false);
                    setRecruiterModalOpen(true);
                  }}
                  className="mt-1 flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#0A2540] aria-selected:bg-[#ECF6FD] aria-selected:text-[#0284C7]"
                >
                  <span className="flex items-center gap-2.5">
                    <Briefcase className="h-4 w-4 text-[#0284C7]" />
                    <span>
                      {locale === 'vi'
                        ? 'Mở Hồ sơ HR 30 giây & Xuất CV PDF chuẩn ATS'
                        : 'Open 30s Recruiter Brief & ATS PDF Resume'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-xs text-[#335470]">CV / PDF</span>
                </Command.Item>

                <Command.Item
                  value="invite interview phong van lien he tuyen dung"
                  onSelect={() => {
                    audioEngine.playClick();
                    setPrefilledQuote({
                      projectTitle:
                        locale === 'vi'
                          ? 'Mời phỏng vấn vị trí Senior Frontend / Product Engineer'
                          : 'Interview Invitation · Senior Frontend / Product Engineer',
                    });
                    jumpToSection('contact');
                  }}
                  className="mt-1 flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#0A2540] aria-selected:bg-[#ECF6FD] aria-selected:text-[#0284C7]"
                >
                  <span className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-[#0284C7]" />
                    <span>
                      {locale === 'vi'
                        ? 'Mời phỏng vấn / Đặt lịch trao đổi kỹ thuật'
                        : 'Invite to Interview / Schedule Technical Call'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-xs text-[#335470]">Contact</span>
                </Command.Item>
              </Command.Group>

              <Command.Group
                heading={locale === 'vi' ? 'Dự án thực tế & Khám phá' : 'Live Projects & Sections'}
                className="mt-2 px-2 py-1 text-xs font-semibold text-[#335470]"
              >
                {projects.map((p) => (
                  <Command.Item
                    key={p.id}
                    value={`${p.titleVi} ${p.titleEn} ${p.techStack.join(' ')}`}
                    onSelect={() => {
                      audioEngine.playClick();
                      setOpen(false);
                      setSelectedProjectId(p.id);
                    }}
                    className="mt-1 flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#0A2540] aria-selected:bg-[#ECF6FD] aria-selected:text-[#0284C7]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Layers3 className="h-4 w-4 text-[#0284C7]" />
                      <span>{locale === 'vi' ? p.titleVi : p.titleEn}</span>
                    </span>
                    <span className="font-mono-tech text-xs text-[#335470]">
                      {p.lighthouseScore}/100
                    </span>
                  </Command.Item>
                ))}

                <Command.Item
                  value="so sanh figma comparison lab"
                  onSelect={() => jumpToSection('comparison-lab')}
                  className="mt-1 flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#0A2540] aria-selected:bg-[#ECF6FD] aria-selected:text-[#0284C7]"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-[#0284C7]" />
                    <span>
                      {locale === 'vi'
                        ? 'Kiểm chứng Figma ↔ Web Thật'
                        : 'Open Figma ↔ Live Web Comparison'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-xs text-[#335470]">Compare</span>
                </Command.Item>

                <Command.Item
                  value="quy trinh ky nang process skills packages goi dich vu"
                  onSelect={() => jumpToSection('process')}
                  className="mt-1 flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#0A2540] aria-selected:bg-[#ECF6FD] aria-selected:text-[#0284C7]"
                >
                  <span className="flex items-center gap-2.5">
                    <Workflow className="h-4 w-4 text-[#0284C7]" />
                    <span>
                      {locale === 'vi'
                        ? 'Quy trình & Năng lực Frontend / 3D WebGL'
                        : 'Process & Frontend / 3D WebGL Stack'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-xs text-[#335470]">Process</span>
                </Command.Item>
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
