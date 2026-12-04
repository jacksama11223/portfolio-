import {
  Calendar,
  Check,
  ExternalLink,
  Pause,
  Play,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { type RefObject, useEffect, useState } from 'react';

interface LiveSandboxProps {
  sandboxKey: string;
  liveUrl?: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
  onScroll?: () => void;
  iframeHint?: string;
  hideToolbar?: boolean;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function LiveSandboxFrame({
  sandboxKey,
  liveUrl,
  scrollRef,
  onScroll,
  iframeHint,
  hideToolbar = false,
}: LiveSandboxProps) {
  if (isSafeHttpUrl(liveUrl)) {
    return (
      <div className="relative flex h-full w-full flex-col bg-white">
        {!hideToolbar && (
          <div className="flex items-center justify-between border-b border-[#0A2540]/12 bg-[#ECF6FD] px-4 py-2.5 text-sm text-[#335470]">
            <span className="truncate font-mono-tech font-medium text-[#0A2540]">{liveUrl}</span>
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open</span>
            </a>
          </div>
        )}
        <iframe
          src={liveUrl}
          title="Live Web Preview"
          loading="lazy"
          className="h-full w-full flex-1 border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          referrerPolicy="no-referrer"
        />
        {iframeHint && !hideToolbar && (
          <div className="border-t border-[#0A2540]/10 bg-[#F4FAFF] px-4 py-2 text-xs text-[#335470]">
            {iframeHint}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className="studio-scroll h-full w-full overflow-y-auto bg-[#0B0E14] text-[#F4F4F6]"
    >
      {sandboxKey === 'duc-english' && <DucEnglishSandbox />}
      {sandboxKey === 'fintech' && <FintechSandbox />}
      {sandboxKey === 'luxury-commerce' && <LuxuryCommerceSandbox />}
      {sandboxKey === 'motion-workspace' && <MotionWorkspaceSandbox />}
      {sandboxKey === 'vietnam-resort' && <VietnamResortSandbox />}
      {(sandboxKey === 'morphic-agency' ||
        !['duc-english', 'fintech', 'luxury-commerce', 'motion-workspace', 'vietnam-resort'].includes(
          sandboxKey
        )) && <MorphicAgencySandbox />}
    </div>
  );
}

function DucEnglishSandbox() {
  const [playing, setPlaying] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [score, setScore] = useState(92);
  const [activePart, setActivePart] = useState('Part 1');

  const targetSentence =
    'The presentation has been scheduled for Thursday afternoon in conference room B.';

  return (
    <div className="min-h-[680px] bg-[#0E1524] p-5 text-white">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0284C7] font-display font-bold text-white">
            DE
          </div>
          <div>
            <h4 className="font-display text-base font-bold text-white">
              Duc English — TOEIC 4-Skill
            </h4>
            <p className="text-xs text-[#94A3B8]">ducenglish.vercel.app · Interactive Dictation</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 p-1 text-xs">
          {['Part 1', 'Part 2', 'Part 3', 'Part 4', '600 FSRS'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActivePart(tab)}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                activePart === tab
                  ? 'bg-[#0284C7] text-white font-semibold'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-[#162136] p-5">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-mono-tech text-[#38BDF8]">Audio Clip #14 · ETS 2024</span>
            <span>Speed: 1.0x · Waveform Ready</span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying(!playing)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0284C7] text-white shadow-md hover:bg-[#0369A1]"
            >
              {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
            </button>
            <div className="flex h-8 flex-1 items-center gap-1 rounded-lg bg-black/30 px-2">
              {[12, 28, 44, 20, 36, 60, 48, 24, 70, 52, 38, 64, 42, 30, 56, 32, 48, 22, 60, 40].map(
                (h, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-full transition-all duration-300 ${
                      playing ? 'bg-[#38BDF8]' : 'bg-white/25'
                    }`}
                    style={{ height: `${h}%` }}
                  />
                )
              )}
            </div>
            <span className="font-mono-tech text-xs text-[#94A3B8]">00:04 / 00:08</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#162136] p-5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Type What You Hear (Nghe chép chính tả):
          </label>
          <textarea
            rows={3}
            value={inputVal}
            onChange={(e) => {
              setInputVal(e.target.value);
              setScore(
                Math.min(
                  100,
                  Math.max(
                    70,
                    Math.round((e.target.value.length / targetSentence.length) * 100)
                  )
                )
              );
            }}
            placeholder="Listen and type the sentence here..."
            className="mt-2 w-full rounded-lg border border-white/15 bg-black/30 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-[#0284C7]"
          />
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">
              Accuracy: <strong className="font-mono-tech text-[#38BDF8]">{score}%</strong>
            </span>
            <button
              type="button"
              onClick={() => setInputVal(targetSentence)}
              className="font-medium text-[#38BDF8] hover:underline"
            >
              Fill target sentence
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FintechSandbox() {
  const [range, setRange] = useState<'14D' | '30D'>('14D');
  const [query, setQuery] = useState('');
  const [activeNav, setActiveNav] = useState('Liquidity');

  const bars14 = [10, 16, 9, 13, 15, 19, 11, 13, 8, 16, 13, 17, 14, 18];
  const bars30 = [12, 14, 17, 15, 20, 18, 16, 22, 19, 24, 21, 25, 23, 27];
  const activeBars = range === '14D' ? bars14 : bars30;

  const rows = [
    { name: 'Apple Inc.', date: 'Aug 25', ccy: 'USD', amt: '+$12.5M', status: 'Settled' },
    { name: 'IBM Global', date: 'Aug 24', ccy: 'EUR', amt: '-$8.1M', status: 'Planning' },
    { name: 'VNG Cloud', date: 'Aug 22', ccy: 'USD', amt: '+$4.8M', status: 'Settled' },
    { name: 'Siemens AG', date: 'Aug 20', ccy: 'EUR', amt: '+$9.2M', status: 'Verified' },
  ].filter(
    (r) =>
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      r.ccy.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-[680px] bg-[#0B0E14] p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <aside className="rounded-xl border border-white/8 bg-[#111520] p-3 lg:col-span-3">
          <div className="mb-4 flex items-center gap-2 font-semibold text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EAB308] text-xs font-bold text-[#07080C]">
              TF
            </span>
            <span>TreasuryFlow</span>
          </div>
          <div className="space-y-1 text-xs">
            {['Dashboard', 'Liquidity', 'Forecasting', 'Risk Control', 'Reporting'].map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setActiveNav(item)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                    activeNav === item
                      ? 'bg-[#EAB308]/15 text-[#EAB308]'
                      : 'text-[#9CA3AF] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span>{item}</span>
                  {activeNav === item && <TrendingUp className="h-3.5 w-3.5" />}
                </button>
              )
            )}
          </div>
        </aside>

        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-semibold">
              {activeNav} Overview & Analytics
            </h4>
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111520] p-1 text-xs">
              {(['14D', '30D'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRange(mode)}
                  className={`rounded-md px-2.5 py-1 font-mono-tech transition-colors ${
                    range === mode
                      ? 'bg-[#EAB308] text-[#07080C] font-semibold'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/8 bg-[#111520] p-3">
              <div className="text-[11px] text-[#9CA3AF]">Total Cash</div>
              <div className="mt-1 font-mono-tech text-lg font-bold text-[#EAB308]">
                {range === '14D' ? '$412.8M' : '$438.4M'}
              </div>
              <div className="text-[11px] text-emerald-400">+6.6%</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#111520] p-3">
              <div className="text-[11px] text-[#9CA3AF]">Net Liquidity</div>
              <div className="mt-1 font-mono-tech text-lg font-bold text-[#EAB308]">
                {range === '14D' ? '$385.4M' : '$402.1M'}
              </div>
              <div className="text-[11px] text-emerald-400">+5.9%</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#111520] p-3">
              <div className="text-[11px] text-[#9CA3AF]">FX Exposure</div>
              <div className="mt-1 font-mono-tech text-lg font-bold text-[#EAB308]">
                $78.2M
              </div>
              <div className="text-[11px] text-emerald-400">+15.5%</div>
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#111520] p-4">
            <div className="mb-3 flex items-center justify-between text-xs text-[#9CA3AF]">
              <span>Daily Cash Flow ({range})</span>
              <span className="font-mono-tech text-[#EAB308]">Live Interactive</span>
            </div>
            <div className="flex h-32 items-end gap-1.5">
              {activeBars.map((val, idx) => (
                <div
                  key={idx}
                  className="group relative flex-1 rounded-t bg-[#EAB308]/80 transition-all duration-300 hover:bg-[#FACC15]"
                  style={{ height: `${(val / 28) * 100}%` }}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#111520] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium">Top Cash Inflows / Outflows</span>
              <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0E14] px-2.5 py-1">
                <Search className="h-3 w-3 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter..."
                  className="w-24 bg-transparent text-xs text-white outline-none"
                />
              </div>
            </div>
            <div className="divide-y divide-white/8 text-xs">
              {rows.map((row) => (
                <div key={row.name} className="flex items-center justify-between py-2">
                  <span className="font-medium">{row.name}</span>
                  <span className="text-[#9CA3AF]">{row.date}</span>
                  <span className="font-mono-tech text-[#9CA3AF]">{row.ccy}</span>
                  <span
                    className={`font-mono-tech ${
                      row.amt.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {row.amt}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LuxuryCommerceSandbox() {
  const [cat, setCat] = useState<'All' | 'Lighting' | 'Furniture'>('All');
  const [cartCount, setCartCount] = useState(2);

  const items = [
    { id: 1, name: 'ORBIS Pendant Light', type: 'Lighting', price: '$4,200' },
    { id: 2, name: 'AXIS Travertine Table', type: 'Furniture', price: '$7,800' },
    { id: 3, name: 'LUNA Brass Sconce', type: 'Lighting', price: '$2,150' },
    { id: 4, name: 'TERRA Sculpted Stool', type: 'Furniture', price: '$2,800' },
    { id: 5, name: 'PETRA Lounge Chair', type: 'Furniture', price: '$6,900' },
    { id: 6, name: 'SERRA Arc Floor Lamp', type: 'Lighting', price: '$5,500' },
  ].filter((i) => cat === 'All' || i.type === cat);

  return (
    <div className="min-h-[700px] bg-[#F5F2EC] p-5 text-[#1C1917]">
      <div className="mb-5 flex items-center justify-between border-b border-stone-300 pb-3">
        <span className="font-editorial text-lg font-semibold tracking-tight">AURA</span>
        <div className="flex items-center gap-2 text-xs">
          {(['All', 'Lighting', 'Furniture'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                cat === c ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium">
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Cart ({cartCount})</span>
        </span>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl bg-[#EAE4DA] p-5 sm:grid-cols-2">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-stone-500">
            Architectural Collection
          </p>
          <h4 className="mt-1 font-editorial text-2xl leading-tight">
            Illuminating Sculptural Art
          </h4>
          <p className="mt-2 text-xs text-stone-600">
            Handcrafted travertine & brushed brass objects where form meets studio light.
          </p>
        </div>
        <div className="flex items-end justify-end">
          <button
            type="button"
            onClick={() => setCartCount((c) => c + 1)}
            className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white transition-transform active:scale-95"
          >
            Add Sample Kit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-lg border border-stone-300 bg-white p-3"
          >
            <div>
              <div className="mb-2 h-24 rounded bg-gradient-to-br from-stone-200 to-stone-300" />
              <div className="text-xs font-semibold">{item.name}</div>
              <div className="text-[11px] text-stone-500">{item.type}</div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono-tech text-xs font-medium">{item.price}</span>
              <button
                type="button"
                onClick={() => setCartCount((c) => c + 1)}
                className="rounded bg-stone-900 px-2 py-1 text-[11px] text-white hover:bg-stone-700"
              >
                + Bag
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MotionWorkspaceSandbox() {
  const [playing, setPlaying] = useState(true);
  const [playhead, setPlayhead] = useState(32);
  const [rotation, setRotation] = useState(18);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPlayhead((p) => (p >= 96 ? 4 : p + 2));
      setRotation((r) => (r + 3) % 360);
    }, 90);
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <div className="min-h-[680px] bg-[#121620] p-4 text-xs text-[#E5E7EB]">
      <div className="mb-3 flex items-center justify-between rounded-lg border border-white/10 bg-[#1A202E] px-3 py-2">
        <span className="font-semibold">MotionFlow Studio — Quantum Shift</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded bg-[#EAB308] px-2.5 py-1 font-semibold text-[#07080C]"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="rounded-lg border border-white/10 bg-[#171C28] p-3 md:col-span-3">
          <div className="mb-2 font-semibold text-[#9CA3AF]">Layers</div>
          <div className="space-y-1.5">
            <div className="rounded bg-[#EAB308]/15 px-2 py-1.5 text-[#EAB308]">Logo_Vector</div>
            <div className="rounded bg-white/5 px-2 py-1.5">Title_Reveal</div>
            <div className="rounded bg-white/5 px-2 py-1.5">Audio_Bed</div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-[#0B0E14] p-6 md:col-span-6">
          <div
            className="flex h-28 w-28 items-center justify-center rounded-2xl border border-[#EAB308]/50 bg-gradient-to-br from-sky-500/20 to-amber-500/20 font-display text-4xl font-bold text-[#EAB308] transition-transform"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            Q
          </div>
          <div className="mt-4 font-mono-tech text-[11px] text-[#9CA3AF]">
            00:00:{String(playhead).padStart(2, '0')}:04
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#171C28] p-3 md:col-span-3">
          <div className="mb-2 font-semibold text-[#9CA3AF]">Inspector</div>
          <label className="block text-[11px] text-[#9CA3AF]">
            Rotation ({rotation}°)
          </label>
          <input
            type="range"
            min={0}
            max={360}
            value={rotation}
            onChange={(e) => {
              setPlaying(false);
              setRotation(Number(e.target.value));
            }}
            className="mt-1 w-full accent-[#EAB308]"
          />
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-white/10 bg-[#171C28] p-3">
        <div className="relative space-y-2 overflow-hidden rounded bg-[#0B0E14] p-3">
          <div
            className="absolute bottom-0 top-0 w-0.5 bg-[#EAB308] transition-all"
            style={{ left: `${playhead}%` }}
          />
          <div className="h-5 w-3/4 rounded bg-sky-500/40 px-2 leading-5">V1 · Logo Intro</div>
          <div className="ml-8 h-5 w-2/3 rounded bg-cyan-500/40 px-2 leading-5">V2 · Text Overlay</div>
          <div className="h-5 w-4/5 rounded bg-emerald-500/35 px-2 leading-5">A1 · Ambient Track</div>
        </div>
      </div>
    </div>
  );
}

function VietnamResortSandbox() {
  const [guests, setGuests] = useState(2);
  const [checked, setChecked] = useState(false);

  return (
    <div className="min-h-[680px] bg-[#FAF8F5] text-stone-900">
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 p-6 text-white">
        <div className="mb-8 flex items-center justify-between text-xs">
          <span className="font-editorial text-base">Lan Rừng Sanctuary</span>
          <span className="text-amber-300">Côn Đảo · Vietnam</span>
        </div>
        <h4 className="font-editorial text-2xl leading-tight">
          Luxury Coastal Eco-Resort in Vietnam.
        </h4>
        <p className="mt-2 text-xs text-stone-300">
          Where serene coastal cliffs meet handcrafted Vietnamese architecture.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2 rounded-lg bg-white p-2 text-xs text-stone-800">
          <span className="inline-flex items-center gap-1 px-2">
            <Calendar className="h-3.5 w-3.5 text-amber-700" /> Dec 18 – Dec 22
          </span>
          <div className="flex items-center gap-1.5 border-l border-stone-200 pl-2">
            <Users className="h-3.5 w-3.5 text-amber-700" />
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              className="rounded bg-stone-200 px-1.5"
            >
              -
            </button>
            <span className="font-mono-tech">{guests} Guests</span>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(8, g + 1))}
              className="rounded bg-stone-200 px-1.5"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() => setChecked(true)}
            className="ml-auto rounded bg-stone-900 px-3 py-1.5 font-medium text-white hover:bg-stone-700"
          >
            {checked ? '3 Villas Available ✓' : 'Check Availability'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <div className="mb-2 h-28 rounded bg-gradient-to-tr from-emerald-900 to-amber-800" />
          <div className="font-editorial text-base font-semibold">Ocean Cliff Villa</div>
          <p className="mt-1 text-xs text-stone-600">
            Private infinity plunge pool overlooking the East Sea.
          </p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <div className="mb-2 h-28 rounded bg-gradient-to-tr from-stone-800 to-amber-700" />
          <div className="font-editorial text-base font-semibold">Botanical Spa Pavilion</div>
          <p className="mt-1 text-xs text-stone-600">
            Herbal wellness rituals inspired by Vietnamese highlands.
          </p>
        </div>
      </div>
    </div>
  );
}

function MorphicAgencySandbox() {
  const [selectedWork, setSelectedWork] = useState(0);
  const works = ['Kinetic Echoes', 'Synaptic Weave', 'Fluid Forms'];

  return (
    <div className="min-h-[680px] bg-[#060709] p-6 text-white">
      <div className="mb-10 flex items-center justify-between text-xs uppercase tracking-widest text-neutral-400">
        <span className="font-display text-sm font-bold text-white">MORPHIC</span>
        <span>Interactive Studio</span>
      </div>
      <div className="my-8 text-center">
        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-gradient-to-tr from-white/5 via-amber-400/20 to-white/10">
          <Sparkles className="h-8 w-8 text-[#EAB308]" />
        </div>
        <h4 className="font-display text-4xl font-bold tracking-tight">MORPHIC</h4>
        <p className="mt-2 text-xs text-neutral-400">
          Interactive installation & WebGL digital flagship
        </p>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
        {works.map((w, idx) => (
          <button
            key={w}
            type="button"
            onClick={() => setSelectedWork(idx)}
            className={`rounded-lg border p-3 text-left transition-colors ${
              selectedWork === idx
                ? 'border-[#EAB308] bg-[#EAB308]/10'
                : 'border-white/10 bg-white/[0.02] hover:border-white/25'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{w}</span>
              {selectedWork === idx && <Check className="h-3.5 w-3.5 text-[#EAB308]" />}
            </div>
            <div className="mt-1 text-[11px] text-neutral-400">WebGL Shader Experience</div>
          </button>
        ))}
      </div>
    </div>
  );
}
