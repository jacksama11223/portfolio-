import { forwardRef } from 'react';
import {
  CORNER_BACK_LEAVES,
  CORNER_FRONT_LEAVES,
  CORNER_STEMS,
} from './preloaderArtwork';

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
                  <TinyLeaf fill={leaf.fill} withRib={leaf.withRib} />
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
