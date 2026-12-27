import { Briefcase, CalendarClock, Copy, ExternalLink, Printer, X } from 'lucide-react';
import { Dialog, Tabs } from 'radix-ui';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getCopy } from '../../data/i18n';
import { RESUME_DATA } from '../../data/resumeData';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';

interface RecruiterDossierModalProps {
  projects: PortfolioProject[];
}

export function RecruiterDossierModal({ projects }: RecruiterDossierModalProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const open = usePortfolioStore((s) => s.recruiterModalOpen);
  const defaultTab = usePortfolioStore((s) => s.recruiterDefaultTab);
  const isFullscreen = usePortfolioStore((s) => s.recruiterFullscreen);
  const setOpen = usePortfolioStore((s) => s.setRecruiterModalOpen);
  const setSelectedProjectId = usePortfolioStore((s) => s.setSelectedProjectId);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);
  const [activeTab, setActiveTab] = useState<'brief' | 'cv'>(defaultTab);
  const copy = getCopy(locale).recruiter;
  const cvCopy = getCopy(locale).cvSection;
  const profile = RESUME_DATA.profile;

  useEffect(() => {
    if (open) {
      setActiveTab(defaultTab);
    }
  }, [open, defaultTab]);

  const plainTextCv =
    locale === 'vi'
      ? `HOÀNG ĐĂNG QUANG (JACKDEV) — ${profile.title.vi}
Ngày sinh: ${profile.birthDate} (${profile.gender.vi}) | Quê quán: ${profile.hometown.vi}
Khu vực làm việc: ${profile.workLocation.vi}
Email: ${profile.email} | GitHub: ${profile.githubDisplay} | Portfolio: ${profile.portfolioDisplay}

MỤC TIÊU NGHỀ NGHIỆP
- ${profile.careerObjective.shortTerm.vi}
- ${profile.careerObjective.longTerm.vi}

HỌC VẤN
- ${RESUME_DATA.education[0].school.vi} (${RESUME_DATA.education[0].period})
  ${RESUME_DATA.education[0].degree.vi}
  ${RESUME_DATA.education[0].details.vi.join(' ')}

KINH NGHIỆM LÀM VIỆC
${RESUME_DATA.workExperience
  .map(
    (exp) =>
      `- ${exp.role.vi} — ${exp.company} (${exp.period.vi})
  Quy trình: ${exp.workflow.vi} | Tech: ${exp.environment}
  ${exp.bullets.vi.map((b) => `* ${b}`).join('\n  ')}`
  )
  .join('\n')}

KỸ NĂNG CHUYÊN MÔN CHUẨN ATS
${RESUME_DATA.atsSkillGroups.map((g) => `- ${g.category.vi}: ${g.items.vi}`).join('\n')}

SẢN PHẨM WEB THẬT ĐANG CHẠY
${RESUME_DATA.projects
  .map((p, idx) => `${idx + 1}. ${p.name} (${p.url})\n   - ${p.outcome.vi}`)
  .join('\n')}`
      : `HOANG DANG QUANG (JACKDEV) — ${profile.title.en}
Date of Birth: ${profile.birthDate} (${profile.gender.en}) | Hometown: ${profile.hometown.en}
Work Location: ${profile.workLocation.en}
Email: ${profile.email} | GitHub: ${profile.githubDisplay} | Portfolio: ${profile.portfolioDisplay}

CAREER OBJECTIVE
- ${profile.careerObjective.shortTerm.en}
- ${profile.careerObjective.longTerm.en}

EDUCATION
- ${RESUME_DATA.education[0].school.en} (${RESUME_DATA.education[0].period})
  ${RESUME_DATA.education[0].degree.en}
  ${RESUME_DATA.education[0].details.en.join(' ')}

WORK EXPERIENCE
${RESUME_DATA.workExperience
  .map(
    (exp) =>
      `- ${exp.role.en} — ${exp.company} (${exp.period.en})
  Workflow: ${exp.workflow.en} | Stack: ${exp.environment}
  ${exp.bullets.en.map((b) => `* ${b}`).join('\n  ')}`
  )
  .join('\n')}

ATS TECHNICAL SKILLS
${RESUME_DATA.atsSkillGroups.map((g) => `- ${g.category.en}: ${g.items.en}`).join('\n')}

LIVE PRODUCTION WEBSITES
${RESUME_DATA.projects
  .map((p, idx) => `${idx + 1}. ${p.name} (${p.url})\n   - ${p.outcome.en}`)
  .join('\n')}`;

  const handlePrintCv = () => {
    audioEngine.playClick();
    if (typeof window.print === 'function') {
      window.print();
    }
  };

  const handleCopyCv = async () => {
    audioEngine.playClick();
    try {
      await navigator.clipboard.writeText(plainTextCv);
      toast.success(
        locale === 'vi'
          ? 'Đã sao chép CV chuẩn ATS vào clipboard!'
          : 'Copied plain-text ATS resume to clipboard!'
      );
    } catch {
      toast.error(locale === 'vi' ? 'Không thể sao chép tự động.' : 'Copy failed.');
    }
  };

  const handleInviteInterview = () => {
    audioEngine.playClick();
    setPrefilledQuote({
      projectTitle:
        locale === 'vi'
          ? 'Mời phỏng vấn vị trí Full-Stack / Software Engineer'
          : 'Interview Invitation · Full-Stack / Software Engineer',
      notes:
        locale === 'vi'
          ? 'Chào Hoàng Đăng Quang (JackDEV), bộ phận tuyển dụng muốn trao đổi về cơ hội hợp tác / phỏng vấn vị trí Kỹ sư Phần mềm.'
          : 'Hi Hoang Dang Quang (JackDEV), our engineering team would like to schedule a technical interview.',
    });
    setOpen(false);
    window.setTimeout(() => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="no-print fixed inset-0 z-50 bg-[#0A2540]/60 backdrop-blur-xs" />
        <Dialog.Content
          data-testid="recruiter-dossier-modal"
          data-fullscreen={isFullscreen ? 'true' : 'false'}
          className={
            isFullscreen
              ? 'fixed inset-0 z-50 flex flex-col overflow-hidden bg-white text-[#0A2540]'
              : 'fixed inset-3 z-50 mx-auto flex max-w-[1040px] flex-col overflow-hidden rounded-2xl border border-[#0A2540]/15 bg-white text-[#0A2540] shadow-2xl md:inset-8'
          }
        >
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#0A2540]/12 bg-white px-5 py-4 sm:px-8">
            <div>
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-[#0284C7]" />
                <Dialog.Title className="font-display text-lg font-bold text-[#0A2540] sm:text-xl">
                  {copy.title}
                </Dialog.Title>
              </div>
              <p className="mt-0.5 text-xs text-[#335470] sm:text-sm">{copy.subtitle}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="recruiter-print-cv-btn"
                onClick={handlePrintCv}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3 py-1.5 text-xs font-semibold text-[#0A2540] hover:border-[#0284C7] hover:text-[#0284C7] whitespace-nowrap shrink-0 sm:text-sm"
              >
                <Printer className="h-4 w-4 text-[#0284C7]" />
                <span>{copy.printBtn}</span>
              </button>

              <button
                type="button"
                data-testid="recruiter-invite-btn"
                onClick={handleInviteInterview}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1] whitespace-nowrap shrink-0 sm:text-sm"
              >
                <CalendarClock className="h-4 w-4" />
                <span>{copy.inviteBtn}</span>
              </button>

              <Dialog.Close
                data-testid="recruiter-close-btn"
                aria-label="Close dossier"
                className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] p-2 text-[#335470] hover:text-[#0A2540]"
              >
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
          </div>

          <div className="studio-scroll flex-1 overflow-y-auto bg-[#F4FAFF] p-5 sm:p-8">
            <Tabs.Root
              value={activeTab}
              onValueChange={(v) => setActiveTab(v === 'cv' ? 'cv' : 'brief')}
              className={isFullscreen ? 'mx-auto max-w-[980px] space-y-5' : 'space-y-5'}
            >
              <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#0A2540]/12 pb-3">
                <Tabs.List className="flex gap-1.5 rounded-lg bg-[#E0F2FE]/80 p-1">
                  <Tabs.Trigger
                    value="brief"
                    data-testid="recruiter-tab-brief"
                    className="rounded-md px-3.5 py-1.5 text-xs font-semibold text-[#335470] transition-colors data-[state=active]:bg-white data-[state=active]:text-[#0284C7] data-[state=active]:shadow-xs sm:text-sm"
                  >
                    {copy.tabs.brief}
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    value="cv"
                    data-testid="recruiter-tab-cv"
                    className="rounded-md px-3.5 py-1.5 text-xs font-semibold text-[#335470] transition-colors data-[state=active]:bg-white data-[state=active]:text-[#0284C7] data-[state=active]:shadow-xs sm:text-sm"
                  >
                    {copy.tabs.cv}
                  </Tabs.Trigger>
                </Tabs.List>

                <span className="font-mono-tech text-xs font-medium text-[#0284C7]">
                  {copy.availability}
                </span>
              </div>

              <Tabs.Content value="brief" className="space-y-6">
                {/* 4 KPI Strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {copy.headlineMetrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-[#0A2540]/12 bg-white p-4"
                    >
                      <div className="font-mono-tech text-2xl font-bold text-[#0284C7] sm:text-3xl">
                        {m.value}
                      </div>
                      <div className="mt-1 text-xs font-medium text-[#335470] sm:text-sm">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Experience & Education Snapshot */}
                <div className="rounded-xl border border-[#0A2540]/12 bg-white p-5">
                  <h3 className="font-display text-base font-bold text-[#0A2540] sm:text-lg">
                    {locale === 'vi'
                      ? 'Học vấn & Kinh nghiệm Thực chiến'
                      : 'Education & Production Experience'}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
                    <div className="border-t border-[#0A2540]/10 pt-3">
                      <div className="font-semibold text-[#0A2540]">
                        {RESUME_DATA.education[0].school[locale]}
                      </div>
                      <div className="font-mono-tech text-xs text-[#0284C7]">
                        {RESUME_DATA.education[0].degree[locale]} · {RESUME_DATA.education[0].period}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#335470]">
                        {RESUME_DATA.education[0].details[locale][0]}
                      </p>
                    </div>
                    {RESUME_DATA.workExperience.map((exp) => (
                      <div key={exp.id} className="border-t border-[#0A2540]/10 pt-3">
                        <div className="font-semibold text-[#0A2540]">{exp.company}</div>
                        <div className="font-mono-tech text-xs text-[#0284C7]">
                          {exp.period[locale]}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#335470]">
                          {exp.bullets[locale][1] || exp.bullets[locale][0]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real Production Case Impact */}
                <div>
                  <h3 className="font-display text-base font-bold text-[#0A2540] sm:text-lg">
                    {locale === 'vi'
                      ? 'Dự án thật & Chỉ số triển khai'
                      : 'Verified Production Projects & Impact'}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-col justify-between rounded-xl border border-[#0A2540]/12 bg-white p-5"
                      >
                        <div>
                          <div className="text-xs font-medium text-[#335470]">
                            {p.clientName} · {p.year} · Lighthouse {p.lighthouseScore}/100
                          </div>
                          <h4 className="mt-1 font-display text-lg font-bold text-[#0A2540]">
                            {locale === 'vi' ? p.titleVi : p.titleEn}
                          </h4>
                          <p className="mt-2 text-sm leading-relaxed text-[#335470]">
                            {locale === 'vi' ? p.resultVi : p.resultEn}
                          </p>
                          <div className="mt-3 font-mono-tech text-xs text-[#0284C7]">
                            {p.techStack.join(' · ')}
                          </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-3 border-t border-[#0A2540]/10 pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              setSelectedProjectId(p.id);
                            }}
                            className="text-xs font-semibold text-[#0284C7] hover:underline"
                          >
                            {locale === 'vi' ? 'Mở Live Preview' : 'Open Live Preview'}
                          </button>
                          {p.liveUrl && (
                            <a
                              href={p.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A2540] hover:text-[#0284C7]"
                            >
                              <span>{locale === 'vi' ? 'Mở tab mới' : 'External URL'}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Tabs.Content>

              <Tabs.Content value="cv" className="space-y-4">
                <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0A2540]/12 bg-white px-4 py-3 text-xs text-[#335470]">
                  <span>
                    {locale === 'vi'
                      ? 'Bố cục CV 1 trang A4 chuẩn ATS — nhấn "In / Lưu CV PDF" và chọn Save as PDF.'
                      : 'ATS-friendly 1-page A4 resume — click "Print / Save PDF" and choose Save as PDF.'}
                  </span>
                  <button
                    type="button"
                    data-testid="recruiter-copy-cv-btn"
                    onClick={() => void handleCopyCv()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3 py-1.5 font-semibold text-[#0284C7] hover:border-[#0284C7]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copy.copyCvBtn}</span>
                  </button>
                </div>

                {/* Printable ATS A4 CV Document (ITviec Template #4 Inspired) */}
                <article
                  id="ats-printable-cv"
                  data-testid="ats-printable-cv"
                  className="mx-auto max-w-[820px] overflow-hidden rounded-xl border border-[#0A2540]/15 bg-white text-[#0A2540] shadow-xs"
                >
                  <div className="bg-[#061A2E] px-6 py-5 text-white sm:px-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#38BDF8]">
                          <img
                            src={profile.avatarUrl}
                            alt={profile.fullName}
                            style={{ objectPosition: '50% 58%' }}
                            className="h-full w-full scale-[1.12] origin-[50%_58%] object-cover"
                          />
                        </div>
                        <div>
                          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                            {profile.fullName} ({profile.alias})
                          </h2>
                          <p className="mt-0.5 text-xs font-semibold text-[#38BDF8] sm:text-sm">
                            {profile.title[locale]}
                          </p>
                          <p className="mt-1 font-mono-tech text-[11px] text-[#E8F3FC]">
                            {cvCopy.dobLabel}: {profile.birthDate} ({profile.gender[locale]}) ·{' '}
                            {profile.hometown[locale]}
                          </p>
                        </div>
                      </div>
                      <div className="font-mono-tech text-[11px] leading-relaxed text-[#E8F3FC] sm:text-right">
                        <p>{profile.email}</p>
                        <p>{profile.githubDisplay}</p>
                        <p>{profile.portfolioDisplay}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-6 sm:p-8">
                    {/* Career Objective */}
                    <section>
                      <h3 className="border-b border-[#061A2E]/20 pb-1 font-mono-tech text-xs font-bold uppercase tracking-wider text-[#061A2E]">
                        {cvCopy.objectiveTitle}
                      </h3>
                      <div className="mt-2 space-y-1 text-xs leading-relaxed text-[#335470] sm:text-sm">
                        <p>{profile.careerObjective.shortTerm[locale]}</p>
                        <p>{profile.careerObjective.longTerm[locale]}</p>
                      </div>
                    </section>

                    {/* Education */}
                    <section>
                      <h3 className="border-b border-[#061A2E]/20 pb-1 font-mono-tech text-xs font-bold uppercase tracking-wider text-[#061A2E]">
                        {cvCopy.educationTitle}
                      </h3>
                      {RESUME_DATA.education.map((edu, i) => (
                        <div key={i} className="mt-2 text-xs sm:text-sm">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <strong className="text-[#061A2E]">
                              {edu.school[locale]} — {edu.degree[locale]}
                            </strong>
                            <span className="font-mono-tech text-xs font-semibold text-[#025891]">
                              {edu.period}
                            </span>
                          </div>
                          <p className="mt-1 leading-relaxed text-[#335470]">
                            {edu.details[locale][0]}
                          </p>
                        </div>
                      ))}
                    </section>

                    {/* Work Experience */}
                    <section>
                      <h3 className="border-b border-[#061A2E]/20 pb-1 font-mono-tech text-xs font-bold uppercase tracking-wider text-[#061A2E]">
                        {cvCopy.experienceTitle}
                      </h3>
                      <div className="mt-2.5 space-y-3.5 text-xs sm:text-sm">
                        {RESUME_DATA.workExperience.map((exp) => (
                          <div key={exp.id}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <strong className="text-[#061A2E]">
                                {exp.role[locale]} · {exp.company}
                              </strong>
                              <span className="font-mono-tech text-xs font-semibold text-[#991E0D]">
                                {exp.period[locale]}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono-tech text-[11px] text-[#024B7D]">
                              {exp.workflow[locale]} · {exp.environment}
                            </p>
                            <ul className="mt-1 space-y-0.5 text-[#335470]">
                              {exp.bullets[locale].map((bullet, bIdx) => (
                                <li key={bIdx}>• {bullet}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* ATS Technical Skills */}
                    <section>
                      <h3 className="border-b border-[#061A2E]/20 pb-1 font-mono-tech text-xs font-bold uppercase tracking-wider text-[#061A2E]">
                        {cvCopy.atsSkillsTitle}
                      </h3>
                      <div className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2 sm:text-sm">
                        {RESUME_DATA.atsSkillGroups.map((group, idx) => (
                          <p key={idx} className="leading-relaxed text-[#335470]">
                            <strong className="text-[#061A2E]">{group.category[locale]}: </strong>
                            {group.items[locale]}
                          </p>
                        ))}
                      </div>
                    </section>

                    {/* Live Production Websites */}
                    <section>
                      <h3 className="border-b border-[#061A2E]/20 pb-1 font-mono-tech text-xs font-bold uppercase tracking-wider text-[#061A2E]">
                        {cvCopy.projectsTitle}
                      </h3>
                      <div className="mt-2 space-y-2 text-xs sm:text-sm">
                        {RESUME_DATA.projects.map((proj) => (
                          <div key={proj.id}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <strong className="text-[#061A2E]">
                                {proj.name} ({proj.displayUrl})
                              </strong>
                              <span className="font-mono-tech text-xs text-[#025891]">
                                Lighthouse {proj.lighthouseScore}/100 · {proj.loadTimeDisplay} ·{' '}
                                {proj.fpsTarget} FPS
                              </span>
                            </div>
                            <p className="text-[#335470]">{proj.outcome[locale]}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </article>
              </Tabs.Content>
            </Tabs.Root>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
