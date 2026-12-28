import { forwardRef } from 'react';

interface LeafSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  fill: string;
}

// Clean 2-layer forest palette: deep background canopy + brighter sunlit foreground leaves
const BACK_TONES = ['#223D1C', '#2D4E23', '#385F2A'];
const FRONT_TONES = ['#4C7836', '#608F44', '#75A655'];

// Corner bouquet anchored strictly at top-left (0, 0) in a 360x360 viewBox.
// Uses preserveAspectRatio="xMinYMin slice" so portrait mobile corners never shrink into narrow strips!
const CORNER_STEMS = [
  'M -12 -12 Q 95 75 215 170 Q 260 205 292 238',
  'M 18 -14 Q 108 115 142 265',
  'M -14 55 Q 118 76 268 118',
];

// Layer 1 (Back): broad deep-forest canopy shapes filling corner solidly with zero bare gaps
const CORNER_BACK_LEAVES: LeafSpec[] = [
  { x: -16, y: -6, rot: 28, scale: 2.85, fill: BACK_TONES[0] },
  { x: 48, y: 12, rot: 14, scale: 2.55, fill: BACK_TONES[1] },
  { x: 140, y: -12, rot: 8, scale: 2.35, fill: BACK_TONES[0] },
  { x: -10, y: 92, rot: 74, scale: 2.65, fill: BACK_TONES[1] },
  { x: 12, y: 196, rot: 88, scale: 2.3, fill: BACK_TONES[0] },
  { x: 74, y: 92, rot: 42, scale: 2.45, fill: BACK_TONES[2] },
  { x: 174, y: 66, rot: 22, scale: 2.0, fill: BACK_TONES[1] },
  { x: 96, y: 196, rot: 68, scale: 1.95, fill: BACK_TONES[2] },
];

// Layer 2 (Front): crisp sunlit tapered leaves framing the outer edge organically
const CORNER_FRONT_LEAVES: LeafSpec[] = [
  { x: 120, y: 38, rot: 6, scale: 1.65, fill: FRONT_TONES[1] },
  { x: 206, y: 54, rot: 14, scale: 1.45, fill: FRONT_TONES[2] },
  { x: 138, y: 112, rot: 36, scale: 1.6, fill: FRONT_TONES[0] },
  { x: 208, y: 162, rot: 42, scale: 1.4, fill: FRONT_TONES[2] },
  { x: 262, y: 210, rot: 46, scale: 1.12, fill: FRONT_TONES[1] },
  { x: 46, y: 152, rot: 78, scale: 1.55, fill: FRONT_TONES[0] },
  { x: 118, y: 226, rot: 82, scale: 1.38, fill: FRONT_TONES[1] },
  { x: 144, y: 274, rot: 92, scale: 1.16, fill: FRONT_TONES[2] },
  { x: 256, y: 108, rot: 18, scale: 1.24, fill: FRONT_TONES[2] },
  { x: 64, y: 278, rot: 96, scale: 1.28, fill: FRONT_TONES[0] },
];

// Edge horizontal garland (top & bottom) bridging left & right corners seamlessly
const HORIZ_STEM = 'M -10 18 Q 160 66 320 34 Q 480 6 650 48';
const HORIZ_BACK_LEAVES: LeafSpec[] = [
  { x: 40, y: -4, rot: 32, scale: 2.1, fill: BACK_TONES[0] },
  { x: 175, y: 6, rot: 66, scale: 2.05, fill: BACK_TONES[1] },
  { x: 318, y: 2, rot: 96, scale: 2.15, fill: BACK_TONES[0] },
  { x: 462, y: 6, rot: 122, scale: 2.05, fill: BACK_TONES[1] },
  { x: 590, y: -2, rot: 146, scale: 2.05, fill: BACK_TONES[0] },
];
const HORIZ_FRONT_LEAVES: LeafSpec[] = [
  { x: 115, y: 40, rot: 54, scale: 1.48, fill: FRONT_TONES[1] },
  { x: 245, y: 46, rot: 82, scale: 1.38, fill: FRONT_TONES[2] },
  { x: 392, y: 38, rot: 114, scale: 1.42, fill: FRONT_TONES[0] },
  { x: 525, y: 42, rot: 138, scale: 1.36, fill: FRONT_TONES[2] },
];

