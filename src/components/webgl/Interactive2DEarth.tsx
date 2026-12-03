import { MapPin, RotateCw } from 'lucide-react';
import { useState } from 'react';
import { GLOBE_HUBS } from '../../data/globeHubs';
import { audioEngine } from '../../lib/audioEngine';
import type { GlobeHub } from '../../types/portfolio';

interface Interactive2DEarthProps {
  onSelectHub?: (hub: GlobeHub) => void;
  locale: 'vi' | 'en';
}

export function Interactive2DEarth({ onSelectHub, locale }: Interactive2DEarthProps) {
  const [lonOffset, setLonOffset] = useState(-108);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  const shiftLon = (lon: number) => {
    const wrapped = ((((lon + lonOffset + 180) % 360) + 360) % 360) - 180;
    return 180 + (wrapped / 180) * 165;
  };

  const vnX = shiftLon(108.2);
  const vnVisible = vnX > 35 && vnX < 325;

  return (
    <div
      data-cursor={locale === 'vi' ? 'KÉO XOAY TRÁI ĐẤT' : 'DRAG EARTH'}
      onPointerDown={(e) => {
        setDragging(true);
        setStartX(e.clientX);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        setStartX(e.clientX);
        setLonOffset((prev) => prev + dx * 0.45);
      }}
      onPointerUp={() => setDragging(false)}
      className="relative mx-auto flex h-[380px] w-full max-w-[460px] cursor-grab select-none flex-col items-center justify-center active:cursor-grabbing"
    >
      <svg
        viewBox="0 0 360 360"
        className="h-full w-full drop-shadow-[0_14px_38px_rgba(2,132,199,0.28)]"
      >
        <defs>
          <radialGradient id="earthOceanGrad" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="52%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </radialGradient>
          <clipPath id="earthDiskClip">
            <circle cx="180" cy="180" r="142" />
          </clipPath>
        </defs>

        {/* Cyan Fresnel Atmosphere Ring */}
        <circle
          cx="180"
          cy="180"
          r="150"
          fill="none"
          stroke="rgba(34,211,238,0.45)"
          strokeWidth="6"
        />
        <circle
          cx="180"
          cy="180"
          r="142"
          fill="url(#earthOceanGrad)"
          stroke="rgba(224,242,254,0.85)"
          strokeWidth="1.5"
        />

        <g clipPath="url(#earthDiskClip)">
          <ellipse cx={shiftLon(85)} cy="128" rx="74" ry="42" fill="#2e7d52" opacity="0.94" />
          <ellipse cx={shiftLon(20)} cy="188" rx="34" ry="48" fill="#8fa358" opacity="0.92" />
          <ellipse cx={shiftLon(-95)} cy="130" rx="36" ry="38" fill="#2e7d52" opacity="0.92" />
          <ellipse cx={shiftLon(-60)} cy="222" rx="24" ry="38" fill="#3a865b" opacity="0.92" />
          <ellipse cx={shiftLon(135)} cy="234" rx="26" ry="18" fill="#b08952" opacity="0.92" />

          <ellipse cx="180" cy="180" rx="142" ry="42" fill="none" stroke="rgba(255,255,255,0.18)" />
          <ellipse cx="180" cy="180" rx="142" ry="96" fill="none" stroke="rgba(255,255,255,0.14)" />

          {vnVisible && (
            <g
              transform={`translate(${vnX}, 158)`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                audioEngine.playClick();
                onSelectHub?.(GLOBE_HUBS[0]);
              }}
            >
              <circle r="12" fill="rgba(220,38,38,0.3)" stroke="#facc15" strokeWidth="1.6" />
              <circle r="4.5" fill="#eab308" />
              <line x1="0" y1="0" x2="0" y2="-46" stroke="#ffffff" strokeWidth="2.2" />
              <rect
                x="0"
                y="-46"
                width="38"
                height="25"
                rx="2"
                fill="#DA251D"
                stroke="#facc15"
                strokeWidth="0.7"
              />
              <polygon
                points="19,-40 20.8,-35 26,-35 21.8,-31.8 23.4,-26.8 19,-29.9 14.6,-26.8 16.2,-31.8 12,-35 17.2,-35"
                fill="#FFCD00"
              />
            </g>
          )}
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-sm font-medium text-[#0A2540]">
        <span className="inline-flex items-center gap-1.5">
          <RotateCw className="h-4 w-4 text-[#0284C7]" />
          <span>{locale === 'vi' ? 'Kéo để xoay Trái Đất' : 'Drag to spin Earth'}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            audioEngine.playClick();
            setLonOffset(-108.2);
            onSelectHub?.(GLOBE_HUBS[0]);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0284C7]/35 bg-white px-3 py-1.5 text-sm font-semibold text-[#0A2540] hover:border-[#0284C7]"
        >
          <MapPin className="h-4 w-4 text-[#DC2626]" />
          <span>Nha Trang · Việt Nam</span>
        </button>
      </div>
    </div>
  );
}
