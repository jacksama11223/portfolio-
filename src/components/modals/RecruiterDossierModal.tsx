import { Briefcase, CalendarClock, Copy, ExternalLink, Printer, X } from 'lucide-react';
import { Dialog, Tabs } from 'radix-ui';
import { toast } from 'sonner';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioProject } from '../../types/portfolio';

interface RecruiterDossierModalProps {
  projects: PortfolioProject[];
}

export function RecruiterDossierModal({ projects }: RecruiterDossierModalProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const open = usePortfolioStore((s) => s.recruiterModalOpen);
  const setOpen = usePortfolioStore((s) => s.setRecruiterModalOpen);
  const setSelectedProjectId = usePortfolioStore((s) => s.setSelectedProjectId);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);
  const copy = getCopy(locale).recruiter;

  const plainTextCv =
    locale === 'vi'
      ? `HOÀNG ĐĂNG QUANG (JACKDEV) — KỸ SƯ PHẦN MỀM · KHOA HỌC MÁY TÍNH
Email: jacktayden@gmail.com | Địa điểm: TP.HCM & Nha Trang (Remote / On-site / Hybrid)
Học vấn: Cử nhân Khoa học Máy tính (Computer Science)

TÓM TẮT NĂNG LỰC
- Cử nhân Khoa học Máy tính với tư duy thuật toán vững chắc và chuyên sâu phát triển ứng dụng React, TypeScript và WebGL 3D 60 FPS.
- Chuyên chuyển đổi hệ thống thiết kế Figma thành mã nguồn sạch đạt chuẩn Lighthouse 99/100, tốc độ tải < 1.0s.

KỸ NĂNG CHUYÊN MÔN
- Core Frontend: React, TypeScript, Tailwind CSS, Zustand, TanStack Query.
- 3D & Creative: Three.js, React Three Fiber, GLSL Shaders, GSAP ScrollTrigger, Lenis.
- Computer Science: Cấu trúc dữ liệu & Giải thuật (DSA), Tối ưu bộ nhớ đệm và GPU, Kiến trúc hệ thống.
- Backend & Cloud: Node.js, Express, Firebase Firestore, Vercel Serverless.

SẢN PHẨM TIÊU BIỂU
1. Hậu Tận Thế — Web Game & Cẩm Nang Tương Tác 3D (https://hautanthe.vercel.app/)
   - Xây dựng trải nghiệm đồ họa tương tác 60 FPS, Lighthouse 99/100, thích ứng 100% mọi màn hình.
2. Duc English — Nền Tảng Học Tiếng Anh Trực Tuyến (https://ducenglish.vercel.app)
   - Chuyển đổi thiết kế Figma 1:1, hệ thống luyện phản xạ âm thanh, tải trang dưới 1 giây.
3. JackDEV 3D Portfolio — Single-Canvas WebGL Studio (https://jackdev-seven.vercel.app/)
   - Quả địa cầu tương tác 3D, mô phỏng chất lỏng chuột và phòng đối chiếu Figma ↔ Web.`
      : `HOANG DANG QUANG (JACKDEV) — SOFTWARE ENGINEER · COMPUTER SCIENCE
Email: jacktayden@gmail.com | Location: Ho Chi Minh City & Nha Trang (Remote / On-site / Hybrid)
Education: Bachelor of Science in Computer Science

EXECUTIVE SUMMARY
- Computer Science graduate with strong algorithmic foundation and expertise in production React, TypeScript, and 60 FPS WebGL 3D web apps.
- Proven track record translating Figma design systems into 99/100 Lighthouse production applications with sub-second page loads.

CORE TECHNICAL STACK
- Frontend & State: React, TypeScript, Tailwind CSS, Zustand, TanStack Query.
- 3D & Motion: Three.js, React Three Fiber, GLSL Shaders, GSAP ScrollTrigger, Lenis.
- Computer Science: Data Structures & Algorithms, GPU/Memory Optimization, System Architecture.
- Backend & Cloud: Node.js, Express, Firebase Firestore, Vercel Serverless.

PRODUCTION HIGHLIGHTS
1. Hậu Tận Thế — Interactive 3D Survival Guide Web App (https://hautanthe.vercel.app/)
   - Shipped 60 FPS spatial graphics, 99/100 Lighthouse, and responsive mobile-to-4K viewports.
2. Duc English — Interactive English Learning Platform (https://ducenglish.vercel.app)
   - Pixel-perfect 1:1 Figma translation, Web Audio feedback loop, sub-second loads.
3. JackDEV 3D Portfolio — Single-Canvas WebGL Studio (https://jackdev-seven.vercel.app/)
   - Interactive 3D globe, fluid solver, and side-by-side Figma vs Live Web laboratory.`;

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
          ? 'Mời phỏng vấn vị trí Senior Frontend / Product Engineer'
          : 'Interview Invitation · Senior Frontend / Product Engineer',
      notes:
        locale === 'vi'
          ? 'Chào JackDEV, bộ phận tuyển dụng muốn trao đổi về cơ hội hợp tác / phỏng vấn vị trí Frontend Engineer.'
          : 'Hi JackDEV, our engineering team would like to schedule a technical interview.',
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
          className="fixed inset-3 z-50 mx-auto flex max-w-[1040px] flex-col overflow-hidden rounded-2xl border border-[#0A2540]/15 bg-white text-[#0A2540] shadow-2xl md:inset-8"
        >
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#0A2540]/12 px-5 py-4 sm:px-6">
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
                aria-label="Close dossier"
                className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] p-2 text-[#335470] hover:text-[#0A2540]"
              >
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
          </div>

          <div className="studio-scroll flex-1 overflow-y-auto bg-[#F4FAFF] p-5 sm:p-6">
            <Tabs.Root defaultValue="brief" className="space-y-5">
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
                          <div className="mt-3 text-xs font-mono-tech text-[#0284C7]">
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

                {/* Enterprise Competency Breakdown */}
                <div className="rounded-xl border border-[#0A2540]/12 bg-white p-5">
                  <h3 className="font-display text-base font-bold text-[#0A2540] sm:text-lg">
                    {locale === 'vi'
                      ? 'Năng lực Kỹ thuật Doanh nghiệp (Production Libraries)'
                      : 'Enterprise Engineering Stack (Production Libraries)'}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div className="border-t border-[#0A2540]/10 pt-3">
                      <div className="font-semibold text-[#0A2540]">
                        {locale === 'vi' ? 'Bảng dữ liệu & Phân quyền' : 'Data Grids & RBAC'}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#335470] sm:text-sm">
                        TanStack Table v8 · TanStack Query · Zustand · Role-based UI Guards
                      </p>
                    </div>
                    <div className="border-t border-[#0A2540]/10 pt-3">
                      <div className="font-semibold text-[#0A2540]">
                        {locale === 'vi' ? 'Biểu mẫu & Xác thực Dữ liệu' : 'Forms & Schema Validation'}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#335470] sm:text-sm">
                        React Hook Form · Zod · Multi-step validation · Accessible Radix Primitives
                      </p>
                    </div>
                    <div className="border-t border-[#0A2540]/10 pt-3">
                      <div className="font-semibold text-[#0A2540]">
                        {locale === 'vi' ? 'Trực quan hóa & Tìm kiếm nhanh' : 'BI Charts & Command Search'}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#335470] sm:text-sm">
                        Recharts KPI Analytics · Command-K (`cmdk`) · Tabular Financials
                      </p>
                    </div>
                    <div className="border-t border-[#0A2540]/10 pt-3">
                      <div className="font-semibold text-[#0A2540]">
                        {locale === 'vi' ? 'Backend, Auth & Triển khai' : 'Backend, Auth & Deployment'}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#335470] sm:text-sm">
                        Node.js / Express · Vercel Serverless APIs · Firebase Auth & Firestore
                      </p>
                    </div>
                  </div>
                </div>
              </Tabs.Content>

              <Tabs.Content value="cv" className="space-y-4">
                <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0A2540]/12 bg-white px-4 py-3 text-xs text-[#335470]">
                  <span>
                    {locale === 'vi'
                      ? 'Bố cục CV tối giản chuẩn máy đọc ATS — nhấn "In / Lưu CV PDF" và chọn Save as PDF.'
                      : 'ATS-friendly monochrome layout — click "Print / Save PDF" and choose Save as PDF.'}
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

                {/* Printable Monochrome ATS CV Document */}
                <article
                  id="ats-printable-cv"
                  data-testid="ats-printable-cv"
                  className="mx-auto max-w-[820px] rounded-xl border border-[#0A2540]/15 bg-white p-6 text-[#0A2540] shadow-xs sm:p-10"
                >
                  <header className="border-b border-[#0A2540]/20 pb-4">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-[#0A2540]">
                      Hoàng Đăng Quang (JackDEV)
                    </h2>
                    <p className="mt-0.5 text-sm font-semibold text-[#0284C7]">
                      {locale === 'vi'
                        ? 'Kỹ Sư Phần Mềm · Cử nhân Khoa học Máy tính'
                        : 'Software Engineer · B.S. in Computer Science'}
                    </p>
                    <p className="mt-1 font-mono-tech text-xs text-[#335470]">
                      jacktayden@gmail.com · TP.HCM & Nha Trang · github.com/jacksama11223
                    </p>
                  </header>

                  <section className="mt-5">
                    <h3 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#0A2540]">
                      {locale === 'vi' ? 'Tóm tắt chuyên môn' : 'Summary'}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#335470]">
                      {locale === 'vi'
                        ? 'Kỹ sư Frontend hơn 5 năm kinh nghiệm xây dựng hệ thống Dashboard B2B, cổng quản trị phân quyền RBAC, biểu mẫu nghiệp vụ phức tạp và giao diện chuyển đổi từ Figma với hiệu năng Lighthouse 99/100 và tốc độ tải dưới 1 giây.'
                        : 'Frontend Engineer with 5+ years delivering B2B analytics dashboards, RBAC workflow portals, schema-validated multi-step forms, and pixel-accurate Figma-to-React systems consistently scoring 99/100 Lighthouse.'}
                    </p>
                  </section>

                  <section className="mt-5">
                    <h3 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#0A2540]">
                      {locale === 'vi' ? 'Kỹ năng kỹ thuật' : 'Technical Skills'}
                    </h3>
                    <div className="mt-2 space-y-1.5 text-sm text-[#335470]">
                      <p>
                        <strong className="text-[#0A2540]">Frontend Core:</strong> React 19, TypeScript, Tailwind CSS v4, Zustand, TanStack Query, TanStack Table v8
                      </p>
                      <p>
                        <strong className="text-[#0A2540]">Enterprise Tooling:</strong> React Hook Form, Zod, Recharts, cmdk (Command Palette), Radix UI
                      </p>
                      <p>
                        <strong className="text-[#0A2540]">Motion & 3D:</strong> GSAP ScrollTrigger, Lenis, Three.js, React Three Fiber, GLSL Shaders
                      </p>
                      <p>
                        <strong className="text-[#0A2540]">Backend & Auth:</strong> Node.js, Express, Vercel Serverless Functions, Firebase Auth, Cloud Firestore
                      </p>
                    </div>
                  </section>

                  <section className="mt-5">
                    <h3 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#0A2540]">
                      {locale === 'vi' ? 'Dự án thực tế nổi bật' : 'Selected Production Experience'}
                    </h3>
                    <div className="mt-2.5 space-y-3.5 text-sm">
                      {projects.map((p) => (
                        <div key={p.id}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <strong className="text-[#0A2540]">
                              {locale === 'vi' ? p.titleVi : p.titleEn}
                            </strong>
                            <span className="font-mono-tech text-xs text-[#335470]">
                              {p.year} · Lighthouse {p.lighthouseScore}/100 · {p.loadTimeSec}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#335470] sm:text-sm">
                            {locale === 'vi' ? p.processVi : p.processEn}{' '}
                            {locale === 'vi' ? p.resultVi : p.resultEn}
                          </p>
                        </div>
                      ))}
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <strong className="text-[#0A2540]">
                            JackDEV 3D WebGL Studio &amp; Portfolio Admin Workspace
                          </strong>
                          <span className="font-mono-tech text-xs text-[#335470]">
                            2026 · React 19 + Three.js + Serverless API
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#335470] sm:text-sm">
                          {locale === 'vi'
                            ? 'Thiết kế quả địa cầu Three.js / GLSL shader tương tác thời gian thực, công cụ đối chiếu Figma ↔ Web trực tiếp và cổng quản trị bảo mật tích hợp Firestore + Serverless API.'
                            : 'Engineered real-time Three.js / GLSL globe stage, interactive Figma ↔ Web comparison lab, and authenticated portfolio admin workspace backed by Firestore & Serverless APIs.'}
                        </p>
                      </div>
                    </div>
                  </section>
                </article>
              </Tabs.Content>
            </Tabs.Root>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
