import { forwardRef } from 'react';

interface LeafSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  fill: string;
  stroke: string;
  kind?: 'vine' | 'fern' | 'broad';
}

const GREEN_PALETTE = [
  { fill: '#243D1E', stroke: '#192B15' },
  { fill: '#35592A', stroke: '#1F3618' },
  { fill: '#4E7537', stroke: '#2B451D' },
  { fill: '#6C964B', stroke: '#355222' },
  { fill: '#86AD5A', stroke: '#44632B' },
];

function c(idx: number) {
  return GREEN_PALETTE[idx % GREEN_PALETTE.length];
}

// Reusable dense botanical corner bouquet (drawn once in top-left coords 0..540 x 0..420, then mirrored cleanly per corner)
const CORNER_STEMS = [
  'M -20 -10 Q 110 45 235 145 Q 320 210 400 265',
  'M 38 -20 Q 145 105 192 230 Q 225 320 215 405',
  'M -15 95 Q 115 110 235 72 Q 355 38 485 58',
];

const CORNER_BACK_LEAVES: LeafSpec[] = [
  { x: 22, y: 18, rot: 32, scale: 2.35, kind: 'broad', ...c(0) },
  { x: 58, y: 145, rot: 78, scale: 2.1, kind: 'broad', ...c(1) },
  { x: 18, y: 230, rot: 102, scale: 1.85, kind: 'broad', ...c(0) },
  { x: 245, y: 42, rot: -10, scale: 1.9, kind: 'broad', ...c(1) },
  { x: 120, y: 55, rot: 46, scale: 2.0, kind: 'fern', ...c(1) },
  { x: 350, y: 46, rot: 14, scale: 1.65, kind: 'broad', ...c(0) },
  { x: 142, y: 185, rot: 62, scale: 1.8, kind: 'fern', ...c(1) },
  { x: 205, y: 270, rot: 86, scale: 1.5, kind: 'broad', ...c(0) },
];

const CORNER_FRONT_LEAVES: LeafSpec[] = [
  { x: 175, y: 98, rot: 14, scale: 1.65, kind: 'vine', ...c(3) },
  { x: 245, y: 145, rot: 42, scale: 1.45, kind: 'fern', ...c(2) },
  { x: 318, y: 198, rot: 30, scale: 1.25, kind: 'vine', ...c(4) },
  { x: 378, y: 248, rot: 46, scale: 1.0, kind: 'vine', ...c(3) },
  { x: 202, y: 268, rot: 88, scale: 1.42, kind: 'vine', ...c(2) },
  { x: 222, y: 345, rot: 102, scale: 1.2, kind: 'vine', ...c(4) },
  { x: 295, y: 65, rot: 8, scale: 1.45, kind: 'fern', ...c(3) },
  { x: 432, y: 56, rot: 8, scale: 1.18, kind: 'vine', ...c(4) },
  { x: 96, y: 292, rot: 72, scale: 1.38, kind: 'vine', ...c(3) },
];

// Horizontal top/bottom garland leaves
const HORIZ_STEM = 'M 0 18 Q 160 88 320 42 Q 480 4 640 58';
const HORIZ_LEAVES: LeafSpec[] = [
  { x: 65, y: 42, rot: 38, scale: 1.52, kind: 'fern', ...c(1) },
  { x: 165, y: 62, rot: 68, scale: 1.4, kind: 'vine', ...c(3) },
  { x: 270, y: 46, rot: 104, scale: 1.5, kind: 'broad', ...c(0) },
  { x: 380, y: 38, rot: 126, scale: 1.38, kind: 'vine', ...c(4) },
  { x: 485, y: 50, rot: 142, scale: 1.48, kind: 'fern', ...c(2) },
  { x: 575, y: 62, rot: 162, scale: 1.22, kind: 'vine', ...c(3) },
];

