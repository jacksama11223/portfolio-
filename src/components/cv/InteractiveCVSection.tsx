import { useGSAP } from '@gsap/react';
import { animate } from 'animejs';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BarChart3,
  Briefcase,
  Calendar,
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
  Target,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getCopy } from '../../data/i18n';
import { RESUME_DATA } from '../../data/resumeData';
import { audioEngine } from '../../lib/audioEngine';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { KineticHeading } from '../motion/KineticHeading';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface InteractiveCVSectionProps {
  embeddedInHero?: boolean;
}

export function InteractiveCVSection({ embeddedInHero = false }: InteractiveCVSectionProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const copy = getCopy(locale).cvSection;
  const profile = RESUME_DATA.profile;
  const [copied, setCopied] = useState(false);

  const sectionRef = useRef<HTMLDivElement>(null);
  const loadCountRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [chartMounted, setChartMounted] = useState(false);

  const { ref: metricsInViewRef, inView: metricsInView } = useInView({
    triggerOnce: true,
    threshold: 0.15,
  });

  useEffect(() => {
    setChartMounted(true);
  }, []);

  const chartData = useMemo(
    () =>
      RESUME_DATA.projects.map((p) => ({
        name: p.name === 'JackDEV Studio & Globe' ? 'JackDEV 3D' : p.name,
        lighthouse: p.lighthouseScore,
        figma: p.figmaFidelity,
        loadSec: p.loadTimeSec,
      })),
    []
  );

  useEffect(() => {
    if (!metricsInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const anims: Array<{ revert?: () => void }> = [];
    RESUME_DATA.projects.forEach((proj, idx) => {
      const node = loadCountRefs.current[idx];
      if (!node) return;
      const state = { t: 0, score: 60 };
      const anim = animate(state, {
        t: proj.loadTimeSec,
        score: proj.lighthouseScore,
        duration: 780,
        delay: idx * 90,
        ease: 'outExpo',
        onUpdate: () => {
          node.textContent = `${state.score.toFixed(0)}/100 · ${state.t.toFixed(1)}s`;
        },
        onComplete: () => {
          node.textContent = `${proj.lighthouseScore}/100 · ${proj.loadTimeDisplay}`;
        },
      });
      anims.push(anim);
    });

    return () => {
      anims.forEach((a) => a.revert?.());
    };
  }, [metricsInView]);

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root) return;

      const cards = Array.from(root.querySelectorAll<HTMLElement>('.cv-stagger-card'));
      if (!cards.length) return;

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cards.forEach((c) => {
          c.style.opacity = '1';
          c.style.transform = 'none';
        });
        return;
      }

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const alreadyVisible = root.getBoundingClientRect().top <= window.innerHeight * 0.96;

        const tween = gsap.fromTo(
          cards,
          { y: 20, opacity: 0, willChange: 'transform, opacity' },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.07,
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform,willChange',
            onComplete: () => {
              cards.forEach((c) => {
                c.style.opacity = '1';
              });
            },
            ...(alreadyVisible
              ? {}
              : {
                  scrollTrigger: {
                    trigger: root,
                    start: 'top 92%',
                    once: true,
                    fastScrollEnd: true,
                    invalidateOnRefresh: true,
                  },
                }),
          }
        );

        let io: IntersectionObserver | null = null;
        if (!alreadyVisible && typeof IntersectionObserver !== 'undefined') {
          io = new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight * 0.95) {
                tween.play(0);
                cards.forEach((c) => {
                  c.style.opacity = '1';
                });
                io?.disconnect();
              }
            },
            { threshold: 0.02 }
          );
          io.observe(root);
        }

        return () => {
          tween.kill();
          io?.disconnect();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [locale] }
  );

  const handlePrint = () => {
    audioEngine.playClick();
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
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
      // clipboard fallback
    }
  };

  const scrollToComparison = () => {
    audioEngine.playClick();
    document.getElementById('comparison-lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      id="curriculum-vitae"
      ref={sectionRef}
      data-testid="interactive-cv-section"
      className={
        embeddedInHero
          ? 'mx-auto mt-10 w-full max-w-[1360px] border-t border-[#061A2E]/14 pt-8 sm:mt-14 sm:pt-12'
          : 'relative z-10 mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-24'
      }
    >
      {/* Top Section Heading & Print Controls */}
      <div className="flex flex-col justify-between gap-4 pb-5 sm:gap-5 sm:pb-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="font-mono-tech text-xs font-semibold text-[#991E0D] sm:text-sm">
            {copy.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.title}
            immediate={embeddedInHero}
            className="mt-1 font-display text-2xl font-bold leading-[1.12] tracking-tight text-[#061A2E] text-balance sm:mt-1.5 sm:text-4xl lg:text-5xl"
          />
          <p className="mt-2 text-sm leading-relaxed text-[#183D5D] sm:text-base">
            {copy.subcopy}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            data-testid="print-cv-btn"
            onClick={handlePrint}
            onMouseEnter={() => audioEngine.playHover()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#061A2E] px-4 py-2 text-xs font-semibold text-[#E8F3FC] shadow-sm transition-colors hover:bg-[#024B7D] active:scale-95 sm:px-5 sm:py-2.5 sm:text-sm whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4 text-[#38BDF8]" />
            <span>{copy.printBtn}</span>
          </button>

          <button
            type="button"
            data-testid="copy-cv-link-btn"
            onClick={handleCopyLink}
            onMouseEnter={() => audioEngine.playHover()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#061A2E]/22 bg-[#F3F9FE] px-3.5 py-2 text-xs font-semibold text-[#061A2E] transition-colors hover:border-[#025891] hover:text-[#024B7D] active:scale-95 sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                <span className="text-emerald-800">{copy.copied}</span>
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

      {/* ATS Template #4 Style Dark Navy Candidate Header Banner */}
      <div className="cv-stagger-card overflow-hidden rounded-2xl border border-[#061A2E]/18 bg-white shadow-sm">
        <div className="bg-[#061A2E] px-5 py-6 text-white sm:px-8 sm:py-7">
          <div className="flex flex-col items-center gap-5 md:flex-row md:items-center md:gap-8">
            {/* Circular Avatar Centered on Face */}
            <div
              data-testid="cv-avatar-frame"
              className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-[#025891] bg-[#0B2942] ring-2 ring-[#38BDF8]/40 shadow-md sm:h-32 sm:w-32"
            >
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                data-testid="cv-avatar-img"
                loading="eager"
                referrerPolicy="no-referrer"
                style={{ objectPosition: '50% 58%' }}
                className="h-full w-full scale-[1.12] origin-[50%_58%] object-cover transition-transform duration-500 hover:scale-[1.18]"
              />
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-mono-tech text-xs font-semibold text-[#38BDF8] md:justify-start">
                <span>{profile.alias}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.title[locale]}</span>
              </div>

              <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {profile.fullName}
              </h3>

              <p className="mt-0.5 text-xs font-medium text-[#BAE6FD] sm:text-sm">
                {profile.subTitle[locale]}
              </p>

              {/* Personal Info Grid Matching ATS Standards (DOB, Gender, Location, Email, GitHub) */}
              <div className="mt-3.5 grid grid-cols-1 gap-x-6 gap-y-1.5 font-mono-tech text-xs text-[#E8F3FC] sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center lg:gap-x-5">
                <span className="inline-flex items-center justify-center gap-1.5 md:justify-start">
                  <Calendar className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>
                    {profile.birthDate} · {profile.gender[locale]}
                  </span>
                </span>
                <span className="inline-flex items-center justify-center gap-1.5 md:justify-start">
                  <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{profile.workLocation[locale]}</span>
                </span>
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex items-center justify-center gap-1.5 transition-colors hover:text-[#38BDF8] md:justify-start"
                >
                  <Mail className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{profile.email}</span>
                </a>
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 transition-colors hover:text-[#38BDF8] md:justify-start"
                >
                  <Code2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{profile.githubDisplay}</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Career Objective Band Inside Same ATS Sheet Container */}
        <div className="border-t border-[#061A2E]/10 bg-[#F8FBFF] px-5 py-4 sm:px-8 sm:py-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#024B7D] sm:text-sm">
            <Target className="h-4 w-4 text-[#991E0D]" />
            <span>{copy.objectiveTitle}</span>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-3 text-xs leading-relaxed text-[#183D5D] md:grid-cols-2 md:gap-6 sm:text-sm">
            <p>{profile.careerObjective.shortTerm[locale]}</p>
            <p>{profile.careerObjective.longTerm[locale]}</p>
          </div>
        </div>
      </div>

      {/* Main 2-Column ATS Content: Left (Education + ATS Skills + Recharts) | Right (FPT Software + Upwork + Live Websites) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column (5 Cols) */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* 1. Education (Đại học Thái Bình Dương) */}
          <div
            data-testid="cv-education-card"
            className="cv-stagger-card rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-center gap-2 border-b border-[#061A2E]/12 pb-3">
              <GraduationCap className="h-4 w-4 text-[#025891] sm:h-5 sm:w-5" />
              <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                {copy.educationTitle}
              </h4>
            </div>

            {RESUME_DATA.education.map((edu, idx) => (
              <div key={idx} className="mt-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h5 className="font-bold text-[#061A2E] sm:text-base">{edu.school[locale]}</h5>
                    <p className="text-xs font-semibold text-[#024B7D] sm:text-sm">
                      {edu.degree[locale]}
                    </p>
                  </div>
                  <span className="font-mono-tech text-xs font-semibold text-[#183D5D] shrink-0">
                    {edu.period}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#183D5D] sm:text-sm">
                  {edu.details[locale].map((d, dIdx) => (
                    <li key={dIdx} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-[#025891] font-bold">
                        —
                      </span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* 2. ATS-Grouped Skills (REST API, Microservices, MySQL, OOP, Testing, Docker, Soft Skills) */}
          <div
            data-testid="cv-ats-skills-card"
            className="cv-stagger-card rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-center gap-2 border-b border-[#061A2E]/12 pb-3">
              <Cpu className="h-4 w-4 text-[#025891] sm:h-5 sm:w-5" />
              <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                {copy.atsSkillsTitle}
              </h4>
            </div>

            <dl className="mt-4 divide-y divide-[#061A2E]/10">
              {RESUME_DATA.atsSkillGroups.map((group, idx) => (
                <div key={idx} className={idx > 0 ? 'pt-3 pb-2.5' : 'pb-2.5'}>
                  <dt className="font-mono-tech text-xs font-bold text-[#991E0D]">
                    {group.category[locale]}
                  </dt>
                  <dd className="mt-1 text-xs leading-relaxed font-medium text-[#061A2E] sm:text-sm">
                    {group.items[locale]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 3. Verified Live Website Telemetry Chart (Recharts + Anime.js) */}
          <div
            ref={metricsInViewRef}
            data-testid="cv-metrics-chart-card"
            className="cv-stagger-card rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-center gap-2 border-b border-[#061A2E]/12 pb-3">
              <BarChart3 className="h-4 w-4 text-[#025891] sm:h-5 sm:w-5" />
              <div>
                <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                  {copy.chartTitle}
                </h4>
                <p className="text-xs text-[#183D5D]">{copy.chartSubtitle}</p>
              </div>
            </div>

            <div className="mt-4 h-44 w-full" data-testid="cv-recharts-container">
              {chartMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 12, left: -18, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(6, 26, 46, 0.1)" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#061A2E', fontSize: 12, fontWeight: 600 }}
                      axisLine={{ stroke: 'rgba(6, 26, 46, 0.2)' }}
                    />
                    <YAxis
                      domain={[85, 100]}
                      tick={{ fill: '#183D5D', fontSize: 11 }}
                      axisLine={{ stroke: 'rgba(6, 26, 46, 0.2)' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'rgba(6, 26, 46, 0.18)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#061A2E',
                      }}
                    />
                    <Bar
                      dataKey="lighthouse"
                      name="Lighthouse"
                      radius={[6, 6, 0, 0]}
                      barSize={22}
                    >
                      {chartData.map((_, i) => (
                        <Cell key={`lh-${i}`} fill="#025891" />
                      ))}
                    </Bar>
                    <Bar
                      dataKey="figma"
                      name={locale === 'vi' ? 'Chuẩn Figma (%)' : 'Figma Precision (%)'}
                      radius={[6, 6, 0, 0]}
                      barSize={22}
                    >
                      {chartData.map((_, i) => (
                        <Cell key={`fg-${i}`} fill="#991E0D" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#061A2E]/10 pt-3">
              {RESUME_DATA.projects.map((proj, idx) => (
                <div key={proj.id} className="text-center">
                  <div className="truncate text-[11px] font-semibold text-[#183D5D]">
                    {proj.name === 'JackDEV Studio & Globe' ? 'JackDEV' : proj.name}
                  </div>
                  <div className="font-mono-tech text-xs font-bold text-[#061A2E]">
                    <span
                      ref={(el) => {
                        loadCountRefs.current[idx] = el;
                      }}
                    >
                      {proj.lighthouseScore}/100 · {proj.loadTimeDisplay}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (7 Cols): FPT Software HCMC + Upwork Freelance + Live Production Projects */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* 1. Formal & Freelance Experience */}
          <div
            data-testid="cv-work-experience-card"
            className="cv-stagger-card rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-center gap-2 border-b border-[#061A2E]/12 pb-3">
              <Briefcase className="h-4 w-4 text-[#025891] sm:h-5 sm:w-5" />
              <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                {copy.experienceTitle}
              </h4>
            </div>

            <div className="mt-4 space-y-5">
              {RESUME_DATA.workExperience.map((exp) => (
                <article
                  key={exp.id}
                  data-testid={`cv-exp-${exp.id}`}
                  className="rounded-xl border border-[#061A2E]/12 bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                    <div>
                      <h5 className="font-display text-base font-bold text-[#061A2E] sm:text-lg">
                        {exp.role[locale]}
                      </h5>
                      <p className="text-xs font-bold text-[#025891] sm:text-sm">{exp.company}</p>
                    </div>
                    <span className="font-mono-tech text-xs font-semibold text-[#991E0D] shrink-0">
                      {exp.period[locale]}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1 text-xs text-[#183D5D]">
                    <div>
                      <strong className="text-[#061A2E]">{copy.workflowLabel}: </strong>
                      <span>{exp.workflow[locale]}</span>
                    </div>
                    <div>
                      <strong className="text-[#061A2E]">{copy.envLabel}: </strong>
                      <span className="font-mono-tech text-[#024B7D]">{exp.environment}</span>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#183D5D] sm:text-sm">
                    {exp.bullets[locale].map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2">
                        <span aria-hidden="true" className="text-[#025891] font-bold">
                          —
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          {/* 2. Live Production Websites (Clickable Links) */}
          <div className="cv-stagger-card rounded-2xl border border-[#061A2E]/14 bg-[#F3F9FE]/95 p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#061A2E]/12 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#025891] sm:h-5 sm:w-5" />
                <h4 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                  {copy.projectsTitle}
                </h4>
              </div>
              <span className="font-mono-tech text-xs font-semibold text-[#025891]">
                {copy.viewLiveBadge}
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {RESUME_DATA.projects.map((proj) => (
                <article
                  key={proj.id}
                  data-testid={`cv-project-${proj.id}`}
                  className="rounded-xl border border-[#061A2E]/12 bg-white p-4 transition-colors hover:border-[#025891] sm:p-5"
                >
                  <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-baseline">
                    <div>
                      <h5 className="font-display text-lg font-bold text-[#061A2E] sm:text-xl">
                        {proj.name}
                      </h5>
                      <p className="text-xs font-semibold text-[#025891] sm:text-sm">
                        {proj.role[locale]}
                      </p>
                    </div>

                    <div className="font-mono-tech text-xs font-semibold text-[#183D5D] shrink-0">
                      <span>Lighthouse {proj.lighthouseScore}/100</span>
                      <span aria-hidden="true"> · </span>
                      <span>{proj.loadTimeDisplay}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{proj.fpsTarget} FPS</span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-xs leading-relaxed text-[#183D5D] sm:text-sm">
                    <div>
                      <strong className="text-[#061A2E]">{copy.problemLabel}: </strong>
                      <span>{proj.problem[locale]}</span>
                    </div>
                    <div>
                      <strong className="text-[#061A2E]">{copy.executionLabel}: </strong>
                      <span>{proj.execution[locale]}</span>
                    </div>
                    <div>
                      <strong className="text-[#991E0D]">{copy.outcomeLabel}: </strong>
                      <span className="font-medium text-[#061A2E]">{proj.outcome[locale]}</span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2.5 border-t border-[#061A2E]/8 pt-3">
                    <a
                      href={proj.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`cv-live-link-${proj.id}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#025891] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#014675] whitespace-nowrap shrink-0 sm:text-sm"
                    >
                      <span>
                        {copy.openLiveBtn} ({proj.displayUrl})
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={scrollToComparison}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#061A2E]/20 bg-[#F3F9FE] px-3.5 py-1.5 text-xs font-semibold text-[#061A2E] transition-colors hover:border-[#025891] hover:text-[#024B7D] whitespace-nowrap shrink-0 sm:text-sm"
                    >
                      <span>{copy.compareBtn}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Embedded ATS-Standard 1-Page A4 Printable PDF Sheet (Modeled after ITviec Recruiter-Suggested Template) */}
      <div data-testid="printable-cv-a4-sheet" className="printable-a4-sheet hidden print:block">
        <div className="print-page bg-white text-[#0f172a]">
          {/* Dark Navy ATS Header Banner (Exact print color preserved) */}
          <div className="flex items-center justify-between bg-[#061A2E] px-5 py-4 text-white">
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
                <h2 className="text-xl font-bold tracking-tight text-white">
                  {profile.fullName}
                </h2>
                <p className="text-xs font-semibold text-[#38BDF8]">{profile.title[locale]}</p>
                <p className="mt-1 text-[10.5px] text-[#E8F3FC]">
                  {copy.dobLabel}: {profile.birthDate} ({profile.gender[locale]}) ·{' '}
                  {profile.workLocation[locale]}
                </p>
              </div>
            </div>

            <div className="text-right font-mono text-[10px] leading-relaxed text-[#E8F3FC]">
              <p>{profile.email}</p>
              <p>{profile.githubDisplay}</p>
              <p>{profile.portfolioDisplay}</p>
            </div>
          </div>

          <div className="px-5 py-3.5 space-y-2.5">
            {/* 1. Career Objective */}
            <section>
              <h3 className="border-b border-[#061A2E] pb-0.5 text-[11px] font-bold uppercase tracking-wider text-[#061A2E]">
                {copy.objectiveTitle}
              </h3>
              <p className="mt-1 text-[9.5px] leading-snug text-slate-800">
                {profile.careerObjective.shortTerm[locale]}
              </p>
              <p className="mt-0.5 text-[9.5px] leading-snug text-slate-700">
                {profile.careerObjective.longTerm[locale]}
              </p>
            </section>

            {/* 2. Education */}
            <section>
              <h3 className="border-b border-[#061A2E] pb-0.5 text-[11px] font-bold uppercase tracking-wider text-[#061A2E]">
                {copy.educationTitle}
              </h3>
              {RESUME_DATA.education.map((edu, i) => (
                <div key={i} className="mt-1 text-[9.5px]">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>
                      {edu.school[locale]} — {edu.degree[locale]}
                    </span>
                    <span className="font-mono text-slate-700">{edu.period}</span>
                  </div>
                  <p className="text-slate-700 leading-snug">{edu.details[locale][0]}</p>
                </div>
              ))}
            </section>

            {/* 3. Work Experience */}
            <section>
              <h3 className="border-b border-[#061A2E] pb-0.5 text-[11px] font-bold uppercase tracking-wider text-[#061A2E]">
                {copy.experienceTitle}
              </h3>
              <div className="mt-1 space-y-2">
                {RESUME_DATA.workExperience.map((exp) => (
                  <div key={exp.id} className="text-[9.5px]">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>
                        {exp.role[locale]} · {exp.company}
                      </span>
                      <span className="font-mono text-[#003b64]">{exp.period[locale]}</span>
                    </div>
                    <div className="text-[9px] font-mono text-slate-600">
                      {exp.workflow[locale]} | {exp.environment}
                    </div>
                    <ul className="mt-0.5 space-y-0.5 text-slate-800 leading-tight">
                      {exp.bullets[locale].map((b, idx) => (
                        <li key={idx}>• {b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. ATS Skills Grid */}
            <section>
              <h3 className="border-b border-[#061A2E] pb-0.5 text-[11px] font-bold uppercase tracking-wider text-[#061A2E]">
                {copy.atsSkillsTitle}
              </h3>
              <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] leading-snug">
                {RESUME_DATA.atsSkillGroups.map((group, idx) => (
                  <div key={idx}>
                    <strong className="text-[#003b64]">{group.category[locale]}: </strong>
                    <span className="text-slate-800">{group.items[locale]}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Live Production Projects */}
            <section>
              <h3 className="border-b border-[#061A2E] pb-0.5 text-[11px] font-bold uppercase tracking-wider text-[#061A2E]">
                {copy.projectsTitle}
              </h3>
              <div className="mt-1 grid grid-cols-2 gap-3 text-[9px] leading-snug">
                {RESUME_DATA.projects.slice(0, 2).map((proj) => (
                  <div key={proj.id}>
                    <div className="font-bold text-slate-900">
                      {proj.name} ({proj.url})
                    </div>
                    <div className="text-slate-700">{proj.outcome[locale]}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
