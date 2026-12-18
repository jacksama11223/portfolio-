import {
  Check,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { getCopy } from '../../data/i18n';
import { RESUME_DATA } from '../../data/resumeData';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { KineticHeading } from '../motion/KineticHeading';

export function InteractiveCVSection() {
  const locale = usePortfolioStore((s) => s.locale);
  const copy = getCopy(locale).cvSection;
  const profile = RESUME_DATA.profile;
  const [copied, setCopied] = useState(false);

  const handlePrint = () => {
    audioEngine.playClick();
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleCopyLink = async () => {
    audioEngine.playClick();
    try {
      const url = `${window.location.origin}${window.location.pathname}#curriculum-vitae`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // fallback
    }
  };

  const scrollToComparison = () => {
    audioEngine.playClick();
    document.getElementById('comparison-lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="curriculum-vitae"
      data-testid="interactive-cv-section"
      className="relative z-10 px-4 py-12 sm:px-6 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Section Header with Actions */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#061A2E]/14 pb-5 sm:gap-6 sm:pb-8 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="font-mono-tech text-xs font-semibold text-[#991E0D] sm:text-base">
              {copy.kicker}
            </p>
            <KineticHeading
              as="h2"
              text={copy.title}
              className="mt-1.5 font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#061A2E] text-balance sm:mt-2 sm:text-6xl lg:text-7xl"
            />
            <p className="mt-2 text-sm text-[#183D5D] sm:mt-3 sm:text-lg">
              {copy.subcopy}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="print-cv-btn"
              onClick={handlePrint}
              onMouseEnter={() => audioEngine.playHover()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#061A2E] px-4 py-2.5 text-xs font-semibold text-[#E8F3FC] shadow-sm transition-all hover:bg-[#024B7D] active:scale-95 sm:px-5 sm:py-3 sm:text-sm whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-[#38BDF8]" />
              <span>{copy.printBtn}</span>
            </button>

            <button
              type="button"
              data-testid="copy-cv-link-btn"
              onClick={handleCopyLink}
              onMouseEnter={() => audioEngine.playHover()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#061A2E]/20 bg-[#F3F9FE]/95 px-3.5 py-2.5 text-xs font-semibold text-[#061A2E] transition-colors hover:border-[#025891] hover:text-[#024B7D] active:scale-95 sm:px-4 sm:py-3 sm:text-sm whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-700">{copy.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#025891]" />
                  <span>{copy.shareBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Candidate Profile Hero Banner */}
        <div className="mt-6 rounded-2xl border border-[#061A2E]/14 bg-gradient-to-br from-[#F3F9FE] via-[#E8F3FC] to-[#D7ECFC] p-5 shadow-sm sm:mt-8 sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-8">
            {/* Candidate Photo */}
            <div className="relative shrink-0 self-center md:self-start">
              <div className="relative h-28 w-28 overflow-hidden rounded-2xl border-2 border-[#025891]/30 shadow-md sm:h-36 sm:w-36">
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  loading="eager"
                  className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-105"
                  onError={(e) => {
                    // Fallback to initials if image path fails
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="absolute -bottom-2 -right-2 rounded-full border border-white bg-[#025891] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white shadow">
                CS · 2024
              </div>
            </div>

            {/* Candidate Details */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#991E0D]">
                <span>{profile.alias}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.title[locale]}</span>
              </div>

              <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#061A2E] sm:text-4xl">
                {profile.fullName}
              </h3>

              <p className="mt-1 font-medium text-[#024B7D] sm:text-lg">
                {profile.subTitle[locale]}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-[#183D5D] sm:text-base">
                {profile.summary[locale]}
              </p>

              {/* Contact and Links */}
              <div className="mt-4 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs font-medium text-[#183D5D] sm:text-sm">
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-[#025891]"
                >
                  <Mail className="h-4 w-4 text-[#025891]" />
                  <span>{profile.email}</span>
                </a>
                <span aria-hidden="true" className="text-[#061A2E]/20">
                  ·
                </span>
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-[#025891]"
                >
                  <Code2 className="h-4 w-4 text-[#025891]" />
                  <span>{profile.githubDisplay}</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
                <span aria-hidden="true" className="text-[#061A2E]/20">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#183D5D]">
                  <MapPin className="h-4 w-4 text-[#991E0D]" />
                  <span>{profile.location[locale]}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#061A2E]/10 pt-5 sm:grid-cols-4 sm:gap-4 sm:pt-6">
            {profile.quickMetrics.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#061A2E]/8 bg-white/70 p-3 backdrop-blur-sm sm:p-4"
              >
                <div className="font-mono-tech text-[11px] font-semibold text-[#183D5D] sm:text-xs">
                  {m.label[locale]}
                </div>
                <div className="mt-1 font-display text-base font-bold text-[#061A2E] sm:text-xl">
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2-Column Responsive Body */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Education & Skills Matrix (5 Cols) */}
          <div className="flex flex-col gap-8 lg:col-span-5">
            {/* Education Card */}
            <div className="rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 border-b border-[#061A2E]/10 pb-3">
                <GraduationCap className="h-5 w-5 text-[#025891]" />
                <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                  {copy.educationTitle}
                </h4>
              </div>

              {RESUME_DATA.education.map((edu, idx) => (
                <div key={idx} className="mt-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h5 className="font-bold text-[#061A2E] sm:text-lg">
                        {edu.degree[locale]}
                      </h5>
                      <p className="text-xs font-semibold text-[#025891] sm:text-sm">
                        {edu.school[locale]}
                      </p>
                    </div>
                    <span className="rounded-md bg-[#061A2E]/8 px-2 py-0.5 font-mono-tech text-xs font-semibold text-[#061A2E]">
                      {edu.period}
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-lg border border-[#025891]/20 bg-[#E8F3FC]/70 p-3">
                    <span className="font-mono-tech text-xs font-bold text-[#024B7D]">
                      {copy.majorLabel}
                    </span>{' '}
                    <span className="text-xs font-semibold text-[#061A2E]">
                      {edu.major[locale]}
                    </span>
                  </div>

                  <ul className="mt-3.5 space-y-2 text-xs leading-relaxed text-[#183D5D] sm:text-sm">
                    {edu.details[locale].map((d, dIdx) => (
                      <li key={dIdx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#025891]" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Skills Matrix Card */}
            <div className="rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 border-b border-[#061A2E]/10 pb-3">
                <Cpu className="h-5 w-5 text-[#025891]" />
                <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                  {copy.skillsTitle}
                </h4>
              </div>

              <div className="mt-4 space-y-5">
                {RESUME_DATA.skills.map((cat, cIdx) => (
                  <div key={cIdx} className="space-y-2">
                    <div className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#991E0D]">
                      {cat.title[locale]}
                    </div>
                    <div className="space-y-2">
                      {cat.skills.map((s, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-lg border border-[#061A2E]/8 bg-white/60 p-2.5 transition-colors hover:border-[#025891]/30 hover:bg-white"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#061A2E] sm:text-sm">
                              {s.name}
                            </span>
                            <span className="font-mono-tech text-[11px] font-semibold text-[#024B7D]">
                              {s.level}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#061A2E]/8">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#025891] to-[#38BDF8]"
                              style={{ width: `${s.level}%` }}
                            />
                          </div>
                          {s.note && (
                            <p className="mt-1.5 text-[11px] text-[#475569]">
                              {s.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Live Production Projects & Experience (7 Cols) */}
          <div className="flex flex-col gap-8 lg:col-span-7">
            {/* Experience with Live Websites */}
            <div className="rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-[#061A2E]/10 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[#025891]" />
                  <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                    {copy.projectsTitle}
                  </h4>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {copy.viewLiveBadge}
                </span>
              </div>

              <div className="mt-5 space-y-6">
                {RESUME_DATA.projects.map((proj) => (
                  <div
                    key={proj.id}
                    data-testid={`cv-project-${proj.id}`}
                    className="group rounded-xl border border-[#061A2E]/12 bg-white/80 p-4 transition-all hover:border-[#025891] hover:shadow-md sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-display text-base font-bold text-[#061A2E] sm:text-xl group-hover:text-[#025891]">
                            {proj.name}
                          </h5>
                          <span className="font-mono-tech text-xs text-[#024B7D]">
                            ({proj.displayUrl})
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#025891] sm:text-sm">
                          {proj.role[locale]}
                        </p>
                      </div>

                      <span className="font-mono-tech text-xs text-[#475569] shrink-0">
                        {proj.period}
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#183D5D] sm:text-sm">
                      {proj.description[locale]}
                    </p>

                    {/* Highlights bullet points */}
                    <ul className="mt-3 space-y-1.5 text-xs text-[#334155]">
                      {proj.highlights[locale].map((h, hIdx) => (
                        <li key={hIdx} className="flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#025891]" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Tech Stack Tags */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      {proj.techStack.map((tech, tIdx) => (
                        <span
                          key={tIdx}
                          className="rounded-md border border-[#061A2E]/10 bg-[#F3F9FE] px-2 py-0.5 font-mono-tech text-[11px] font-medium text-[#061A2E]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {/* Interactive Direct Action Buttons */}
                    <div className="mt-4 flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#061A2E]/8">
                      <a
                        href={proj.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#025891] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#024B7D]"
                      >
                        <span>{copy.openLiveBtn}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={scrollToComparison}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#061A2E]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#061A2E] transition-colors hover:border-[#025891] hover:text-[#025891]"
                      >
                        <span>{copy.compareBtn}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Work & Delivery Experience */}
            <div className="rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-sm sm:p-6">
              <div className="border-b border-[#061A2E]/10 pb-3">
                <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                  {locale === 'vi' ? 'Kinh Nghiệm Nghề Nghiệp' : 'Professional Experience'}
                </h4>
              </div>

              {RESUME_DATA.experience.map((exp, eIdx) => (
                <div key={eIdx} className="mt-4">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                    <h5 className="font-bold text-[#061A2E] sm:text-base">
                      {exp.position[locale]}
                    </h5>
                    <span className="font-mono-tech text-xs text-[#024B7D]">
                      {exp.period}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                    <span>{exp.company}</span>
                    <span>·</span>
                    <span>{exp.location[locale]}</span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#183D5D] sm:text-sm">
                    {exp.summary[locale]}
                  </p>

                  <ul className="mt-2.5 space-y-1.5 text-xs text-[#334155] sm:text-sm">
                    {exp.achievements[locale].map((ach, aIdx) => (
                      <li key={aIdx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#025891]" />
                        <span>{ach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Embedded Clean A4 Sheet for Print Mode Only */}
        <div
          data-testid="printable-cv-a4-sheet"
          className="printable-a4-sheet hidden print:block"
        >
          <div className="print-page bg-white p-6 text-[#0f172a]">
            {/* Print Header */}
            <div className="flex items-center justify-between border-b-2 border-[#003b64] pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="h-20 w-20 rounded-lg object-cover border border-slate-300"
                />
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#003b64]">
                    {profile.fullName}
                  </h1>
                  <p className="text-sm font-semibold text-slate-700">
                    {profile.title[locale]}
                  </p>
                  <p className="text-xs text-slate-500">
                    {profile.subTitle[locale]}
                  </p>
                </div>
              </div>

              <div className="text-right text-xs text-slate-600 space-y-0.5">
                <p>Email: {profile.email}</p>
                <p>Portfolio: {profile.portfolioDisplay}</p>
                <p>GitHub: {profile.githubDisplay}</p>
                <p>{profile.location[locale]}</p>
              </div>
            </div>

            {/* Summary */}
            <div className="mt-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#003b64] border-b border-slate-200 pb-0.5">
                {locale === 'vi' ? 'Tóm Tắt Năng Lực' : 'Executive Summary'}
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                {profile.summary[locale]}
              </p>
            </div>

            {/* 2-Column Print Layout */}
            <div className="mt-3 grid grid-cols-12 gap-4">
              {/* Left Column (5 Cols): Education & Skills */}
              <div className="col-span-5 space-y-3">
                {/* Education */}
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#003b64] border-b border-slate-200 pb-0.5">
                    {locale === 'vi' ? 'Học Vấn' : 'Education'}
                  </h2>
                  {RESUME_DATA.education.map((edu, idx) => (
                    <div key={idx} className="mt-1 text-[11px]">
                      <div className="font-bold text-slate-800">
                        {edu.degree[locale]}
                      </div>
                      <div className="text-slate-600 font-medium">
                        {edu.school[locale]} ({edu.period})
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {edu.details[locale][0]}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Skills */}
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#003b64] border-b border-slate-200 pb-0.5">
                    {locale === 'vi' ? 'Kỹ Năng Kỹ Thuật' : 'Technical Skills'}
                  </h2>
                  <div className="mt-1 space-y-2 text-[10px]">
                    <div>
                      <span className="font-bold text-slate-800">Languages: </span>
                      <span className="text-slate-700">TypeScript, JavaScript (ESNext), Python, HTML5, CSS3</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800">3D & Creative: </span>
                      <span className="text-slate-700">Three.js, React Three Fiber, GLSL Shaders, GSAP, Lenis</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800">Frontend & Cloud: </span>
                      <span className="text-slate-700">React 18/19, Tailwind CSS, Node.js, Express, Firebase Firestore</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800">Computer Science: </span>
                      <span className="text-slate-700">Data Structures & Algorithms, Performance 60 FPS, Git</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column (7 Cols): Real Production Projects */}
              <div className="col-span-7 space-y-3">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#003b64] border-b border-slate-200 pb-0.5">
                    {locale === 'vi' ? 'Dự Án Sản Phẩm Thật' : 'Live Production Projects'}
                  </h2>

                  <div className="mt-1.5 space-y-2.5">
                    {RESUME_DATA.projects.map((proj) => (
                      <div key={proj.id} className="text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            {proj.name} — <span className="font-mono text-[10px] text-blue-700 underline">{proj.url}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {proj.period}
                          </span>
                        </div>
                        <div className="text-[10px] font-semibold text-slate-700">
                          {proj.role[locale]}
                        </div>
                        <p className="text-[10px] leading-tight text-slate-600 mt-0.5">
                          {proj.description[locale]}
                        </p>
                        <div className="text-[9px] text-slate-500 font-mono mt-0.5">
                          Stack: {proj.techStack.join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Experience */}
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#003b64] border-b border-slate-200 pb-0.5">
                    {locale === 'vi' ? 'Kinh Nghiệm Thực Chiến' : 'Work Experience'}
                  </h2>
                  <div className="mt-1 text-[11px]">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{RESUME_DATA.experience[0].position[locale]}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{RESUME_DATA.experience[0].period}</span>
                    </div>
                    <div className="text-[10px] text-slate-600">
                      {RESUME_DATA.experience[0].company}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">
                      · {RESUME_DATA.experience[0].achievements[locale][0]}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Print Footer */}
            <div className="mt-4 border-t border-slate-300 pt-2 text-center text-[9px] text-slate-400">
              Hoàng Đăng Quang · JackDEV Portfolio & Verified Live CV · {profile.portfolioDisplay}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