// Edge vertical garland (left & right) covering tall portrait phone sides cleanly
const VERT_STEM = 'M 14 -12 Q 78 135 58 265 Q 40 390 14 532';
const VERT_BACK_LEAVES: LeafSpec[] = [
  { x: -12, y: 42, rot: 22, scale: 2.1, fill: BACK_TONES[0] },
  { x: -8, y: 162, rot: 8, scale: 2.15, fill: BACK_TONES[1] },
  { x: -10, y: 288, rot: -10, scale: 2.15, fill: BACK_TONES[0] },
  { x: -12, y: 418, rot: -24, scale: 2.05, fill: BACK_TONES[1] },
];
const VERT_FRONT_LEAVES: LeafSpec[] = [
  { x: 38, y: 102, rot: 18, scale: 1.46, fill: FRONT_TONES[1] },
  { x: 54, y: 224, rot: 2, scale: 1.42, fill: FRONT_TONES[2] },
  { x: 46, y: 352, rot: -14, scale: 1.44, fill: FRONT_TONES[0] },
  { x: 28, y: 472, rot: -28, scale: 1.32, fill: FRONT_TONES[2] },
];

// Minimal 1-path broad canopy leaf (back layer) & 1-path tapered leaf + rib (front layer)
function BroadLeaf({ fill }: { fill: string }) {
  return <path d="M 0 0 C 12 -24, 42 -28, 62 0 C 42 28, 12 24, 0 0 Z" fill={fill} />;
}

