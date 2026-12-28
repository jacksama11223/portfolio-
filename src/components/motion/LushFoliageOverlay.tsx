import { forwardRef } from 'react';

interface LeafSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  fill: string;
}

// Restrained sage-forest palette harmonizing with #7F9D79 paper without overpowering the centerpiece
const BACK_TONES = ['#2E4E27', '#3D6231'];
const FRONT_TONES = ['#547F3D', '#6D9950', '#81AC5E'];

// Two slim organic corner stems anchored at top-left (0, 0) in a 240x240 corner space
const CORNER_STEMS = [
  'M -6 -4 Q 58 26 118 82 Q 148 110 172 138',
  'M 12 -6 Q 38 66 56 146',
];

// Sparse, small delicate leaves (7 per corner -> 28 leaves total across all 4 corners)
// Leaves stay compact near the outer rim so both mobile & desktop keep full focus on JACK DEV and the flag
const CORNER_BACK_LEAVES: LeafSpec[] = [
  { x: 14, y: 12, rot: 30, scale: 0.78, fill: BACK_TONES[0] },
  { x: 56, y: 26, rot: 14, scale: 0.72, fill: BACK_TONES[1] },
  { x: 24, y: 66, rot: 76, scale: 0.74, fill: BACK_TONES[1] },
];

const CORNER_FRONT_LEAVES: LeafSpec[] = [
  { x: 88, y: 54, rot: 26, scale: 0.66, fill: FRONT_TONES[0] },
  { x: 126, y: 92, rot: 42, scale: 0.58, fill: FRONT_TONES[1] },
  { x: 162, y: 128, rot: 48, scale: 0.48, fill: FRONT_TONES[2] },
  { x: 46, y: 118, rot: 82, scale: 0.56, fill: FRONT_TONES[1] },
];

function TinyLeaf({ fill, withRib }: { fill: string; withRib?: boolean }) {
  return (
    <>
      <path d="M 0 0 C 11 -13, 32 -12, 46 0 C 32 12, 11 13, 0 0 Z" fill={fill} />
      {withRib && (
        <path d="M 3 0 Q 22 -1 40 0" stroke="#1E3317" strokeWidth="0.9" opacity="0.35" fill="none" />
      )}
    </>
  );
}

function CornerCluster({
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
      className={`pointer-events-none absolute z-[15] h-[22vh] w-[38vw] max-h-[190px] max-w-[160px] will-change-transform md:h-[26vh] md:w-[20vw] md:max-h-[240px] md:max-w-[260px] ${positionClass} ${originClass}`}
    >
      <svg viewBox="0 0 240 240" preserveAspectRatio="xMinYMin meet" className="h-full w-full">
        <g transform={mirrorTransform}>
          <g data-foliage-depth="back">
            {CORNER_STEMS.map((d, i) => (
              <path
                key={`${cornerId}-stem-${i}`}
                data-foliage-stem="true"
                d={d}
                stroke="#294522"
                strokeWidth={i === 0 ? 2.6 : 2.1}
                strokeLinecap="round"
                fill="none"
              />
            ))}
            {CORNER_BACK_LEAVES.map((leaf, i) => (
              <g key={`${cornerId}-b-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <TinyLeaf fill={leaf.fill} />
                </g>
              </g>
            ))}
          </g>

          <g data-foliage-depth="front">
            {CORNER_FRONT_LEAVES.map((leaf, i) => (
              <g key={`${cornerId}-f-${i}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}>
                <g data-foliage-leaf="true" transform={`scale(${leaf.scale})`}>
                  <TinyLeaf fill={leaf.fill} withRib />
                </g>
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}

// Sparse, delicate 4-corner botanical accents keeping full visual focus on JACK DEV & the Vietnam flag
export const LushFoliageOverlay = forwardRef<HTMLDivElement>(function LushFoliageOverlay(_props, ref) {
  return (
    <div
      ref={ref}
      data-testid="preloader-lush-foliage"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
    >
      <CornerCluster
        cornerId="tl"
        positionClass="left-0 top-0"
        originClass="origin-top-left"
        mirrorTransform=""
      />
      <CornerCluster
        cornerId="tr"
        positionClass="right-0 top-0"
        originClass="origin-top-right"
        mirrorTransform="translate(240, 0) scale(-1, 1)"
      />
      <CornerCluster
        cornerId="bl"
        positionClass="bottom-0 left-0"
        originClass="origin-bottom-left"
        mirrorTransform="translate(0, 240) scale(1, -1)"
      />
      <CornerCluster
        cornerId="br"
        positionClass="bottom-0 right-0"
        originClass="origin-bottom-right"
        mirrorTransform="translate(240, 240) scale(-1, -1)"
      />
    </div>
  );
});