// Vertical left/right side garland leaves
const VERT_STEM = 'M 18 0 Q 88 120 74 215 Q 64 315 16 420';
const VERT_LEAVES: LeafSpec[] = [
  { x: 24, y: 65, rot: 22, scale: 1.56, kind: 'fern', ...c(2) },
  { x: 72, y: 158, rot: 6, scale: 1.42, kind: 'vine', ...c(4) },
  { x: 66, y: 252, rot: -14, scale: 1.45, kind: 'broad', ...c(1) },
  { x: 28, y: 342, rot: -26, scale: 1.52, kind: 'fern', ...c(3) },
];

function LeafGlyph({ kind = 'vine', fill, stroke }: { kind?: LeafSpec['kind']; fill: string; stroke: string }) {
  if (kind === 'broad') {
    return (
      <>
        <path d="M 0 0 C 12 -24, 42 -28, 62 0 C 42 28, 12 24, 0 0 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <path d="M 2 0 Q 30 -2 56 0" stroke={stroke} strokeWidth="1" opacity="0.55" fill="none" />
      </>
    );
  }
  if (kind === 'fern') {
    return (
      <>
        <path d="M 0 0 Q 32 -3 68 0" stroke={stroke} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M 12 -1 Q 18 -14 26 -2 Q 18 -8 12 -1 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        <path d="M 12 1 Q 18 14 26 2 Q 18 8 12 1 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        <path d="M 26 -1 Q 33 -16 42 -2 Q 33 -8 26 -1 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        <path d="M 26 1 Q 33 16 42 2 Q 33 8 26 1 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        <path d="M 42 -1 Q 49 -12 56 -1 Q 49 -6 42 -1 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        <path d="M 42 1 Q 49 12 56 1 Q 49 6 42 1 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
        <path d="M 56 0 Q 64 -5 70 0 Q 64 5 56 0 Z" fill={fill} stroke={stroke} strokeWidth="0.7" />
      </>
    );
  }
  return (
    <>
      <path d="M 0 0 C 12 -16, 36 -14, 52 0 C 36 14, 12 16, 0 0 Z" fill={fill} stroke={stroke} strokeWidth="1.1" />
      <path d="M 2 0 Q 25 -1 46 0" stroke={stroke} strokeWidth="0.85" opacity="0.5" fill="none" />
    </>
  );
}