function FrontLeaf({ fill }: { fill: string }) {
  return (
    <>
      <path d="M 0 0 C 13 -16, 38 -15, 56 0 C 38 15, 13 16, 0 0 Z" fill={fill} />
      <path d="M 3 0 Q 28 -1.2 50 0" stroke="#1F3618" strokeWidth="1" opacity="0.35" fill="none" />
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
      className={`pointer-events-none absolute z-[15] h-[36vh] w-[66vw] will-change-transform md:h-[44vh] md:w-[38vw] md:max-w-[560px] ${positionClass} ${originClass}`}
    >
      {/* xMinYMin slice guarantees portrait phones fill 100% of the corner box without shrinking */}
      <svg viewBox="0 0 360 360" preserveAspectRatio="xMinYMin slice" className="h-full w-full">
        <g transform={mirrorTransform}>
          {/* Layer 1: Back canopy silhouette */}
          <g data-foliage-depth="back">
            {CORNER_STEMS.map((d, i) => (
              <path
                key={`${cornerId}-stem-${i}`}
                data-foliage-stem="true"
                d={d}
                stroke="#21381B"
                strokeWidth={i === 0 ? 5.5 : 4.2}
                strokeLinecap="round"
                fill="none"
              />
            ))}
            {CORNER_BACK_LEAVES.map((leaf, i) => (
              <g key={`${cornerId}-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <BroadLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>

          {/* Layer 2: Sunlit foreground leaves */}
          <g data-foliage-depth="front">
            {CORNER_FRONT_LEAVES.map((leaf, i) => (
              <g key={`${cornerId}-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <FrontLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}

// Lightweight 2-layer GPU-composited perimeter foliage covering 100% of 4 corners & edges on mobile portrait & desktop
export const LushFoliageOverlay = forwardRef<HTMLDivElement>(function LushFoliageOverlay(_props, ref) {
  return (
    <div
      ref={ref}
      data-testid="preloader-lush-foliage"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
    >
      {/* 4 portrait-responsive corner bouquets */}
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
        mirrorTransform="translate(360, 0) scale(-1, 1)"
      />
      <CornerBouquet
        cornerId="bl"
        positionClass="bottom-0 left-0"
        originClass="origin-bottom-left"
        mirrorTransform="translate(0, 360) scale(1, -1)"
      />
      <CornerBouquet
        cornerId="br"
        positionClass="bottom-0 right-0"
        originClass="origin-bottom-right"
        mirrorTransform="translate(360, 360) scale(-1, -1)"
      />

      {/* Top edge garland (edge-to-edge on portrait mobile) */}
      <div
        data-foliage-cluster="top"
        data-foliage-layer="edge"
        className="pointer-events-none absolute left-1/2 top-0 z-[14] h-[16vh] w-[104vw] -translate-x-1/2 origin-top will-change-transform md:h-[15vh] md:w-[58vw] md:max-w-[780px]"
      >
        <svg viewBox="0 0 640 120" preserveAspectRatio="xMidYMin slice" className="h-full w-full">
          <g data-foliage-depth="back">
            <path data-foliage-stem="true" d={HORIZ_STEM} stroke="#21381B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            {HORIZ_BACK_LEAVES.map((leaf, i) => (
              <g key={`top-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <BroadLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>
          <g data-foliage-depth="front">
            {HORIZ_FRONT_LEAVES.map((leaf, i) => (
              <g key={`top-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <FrontLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Bottom edge garland */}
      <div
        data-foliage-cluster="bot"
        data-foliage-layer="edge"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[14] h-[16vh] w-[104vw] -translate-x-1/2 origin-bottom will-change-transform md:h-[15vh] md:w-[58vw] md:max-w-[780px]"
      >
        <svg viewBox="0 0 640 120" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
          <g transform="translate(0, 120) scale(1, -1)">
            <g data-foliage-depth="back">
              <path data-foliage-stem="true" d={HORIZ_STEM} stroke="#21381B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              {HORIZ_BACK_LEAVES.map((leaf, i) => (
                <g key={`bot-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                  <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                    <BroadLeaf fill={leaf.fill} />
                  </g>
                </g>
              ))}
            </g>
            <g data-foliage-depth="front">
              {HORIZ_FRONT_LEAVES.map((leaf, i) => (
                <g key={`bot-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                  <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                    <FrontLeaf fill={leaf.fill} />
                  </g>
                </g>
              ))}
            </g>
          </g>
        </svg>
      </div>

      {/* Left side garland (fills full side height on tall portrait phones) */}
      <div
        data-foliage-cluster="left"
        data-foliage-layer="edge"
        className="pointer-events-none absolute left-0 top-1/2 z-[14] h-[68vh] w-[28vw] -translate-y-1/2 origin-left will-change-transform md:h-[58vh] md:w-[15vw] md:max-w-[190px]"
      >
        <svg viewBox="0 0 140 520" preserveAspectRatio="xMinYMid slice" className="h-full w-full">
          <g data-foliage-depth="back">
            <path data-foliage-stem="true" d={VERT_STEM} stroke="#21381B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            {VERT_BACK_LEAVES.map((leaf, i) => (
              <g key={`left-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <BroadLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>
          <g data-foliage-depth="front">
            {VERT_FRONT_LEAVES.map((leaf, i) => (
              <g key={`left-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <FrontLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Right side garland */}
      <div
        data-foliage-cluster="right"
        data-foliage-layer="edge"
        className="pointer-events-none absolute right-0 top-1/2 z-[14] h-[68vh] w-[28vw] -translate-y-1/2 origin-right will-change-transform md:h-[58vh] md:w-[15vw] md:max-w-[190px]"
      >
        <svg viewBox="0 0 140 520" preserveAspectRatio="xMaxYMid slice" className="h-full w-full">
          <g transform="translate(140, 0) scale(-1, 1)">
            <g data-foliage-depth="back">
              <path data-foliage-stem="true" d={VERT_STEM} stroke="#21381B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              {VERT_BACK_LEAVES.map((leaf, i) => (
                <g key={`right-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                  <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                    <BroadLeaf fill={leaf.fill} />
                  </g>
                </g>
              ))}
            </g>
            <g data-foliage-depth="front">
              {VERT_FRONT_LEAVES.map((leaf, i) => (
                <g key={`right-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                  <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                    <FrontLeaf fill={leaf.fill} />
                  </g>
                </g>
              ))}
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
});
