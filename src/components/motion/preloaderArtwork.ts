export const FLAG_CORNER_RADIUS_RATIO = 0.1;

export function buildFlagStarPath(cx: number, cy: number, outerR: number): string {
  const innerR = outerR * (Math.sin((18 * Math.PI) / 180) / Math.sin((54 * Math.PI) / 180));
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

// Hand-drawn center-line stroke paths for "JACK" (upper row) & "DEV" (lower row)
export const JACK_STROKES: Array<{ id: string; d: string }> = [
  { id: 'jack-j', d: 'M 152 106 L 160 158 Q 160 176 142 174 Q 126 172 124 156' },
  { id: 'jack-a1', d: 'M 186 168 L 210 92 L 236 162' },
  { id: 'jack-a2', d: 'M 193 142 L 228 139' },
  { id: 'jack-c', d: 'M 298 99 Q 272 88 258 108 Q 248 128 258 150 Q 270 168 302 154' },
  { id: 'jack-k1', d: 'M 326 84 L 330 156' },
  { id: 'jack-k2', d: 'M 372 84 L 330 124 L 378 152' },
];

export const DEV_STROKES: Array<{ id: string; d: string }> = [
  { id: 'dev-d1', d: 'M 212 184 L 218 248' },
  { id: 'dev-d2', d: 'M 212 184 Q 266 178 272 212 Q 276 245 218 248' },
  { id: 'dev-e1', d: 'M 298 182 L 304 244' },
  { id: 'dev-e2', d: 'M 298 182 L 340 176' },
  { id: 'dev-e3', d: 'M 300 212 L 334 207' },
  { id: 'dev-e4', d: 'M 304 244 L 346 238' },
  { id: 'dev-v', d: 'M 358 176 L 386 234 L 408 170' },
];

// Waving Vietnam flag right beside JACK DEV with soft 10% rounded corners
export const FLAG_POLE_D = 'M 402 90 L 424 184';
export const FLAG_WAVE_D =
  'M 412 88 C 448 73, 478 106, 513 88 Q 521 84 523 93 L 535 147 Q 537 156 529 160 C 493 176, 464 146, 429 161 Q 421 164 419 155 L 407 100 Q 405 91 412 88 Z';
export const FLAG_STAR_D = buildFlagStarPath(471, 125, 22);

// Inner botanical vines wrapping gently around JACK DEV & flagpole
export const VINE_STEMS = [
  'M 136 126 Q 92 108 58 66 Q 46 52 38 40',
  'M 150 176 Q 108 196 74 176 Q 52 162 46 144',
  'M 234 96 Q 246 52 278 36 Q 302 24 316 32',
  'M 380 96 Q 396 54 434 38 Q 454 30 468 38',
  'M 426 174 Q 486 198 548 182 Q 584 172 604 144',
  'M 248 252 Q 214 274 182 260 Q 160 250 156 236',
];

export interface InnerLeafSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  fill: string;
}

export const BOTANICAL_LEAVES: InnerLeafSpec[] = [
  { x: 112, y: 112, rot: -135, scale: 1.1, fill: '#4E7537' },
  { x: 96, y: 100, rot: -45, scale: 1.05, fill: '#5F8743' },
  { x: 82, y: 88, rot: -140, scale: 0.98, fill: '#476A32' },
  { x: 68, y: 74, rot: -52, scale: 0.9, fill: '#6C964B' },
  { x: 54, y: 58, rot: -120, scale: 0.85, fill: '#5A803F' },
  { x: 120, y: 184, rot: 145, scale: 0.98, fill: '#567B3C' },
  { x: 92, y: 186, rot: -130, scale: 0.9, fill: '#6E984D' },
  { x: 64, y: 168, rot: -65, scale: 0.82, fill: '#4D7136' },
  { x: 244, y: 68, rot: -115, scale: 0.9, fill: '#638C45' },
  { x: 264, y: 46, rot: -20, scale: 0.95, fill: '#4E7437' },
  { x: 294, y: 31, rot: 18, scale: 0.84, fill: '#739D50' },
  { x: 396, y: 72, rot: -105, scale: 0.9, fill: '#587E3D' },
  { x: 422, y: 46, rot: -18, scale: 0.98, fill: '#6D964B' },
  { x: 452, y: 35, rot: 14, scale: 0.86, fill: '#4D7136' },
  { x: 466, y: 184, rot: 45, scale: 1.0, fill: '#5D8441' },
  { x: 506, y: 192, rot: -38, scale: 0.95, fill: '#4D7236' },
  { x: 544, y: 184, rot: 35, scale: 0.96, fill: '#6E974C' },
  { x: 576, y: 168, rot: -35, scale: 0.88, fill: '#5A813E' },
  { x: 598, y: 150, rot: -65, scale: 0.8, fill: '#76A153' },
  { x: 222, y: 263, rot: 155, scale: 0.84, fill: '#53773A' },
  { x: 188, y: 262, rot: -135, scale: 0.8, fill: '#699249' },
];

export interface CornerLeafSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  fill: string;
  withRib?: boolean;
}

const BACK_TONES = ['#2E4E27', '#3D6231'];
const FRONT_TONES = ['#547F3D', '#6D9950', '#81AC5E'];

// Two slim organic corner stems anchored at top-left (0, 0) in a 240x240 corner space
export const CORNER_STEMS = [
  'M -6 -4 Q 58 26 118 82 Q 148 110 172 138',
  'M 12 -6 Q 38 66 56 146',
];

// Sparse, small delicate leaves (7 per corner -> 28 leaves total across all 4 corners)
export const CORNER_BACK_LEAVES: CornerLeafSpec[] = [
  { x: 14, y: 12, rot: 30, scale: 0.78, fill: BACK_TONES[0] },
  { x: 56, y: 26, rot: 14, scale: 0.72, fill: BACK_TONES[1] },
  { x: 24, y: 66, rot: 76, scale: 0.74, fill: BACK_TONES[1] },
];

export const CORNER_FRONT_LEAVES: CornerLeafSpec[] = [
  { x: 88, y: 54, rot: 26, scale: 0.66, fill: FRONT_TONES[0], withRib: true },
  { x: 126, y: 92, rot: 42, scale: 0.58, fill: FRONT_TONES[1], withRib: true },
  { x: 162, y: 128, rot: 48, scale: 0.48, fill: FRONT_TONES[2], withRib: true },
  { x: 46, y: 118, rot: 82, scale: 0.56, fill: FRONT_TONES[1], withRib: true },
];

// Exact font stacks matching SVG <text> & CSS classes (.font-editorial = Fraunces, .font-mono-tech = JetBrains Mono)
export const PRELOADER_DISPLAY_FONT = "'Outfit', sans-serif";
export const PRELOADER_SIGNATURE_FONT = "'Fraunces', serif";
export const PRELOADER_DATE_FONT = "'JetBrains Mono', monospace";