function CornerBouquet({
  positionClass,
  mirrorTransform,
  originClass,
  cornerId,
}: {
  positionClass: string;
  mirrorTransform: string;
  originClass: string;
  cornerId: string;
}) {
  return (
    <div
      data-foliage-cluster={cornerId}
      data-foliage-layer="corner"
      className={`pointer-events-none absolute z-[15] h-[44vh] w-[42vw] max-w-[560px] will-change-transform ${positionClass} ${originClass}`}
    >
      <svg viewBox="0 0 540 420" preserveAspectRatio="xMinYMin meet" className="h-full w-full">
        <g transform={mirrorTransform}>
          {CORNER_STEMS.map((d, i) => (
            <path
              key={`${cornerId}-stem-${i}`}
              data-foliage-stem="true"
              d={d}
              stroke="#2C4A25"
              strokeWidth={i === 0 ? 5.2 : 4.2}
              strokeLinecap="round"
              fill="none"
            />
          ))}
          {CORNER_BACK_LEAVES.map((leaf, i) => (
            <g key={`${cornerId}-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
              <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                <LeafGlyph kind={leaf.kind} fill={leaf.fill} stroke={leaf.stroke} />
              </g>
            </g>
          ))}
          {CORNER_FRONT_LEAVES.map((leaf, i) => (
            <g key={`${cornerId}-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
              <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                <LeafGlyph kind={leaf.kind} fill={leaf.fill} stroke={leaf.stroke} />
              </g>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

// GPU-composited perimeter foliage: 8 independent corner/edge layers animated via transform/opacity only for silky 60fps
export const LushFoliageOverlay = forwardRef<HTMLDivElement>(function LushFoliageOverlay(_props, ref) {
  return (
    <div
      ref={ref}
      data-testid="preloader-lush-foliage"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
    >
      {/* 4 lush dense corners */}
      <CornerBouquet
        cornerId="tl"
        positionClass="left-0 top-0"
        originClass="origin-top-left"
        mirrorTransform=""
      />
      <CornerBouquet
        cornerId="tr"
        positionClass="right-0 top-0"
        originClass="origin-top-right"
        mirrorTransform="translate(540, 0) scale(-1, 1)"
      />
      <CornerBouquet
        cornerId="bl"
        positionClass="bottom-0 left-0"
        originClass="origin-bottom-left"
        mirrorTransform="translate(0, 420) scale(1, -1)"
      />
      <CornerBouquet
        cornerId="br"
        positionClass="bottom-0 right-0"
        originClass="origin-bottom-right"
        mirrorTransform="translate(540, 420) scale(-1, -1)"
      />

      {/* Top & bottom garlands */}
      <div
        data-foliage-cluster="top"
        data-foliage-layer="edge"
        className="pointer-events-none absolute left-1/2 top-0 z-[14] h-[15vh] w-[52vw] max-w-[680px] -translate-x-1/2 origin-top will-change-transform"
      >
        <svg viewBox="0 0 640 120" preserveAspectRatio="xMidYMin meet" className="h-full w-full">
          <path data-foliage-stem="true" d={HORIZ_STEM} stroke="#2C4A25" strokeWidth="4" strokeLinecap="round" fill="none" />
          {HORIZ_LEAVES.map((leaf, i) => (
            <g key={`top-l-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
              <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                <LeafGlyph kind={leaf.kind} fill={leaf.fill} stroke={leaf.stroke} />
              </g>
            </g>
          ))}
        </svg>
      </div>

      <div
        data-foliage-cluster="bot"
        data-foliage-layer="edge"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[14] h-[15vh] w-[52vw] max-w-[680px] -translate-x-1/2 origin-bottom will-change-transform"
      >
        <svg viewBox="0 0 640 120" preserveAspectRatio="xMidYMax meet" className="h-full w-full">
          <g transform="translate(0, 120) scale(1, -1)">
            <path data-foliage-stem="true" d={HORIZ_STEM} stroke="#2C4A25" strokeWidth="4" strokeLinecap="round" fill="none" />
            {HORIZ_LEAVES.map((leaf, i) => (
              <g key={`bot-l-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <LeafGlyph kind={leaf.kind} fill={leaf.fill} stroke={leaf.stroke} />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Left & right framing garlands */}
      <div
        data-foliage-cluster="left"
        data-foliage-layer="edge"
        className="pointer-events-none absolute left-0 top-1/2 z-[14] h-[48vh] w-[14vw] max-w-[160px] -translate-y-1/2 origin-left will-change-transform"
      >
        <svg viewBox="0 0 140 420" preserveAspectRatio="xMinYMid meet" className="h-full w-full">
          <path data-foliage-stem="true" d={VERT_STEM} stroke="#2C4A25" strokeWidth="4" strokeLinecap="round" fill="none" />
          {VERT_LEAVES.map((leaf, i) => (
            <g key={`left-l-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
              <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                <LeafGlyph kind={leaf.kind} fill={leaf.fill} stroke={leaf.stroke} />
              </g>
            </g>
          ))}
        </svg>
      </div>

      <div
        data-foliage-cluster="right"
        data-foliage-layer="edge"
        className="pointer-events-none absolute right-0 top-1/2 z-[14] h-[48vh] w-[14vw] max-w-[160px] -translate-y-1/2 origin-right will-change-transform"
      >
        <svg viewBox="0 0 140 420" preserveAspectRatio="xMaxYMid meet" className="h-full w-full">
          <g transform="translate(140, 0) scale(-1, 1)">
            <path data-foliage-stem="true" d={VERT_STEM} stroke="#2C4A25" strokeWidth="4" strokeLinecap="round" fill="none" />
            {VERT_LEAVES.map((leaf, i) => (
              <g key={`right-l-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <LeafGlyph kind={leaf.kind} fill={leaf.fill} stroke={leaf.stroke} />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
});
