import { Geometry, Mesh, Program, Renderer, Texture, Transform, Triangle } from 'ogl';
import {
  BOTANICAL_LEAVES,
  CORNER_BACK_LEAVES,
  CORNER_FRONT_LEAVES,
  CORNER_STEMS,
  DEV_STROKES,
  FLAG_POLE_D,
  FLAG_STAR_D,
  FLAG_WAVE_D,
  JACK_STROKES,
  PRELOADER_DATE_FONT,
  PRELOADER_DISPLAY_FONT,
  PRELOADER_SIGNATURE_FONT,
  VINE_STEMS,
  type CornerLeafSpec,
} from './preloaderArtwork';

export type DissolveEngineKind = 'webgl-ogl-thanos' | 'canvas-thanos-sand-fallback';

export interface ThanosDissolveController {
  engine: DissolveEngineKind;
  flakeCount: number;
  sandCount: number;
  update: (progress: number, elapsedSec: number) => void;
  dispose: () => void;
}

export interface SnapshotSource {
  svg: SVGSVGElement | null;
  signatureEl: HTMLElement | null;
  viewportW: number;
  viewportH: number;
  dpr: number;
}

const NOISE_SIZE = 128;

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicValueNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const w = Math.max(1, Math.round(freq));
  const ix0 = ((x0 % w) + w) % w;
  const ix1 = (ix0 + 1) % w;
  const iy0 = ((y0 % w) + w) % w;
  const iy1 = (iy0 + 1) % w;

  const n00 = hash2D(ix0, iy0, seed);
  const n10 = hash2D(ix1, iy0, seed);
  const n01 = hash2D(ix0, iy1, seed);
  const n11 = hash2D(ix1, iy1, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/**
 * Generates a shared 128x128 scattered multi-octave FBM cluster noise map.
 * Used identically by both the GLSL fragment dissolve shader and the CPU particle builder
 * so every flake and sand grain lifts off from the exact pixel where its hole opens.
 */
function buildSharedNoiseField(aspect: number): { rgba: Uint8Array; scalar: Float32Array } {
  const rgba = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  const scalar = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  const safeAspect = Math.max(0.45, Math.min(2.6, aspect));

  for (let y = 0; y < NOISE_SIZE; y++) {
    const v = y / NOISE_SIZE;
    for (let x = 0; x < NOISE_SIZE; x++) {
      const u = x / NOISE_SIZE;
      const n1 = periodicValueNoise(u * safeAspect, v, 5, 11.3);
      const n2 = periodicValueNoise(u * safeAspect, v, 11, 27.9);
      const n3 = periodicValueNoise(u * safeAspect, v, 23, 41.7);
      const n4 = periodicValueNoise(u, v, 47, 73.1);

      const fbm = n1 * 0.44 + n2 * 0.3 + n3 * 0.17 + n4 * 0.09;
      const micro = hash2D(x, y, 91.5) * 0.11;
      const val = Math.max(0, Math.min(0.94, Math.pow(fbm, 1.08) * 0.88 + micro));

      const idx = y * NOISE_SIZE + x;
      scalar[idx] = val;
      const byte = Math.round(val * 255);
      const o = idx * 4;
      rgba[o] = byte;
      rgba[o + 1] = byte;
      rgba[o + 2] = byte;
      rgba[o + 3] = 255;
    }
  }

  return { rgba, scalar };
}

function sampleNoiseField(scalar: Float32Array, u: number, v: number): number {
  const cx = Math.max(0, Math.min(NOISE_SIZE - 1, Math.floor(u * NOISE_SIZE)));
  const cy = Math.max(0, Math.min(NOISE_SIZE - 1, Math.floor(v * NOISE_SIZE)));
  return scalar[cy * NOISE_SIZE + cx];
}

function createGraphiteHatchPattern(ctx: CanvasRenderingContext2D): CanvasPattern | string {
  const scale = 2;
  const tile = document.createElement('canvas');
  tile.width = 7 * scale;
  tile.height = 7 * scale;
  const tctx = tile.getContext('2d');
  if (!tctx) return '#242B26';

  tctx.scale(scale, scale);
  tctx.strokeStyle = 'rgba(38, 45, 39, 0.65)';
  tctx.lineWidth = 1.6;
  tctx.beginPath();
  tctx.moveTo(0, 0);
  tctx.lineTo(0, 7);
  tctx.stroke();

  tctx.strokeStyle = 'rgba(25, 31, 26, 0.4)';
  tctx.lineWidth = 0.9;
  tctx.beginPath();
  tctx.moveTo(3.5, 0);
  tctx.lineTo(3.5, 7);
  tctx.stroke();

  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return '#242B26';
  try {
    const matrix = new DOMMatrix().rotate(34).scale(1 / scale, 1 / scale);
    pattern.setTransform(matrix);
  } catch {
    // Fallback without matrix transform if unavailable
  }
  return pattern;
}

function createRedHatchPattern(ctx: CanvasRenderingContext2D): CanvasPattern | string {
  const scale = 2;
  const tile = document.createElement('canvas');
  tile.width = 6 * scale;
  tile.height = 6 * scale;
  const tctx = tile.getContext('2d');
  if (!tctx) return 'rgba(140, 29, 21, 0.25)';

  tctx.scale(scale, scale);
  tctx.strokeStyle = 'rgba(140, 29, 21, 0.35)';
  tctx.lineWidth = 1.1;
  tctx.beginPath();
  tctx.moveTo(0, 0);
  tctx.lineTo(0, 6);
  tctx.stroke();

  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return 'rgba(140, 29, 21, 0.25)';
  try {
    const matrix = new DOMMatrix().rotate(-24).scale(1 / scale, 1 / scale);
    pattern.setTransform(matrix);
  } catch {
    // Fallback without matrix transform if unavailable
  }
  return pattern;
}

function setCanvasLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  try {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = value;
  } catch {
    // Ignore on browsers without Canvas letterSpacing support
  }
}

function drawCornerClusterCanvas(
  ctx: CanvasRenderingContext2D,
  cornerId: 'tl' | 'tr' | 'bl' | 'br',
  vw: number,
  vh: number
) {
  const el = document.querySelector<HTMLElement>(`[data-foliage-cluster="${cornerId}"]`);
  const rect = el?.getBoundingClientRect();
  const isDesktop = vw >= 768;
  const cw =
    rect && rect.width > 0 ? rect.width : Math.min(vw * (isDesktop ? 0.2 : 0.38), isDesktop ? 260 : 160);
  const ch =
    rect && rect.height > 0 ? rect.height : Math.min(vh * (isDesktop ? 0.26 : 0.22), isDesktop ? 240 : 190);
  const scale = Math.min(cw / 240, ch / 240);

  let ox = 0;
  let oy = 0;
  if (cornerId === 'tr') ox = vw - cw;
  if (cornerId === 'bl') oy = vh - ch;
  if (cornerId === 'br') {
    ox = vw - cw;
    oy = vh - ch;
  }

  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  if (cornerId === 'tr') {
    ctx.translate(240, 0);
    ctx.scale(-1, 1);
  } else if (cornerId === 'bl') {
    ctx.translate(0, 240);
    ctx.scale(1, -1);
  } else if (cornerId === 'br') {
    ctx.translate(240, 240);
    ctx.scale(-1, -1);
  }

  ctx.strokeStyle = '#294522';
  ctx.lineCap = 'round';
  CORNER_STEMS.forEach((d, idx) => {
    ctx.lineWidth = idx === 0 ? 2.6 : 2.1;
    ctx.stroke(new Path2D(d));
  });

  const drawLeafList = (list: CornerLeafSpec[]) => {
    for (const leaf of list) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate((leaf.rot * Math.PI) / 180);
      ctx.scale(leaf.scale, leaf.scale);
      ctx.fillStyle = leaf.fill;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(11, -13, 32, -12, 46, 0);
      ctx.bezierCurveTo(32, 12, 11, 13, 0, 0);
      ctx.closePath();
      ctx.fill();
      if (leaf.withRib) {
        ctx.strokeStyle = 'rgba(30, 51, 23, 0.35)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(3, 0);
        ctx.quadraticCurveTo(22, -1, 40, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  drawLeafList(CORNER_BACK_LEAVES);
  drawLeafList(CORNER_FRONT_LEAVES);
  ctx.restore();
}

function drawExactCenterLockup(
  ctx: CanvasRenderingContext2D,
  svg: SVGSVGElement | null,
  left: number,
  top: number,
  width: number,
  height: number
) {
  const graphitePattern = createGraphiteHatchPattern(ctx);
  const redHatchPattern = createRedHatchPattern(ctx);

  // Resolve exact live computed font families from SVG <text> nodes so ZERO font shift ever occurs
  const textEls = svg ? Array.from(svg.querySelectorAll<SVGTextElement>('text')) : [];
  const jackStyle = textEls[0] ? getComputedStyle(textEls[0]) : null;
  const devStyle = textEls[1] ? getComputedStyle(textEls[1]) : null;

  const jackFamily = jackStyle?.fontFamily || PRELOADER_DISPLAY_FONT;
  const devFamily = devStyle?.fontFamily || PRELOADER_DISPLAY_FONT;

  ctx.save();
  ctx.translate(left, top);
  ctx.scale(width / 640, height / 300);

  // 1. Inner botanical vines & leaves wrapping around JACK DEV + flag
  ctx.strokeStyle = '#2C4A25';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  for (const d of VINE_STEMS) {
    ctx.stroke(new Path2D(d));
  }
  const innerLeafPath = new Path2D('M 0 0 Q 10 -8 24 0 Q 10 8 0 0 Z');
  for (const leaf of BOTANICAL_LEAVES) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate((leaf.rot * Math.PI) / 180);
    ctx.scale(leaf.scale, leaf.scale);
    ctx.fillStyle = leaf.fill;
    ctx.strokeStyle = '#243D1E';
    ctx.lineWidth = 0.9;
    ctx.fill(innerLeafPath);
    ctx.stroke(innerLeafPath);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Exact hatched JACK DEV typography using live loaded Outfit 800 webfont (NO Blob SVG isolation!)
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeStyle = '#1C221E';
  ctx.lineWidth = 2.4;

  // JACK: rotate(-4 240 130), x=128, y=162, 90px, 800, letter-spacing 0.04em
  ctx.save();
  ctx.translate(240, 130);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-240, -130);
  ctx.font = `800 90px ${jackFamily}`;
  setCanvasLetterSpacing(ctx, '3.6px');
  ctx.fillStyle = graphitePattern;
  ctx.fillText('JACK', 128, 162);
  ctx.strokeText('JACK', 128, 162);
  ctx.restore();

  // DEV: rotate(-6 300 212), x=208, y=240, 82px, 800, letter-spacing 0.05em
  ctx.save();
  ctx.translate(300, 212);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.translate(-300, -212);
  ctx.font = `800 82px ${devFamily}`;
  setCanvasLetterSpacing(ctx, '4.1px');
  ctx.fillStyle = graphitePattern;
  ctx.fillText('DEV', 208, 240);
  ctx.strokeText('DEV', 208, 240);
  ctx.restore();

  setCanvasLetterSpacing(ctx, '0px');
  ctx.restore();

  // 3. Hand-drawn live pencil center-line strokes on top of letters (exact z-order)
  ctx.strokeStyle = '#1E241F';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.8;
  for (const s of JACK_STROKES) {
    ctx.stroke(new Path2D(s.d));
  }
  ctx.lineWidth = 3.6;
  for (const s of DEV_STROKES) {
    ctx.stroke(new Path2D(s.d));
  }

  // 4. Soft 10% rounded Vietnam flag with red pencil hatch, golden star & wooden pole
  const flagPath = new Path2D(FLAG_WAVE_D);
  const starPath = new Path2D(FLAG_STAR_D);
  const polePath = new Path2D(FLAG_POLE_D);

  ctx.save();
  ctx.globalAlpha = 0.98;
  ctx.fillStyle = '#C93326';
  ctx.fill(flagPath);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = redHatchPattern;
  ctx.fill(flagPath);
  ctx.restore();

  ctx.fillStyle = '#F2C94C';
  ctx.strokeStyle = '#8C6A10';
  ctx.lineWidth = 0.9;
  ctx.fill(starPath);
  ctx.stroke(starPath);

  ctx.strokeStyle = '#2C241E';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.stroke(polePath);

  ctx.strokeStyle = '#1F2421';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke(flagPath);

  ctx.strokeStyle = '#4B3B0A';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke(starPath);

  ctx.beginPath();
  ctx.arc(401, 88, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#46382E';
  ctx.fill();
  ctx.strokeStyle = '#1F2421';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawExactSignature(
  ctx: CanvasRenderingContext2D,
  signatureEl: HTMLElement | null,
  vw: number,
  fallbackTop: number
) {
  const lines = signatureEl ? Array.from(signatureEl.querySelectorAll<HTMLParagraphElement>('p')) : [];

  if (lines.length === 0) {
    const isSm = vw >= 640;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#1B221D';
    ctx.font = `italic 400 ${isSm ? 30 : 20}px ${PRELOADER_SIGNATURE_FONT}`;
    ctx.fillText('Made by Hoang Dang Quang', vw * 0.5, fallbackTop);
    ctx.fillStyle = 'rgba(34, 43, 36, 0.9)';
    ctx.font = `600 ${isSm ? 14 : 12}px ${PRELOADER_DATE_FONT}`;
    setCanvasLetterSpacing(ctx, '0.16em');
    ctx.fillText('07/10/2004', vw * 0.5, fallbackTop + (isSm ? 38 : 26));
    setCanvasLetterSpacing(ctx, '0px');
    ctx.restore();
    return;
  }

  for (const p of lines) {
    const cs = getComputedStyle(p);
    const rect = p.getBoundingClientRect();
    const text = p.textContent?.trim() || '';
    if (!text || rect.height === 0) continue;

    ctx.save();
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color || '#1B221D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ls = cs.letterSpacing && cs.letterSpacing !== 'normal' ? cs.letterSpacing : '0px';
    setCanvasLetterSpacing(ctx, ls);
    ctx.fillText(text, rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
    setCanvasLetterSpacing(ctx, '0px');
    ctx.restore();
  }
}

/**
 * Synchronously captures the complete preloader composition straight onto an offscreen canvas
 * using shared vector paths, hatch patterns, and live loaded document fonts (Outfit, Fraunces,
 * JetBrains Mono). Zero sandboxed SVG Blob isolation, zero font shift, zero async race.
 */
export function capturePreloaderSnapshot(src: SnapshotSource): HTMLCanvasElement {
  const { viewportW: vw, viewportH: vh, dpr, svg, signatureEl } = src;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vw * dpr));
  canvas.height = Math.max(1, Math.round(vh * dpr));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Exact sage-green #7F9D79 radial paper backdrop
  const rx = vw * 0.75;
  const ry = vh * 0.65;
  const grad = ctx.createRadialGradient(
    vw * 0.46,
    vh * 0.42,
    0,
    vw * 0.46,
    vh * 0.42,
    Math.max(rx, ry)
  );
  grad.addColorStop(0, '#8FAB88');
  grad.addColorStop(0.52, '#7F9D79');
  grad.addColorStop(1, '#64825F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, vw, vh);

  // 2. Diagonal window light beam matching CSS layer
  const beam = ctx.createLinearGradient(0, 0, vw * 0.85, vh);
  beam.addColorStop(0, 'rgba(28, 42, 26, 0.18)');
  beam.addColorStop(0.24, 'rgba(28, 42, 26, 0)');
  beam.addColorStop(0.56, 'rgba(244, 250, 238, 0)');
  beam.addColorStop(0.68, 'rgba(244, 250, 238, 0.14)');
  beam.addColorStop(0.82, 'rgba(24, 38, 22, 0)');
  beam.addColorStop(1, 'rgba(24, 38, 22, 0.22)');
  ctx.fillStyle = beam;
  ctx.fillRect(0, 0, vw, vh);

  // 3. Subtle seeded sage-paper grain stipple
  const grainDots = vw < 640 ? 900 : 1800;
  for (let i = 0; i < grainDots; i++) {
    const gx = hash2D(i, 1.3, 4.1) * vw;
    const gy = hash2D(i, 7.9, 2.7) * vh;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 242, 225, 0.08)' : 'rgba(28, 40, 26, 0.08)';
    ctx.fillRect(gx, gy, 1.4, 1.4);
  }

  // 4. All 4 sparse corner leaf clusters (28 tiny leaves total)
  drawCornerClusterCanvas(ctx, 'tl', vw, vh);
  drawCornerClusterCanvas(ctx, 'tr', vw, vh);
  drawCornerClusterCanvas(ctx, 'bl', vw, vh);
  drawCornerClusterCanvas(ctx, 'br', vw, vh);

  // 5. Exact JACK DEV (Outfit 800 + graphite hatch) + hand-drawn strokes + 10% rounded Vietnam flag
  const svgRect = svg?.getBoundingClientRect();
  const drawW = svgRect && svgRect.width > 10 ? svgRect.width : Math.min(vw * 0.9, 680);
  const drawH = svgRect && svgRect.height > 10 ? svgRect.height : (drawW * 300) / 640;
  const drawX = svgRect && svgRect.width > 10 ? svgRect.left : (vw - drawW) * 0.5;
  const drawY = svgRect && svgRect.height > 10 ? svgRect.top : vh * 0.5 - drawH * 0.56;

  drawExactCenterLockup(ctx, svg, drawX, drawY, drawW, drawH);

  // 6. Exact signature lines (Fraunces italic + JetBrains Mono) read directly from DOM computed styles
  drawExactSignature(ctx, signatureEl, vw, drawY + drawH + 8);

  return canvas;
}

interface ParticleBuffers {
  positions: Float32Array;
  colors: Float32Array;
  thresholds: Float32Array;
  kinds: Float32Array;
  sizes: Float32Array;
  seeds: Float32Array;
  vels: Float32Array;
  flakeCount: number;
  sandCount: number;
}

function buildParticleBuffers(
  snapshot: HTMLCanvasElement,
  noiseScalar: Float32Array,
  viewportW: number
): ParticleBuffers {
  const isCompact = viewportW < 640;
  const sampleW = isCompact ? 130 : 180;
  const sampleH = Math.max(80, Math.round((sampleW * snapshot.height) / Math.max(1, snapshot.width)));

  const sampler = document.createElement('canvas');
  sampler.width = sampleW;
  sampler.height = sampleH;
  const sCtx = sampler.getContext('2d', { willReadFrequently: true });
  let pixels: Uint8ClampedArray | null = null;
  if (sCtx) {
    sCtx.drawImage(snapshot, 0, 0, sampleW, sampleH);
    try {
      pixels = sCtx.getImageData(0, 0, sampleW, sampleH).data;
    } catch {
      pixels = null;
    }
  }

  const targetFlakes = isCompact ? 620 : 1180;
  const targetSand = isCompact ? 1320 : 2580;
  const total = targetFlakes + targetSand;

  const positions = new Float32Array(total * 2);
  const colors = new Float32Array(total * 3);
  const thresholds = new Float32Array(total);
  const kinds = new Float32Array(total);
  const sizes = new Float32Array(total);
  const seeds = new Float32Array(total * 3);
  const vels = new Float32Array(total * 2);

  const readPixelRgb = (u: number, v: number): [number, number, number] => {
    if (!pixels) return [0.498, 0.616, 0.475];
    const px = Math.max(0, Math.min(sampleW - 1, Math.floor(u * sampleW)));
    const py = Math.max(0, Math.min(sampleH - 1, Math.floor((1 - v) * sampleH)));
    const idx = (py * sampleW + px) * 4;
    return [pixels[idx] / 255, pixels[idx + 1] / 255, pixels[idx + 2] / 255];
  };

  let cursor = 0;
  let flakeCount = 0;
  let sandCount = 0;
  let attempts = 0;

  while (cursor < total && attempts < total * 4) {
    attempts += 1;
    const isFlake =
      flakeCount < targetFlakes && (sandCount >= targetSand || hash2D(attempts, 3.1, 1.7) < 0.34);
    const u = hash2D(attempts, 9.2, 5.4);
    const v = hash2D(attempts, 4.7, 8.9);
    const [r, g, b] = readPixelRgb(u, v);

    // Subtle importance sampling: boost density on JACK DEV ink, red flag, gold star & corner leaves
    const distFromPaper = Math.abs(r - 0.5) + Math.abs(g - 0.61) + Math.abs(b - 0.47);
    if (distFromPaper < 0.14 && hash2D(attempts, 12.1, 3.3) > 0.42) {
      continue;
    }

    const baseThreshold = sampleNoiseField(noiseScalar, u, v);
    const jitter = (hash2D(attempts, 6.6, 2.2) - 0.5) * 0.03;
    const threshold = Math.max(0.01, Math.min(0.92, baseThreshold + jitter));

    const p2 = cursor * 2;
    const p3 = cursor * 3;
    positions[p2] = u;
    positions[p2 + 1] = v;

    const lift = isFlake ? 0.03 : 0.08 + hash2D(attempts, 2.8, 7.1) * 0.06;
    colors[p3] = Math.min(1, r + lift);
    colors[p3 + 1] = Math.min(1, g + lift * 0.9);
    colors[p3 + 2] = Math.min(1, b + lift * 0.65);

    thresholds[cursor] = threshold;
    kinds[cursor] = isFlake ? 0.0 : 1.0;

    if (isFlake) {
      sizes[cursor] = (isCompact ? 5.2 : 6.4) + hash2D(attempts, 14.3, 1.9) * (isCompact ? 5.8 : 7.8);
      flakeCount += 1;
    } else {
      sizes[cursor] = (isCompact ? 1.5 : 1.8) + hash2D(attempts, 15.7, 6.1) * (isCompact ? 2.1 : 2.8);
      sandCount += 1;
    }

    seeds[p3] = hash2D(attempts, 1.1, 13.7) * Math.PI * 2;
    seeds[p3 + 1] = (hash2D(attempts, 2.3, 17.5) - 0.5) * 7.5;
    seeds[p3 + 2] = 0.65 + hash2D(attempts, 5.9, 19.3) * 0.55;

    const vx =
      (isFlake ? 0.08 : 0.14) + (hash2D(attempts, 8.4, 11.2) - 0.35) * (isFlake ? 0.18 : 0.28);
    const vy = (isFlake ? 0.06 : 0.12) + hash2D(attempts, 7.2, 15.4) * (isFlake ? 0.2 : 0.3);
    vels[p2] = vx;
    vels[p2 + 1] = vy;

    cursor += 1;
  }

  return {
    positions: positions.subarray(0, cursor * 2),
    colors: colors.subarray(0, cursor * 3),
    thresholds: thresholds.subarray(0, cursor),
    kinds: kinds.subarray(0, cursor),
    sizes: sizes.subarray(0, cursor),
    seeds: seeds.subarray(0, cursor * 3),
    vels: vels.subarray(0, cursor * 2),
    flakeCount,
    sandCount,
  };
}

const QUAD_VERTEX = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

// Frame 0 is locked 100% untouched (active = 0, edge >= 0.09) so DOM->WebGL handoff is invisible
const QUAD_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform sampler2D tMap;
  uniform sampler2D tNoise;
  uniform float uProgress;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float n = texture2D(tNoise, vUv).r;
    float sweep = uProgress * 1.18 - 0.09;
    float edge = n - sweep;

    if (edge < 0.0) {
      discard;
    }

    float active = smoothstep(0.0, 0.075, uProgress);

    // Subtle loosening tremor just before each patch detaches into sand & flakes
    vec2 sampleUv = vUv;
    float loosen = smoothstep(0.055, 0.0, edge) * active;
    sampleUv.x += sin(vUv.y * 110.0 + uTime * 22.0) * 0.0022 * loosen;
    sampleUv.y += loosen * 0.0032;

    vec4 col = texture2D(tMap, clamp(sampleUv, 0.0, 1.0));

    // Fine crumbly dry-sand edge tint — zero shift at frame 0, subtle parchment rim while peeling
    float rim = smoothstep(0.055, 0.004, edge) * active;
    vec3 sandRim = vec3(0.88, 0.83, 0.67);
    col.rgb = mix(col.rgb, sandRim, rim * 0.42);

    // Extra ragged edge transparency break-up (strictly gated after active > 0)
    float grit = fract(sin(dot(vUv * 420.0, vec2(12.9898, 78.233))) * 43758.5453);
    if (active > 0.01 && edge < 0.022 && grit > edge / 0.022) {
      discard;
    }

    float tailFade = 1.0 - smoothstep(0.90, 1.0, uProgress);
    gl_FragColor = vec4(col.rgb, col.a * tailFade);
  }
`;

const PARTICLES_VERTEX = /* glsl */ `
  attribute vec2 position;
  attribute vec3 aColor;
  attribute float aThreshold;
  attribute float aKind;
  attribute float aSize;
  attribute vec3 aSeed;
  attribute vec2 aVel;

  uniform float uProgress;
  uniform float uTime;
  uniform float uDpr;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vAngle;

  void main() {
    float rawAge = (uProgress * 1.18 - 0.09) - aThreshold;
    float lifeSpan = mix(0.46, 0.56, aKind) * aSeed.z;
    float age = rawAge / max(0.08, lifeSpan);

    if (age <= 0.0 || age >= 1.0) {
      gl_PointSize = 0.0;
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      vAlpha = 0.0;
      return;
    }

    float easeAge = 1.0 - pow(1.0 - age, 1.85);
    float swirlX = sin(age * 6.2831 + aSeed.x + uTime * 1.4) * mix(0.022, 0.042, aKind);
    float swirlY = cos(age * 4.5 + aSeed.x * 1.7) * mix(0.015, 0.026, aKind);

    vec2 uvPos = position + aVel * easeAge + vec2(swirlX, swirlY) * age;
    vec2 clipPos = uvPos * 2.0 - 1.0;
    gl_Position = vec4(clipPos, 0.0, 1.0);

    float popIn = smoothstep(0.0, 0.09, age);
    float fadeOut = 1.0 - smoothstep(0.48, 1.0, age);
    vAlpha = popIn * fadeOut * mix(0.95, 0.85, aKind);
    vColor = aColor;
    vKind = aKind;
    vAngle = aSeed.x + age * aSeed.y;

    float shrink = mix(1.0, 0.42, age * age);
    gl_PointSize = max(1.0, aSize * shrink * uDpr);
  }
`;

const PARTICLES_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vAngle;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 p = gl_PointCoord - 0.5;

    if (vKind < 0.5) {
      float c = cos(vAngle);
      float s = sin(vAngle);
      vec2 rp = mat2(c, -s, s, c) * p;
      vec2 q = abs(rp) - vec2(0.32, 0.24);
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
      if (d > 0.06) discard;
      float edgeSoft = 1.0 - smoothstep(-0.02, 0.06, d);
      float shade = 0.90 + rp.x * 0.28 + rp.y * 0.16;
      gl_FragColor = vec4(vColor * shade, vAlpha * edgeSoft);
    } else {
      float dist = length(p);
      if (dist > 0.5) discard;
      float soft = 1.0 - smoothstep(0.14, 0.5, dist);
      gl_FragColor = vec4(vColor * 1.06, vAlpha * soft);
    }
  }
`;

function createCanvasFallbackController(
  container: HTMLElement,
  snapshot: HTMLCanvasElement,
  noiseScalar: Float32Array,
  viewportW: number,
  viewportH: number,
  dpr: number
): ThanosDissolveController {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewportW * dpr));
  canvas.height = Math.max(1, Math.round(viewportH * dpr));
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99;';
  canvas.setAttribute('data-testid', 'preloader-thanos-canvas');
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const isCompact = viewportW < 640;
  const cell = isCompact ? 20 : 18;
  const cols = Math.ceil(viewportW / cell);
  const rows = Math.ceil(viewportH / cell);

  interface Tile {
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    x: number;
    y: number;
    t: number;
    vx: number;
    vy: number;
    rot: number;
    color: string;
  }

  const tiles: Tile[] = [];
  let sPixels: Uint8ClampedArray | null = null;
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sc = sampleCanvas.getContext('2d', { willReadFrequently: true });
  if (sc) {
    sc.drawImage(snapshot, 0, 0, cols, rows);
    try {
      sPixels = sc.getImageData(0, 0, cols, rows).data;
    } catch {
      sPixels = null;
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols;
      const v = 1 - (r + 0.5) / rows;
      const t = Math.min(0.88, sampleNoiseField(noiseScalar, u, v));
      const pIdx = (r * cols + c) * 4;
      const color = sPixels
        ? `rgb(${sPixels[pIdx]},${sPixels[pIdx + 1]},${sPixels[pIdx + 2]})`
        : '#7F9D79';
      tiles.push({
        sx: c * cell * dpr,
        sy: r * cell * dpr,
        sw: cell * dpr,
        sh: cell * dpr,
        x: c * cell,
        y: r * cell,
        t,
        vx: 30 + (hash2D(c, r, 3.3) - 0.25) * 95,
        vy: -(25 + hash2D(c, r, 9.7) * 90),
        rot: (hash2D(c, r, 6.1) - 0.5) * 5.2,
        color,
      });
    }
  }

  const update = (progress: number) => {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewportW, viewportH);

    // Frame 0 untouched
    if (progress <= 0.001) {
      ctx.drawImage(snapshot, 0, 0, viewportW, viewportH);
      return;
    }

    const sweep = progress * 1.14 - 0.06;
    for (const tile of tiles) {
      if (sweep < tile.t) {
        ctx.drawImage(
          snapshot,
          tile.sx,
          tile.sy,
          tile.sw,
          tile.sh,
          tile.x,
          tile.y,
          cell + 0.5,
          cell + 0.5
        );
      }
    }

    for (const tile of tiles) {
      const raw = sweep - tile.t;
      if (raw <= 0 || raw >= 0.58) continue;
      const age = raw / 0.58;
      const alpha = (1 - age) * 0.92;
      const dx = tile.vx * age;
      const dy = tile.vy * age;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(tile.x + cell * 0.5 + dx, tile.y + cell * 0.5 + dy);
      ctx.rotate(tile.rot * age);
      const scale = 1 - age * 0.55;
      ctx.drawImage(
        snapshot,
        tile.sx,
        tile.sy,
        tile.sw,
        tile.sh,
        -cell * 0.5 * scale,
        -cell * 0.5 * scale,
        cell * scale,
        cell * scale
      );
      ctx.restore();

      ctx.fillStyle = tile.color;
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillRect(tile.x + dx * 1.28 + 4, tile.y + dy * 1.22 - 2, 2.5, 2.5);
      ctx.fillRect(tile.x + dx * 1.48 - 3, tile.y + dy * 1.4 + 4, 2, 2);
    }
    ctx.globalAlpha = 1;
  };

  update(0);

  return {
    engine: 'canvas-thanos-sand-fallback',
    flakeCount: tiles.length,
    sandCount: tiles.length * 2,
    update,
    dispose: () => {
      canvas.remove();
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

/**
 * Mounts the one-shot OGL WebGL Thanos sand disintegration overlay (quad noise dissolve + GPU Points).
 * Falls back automatically to Canvas 2D flake/sand rendering if WebGL context allocation fails.
 */
export function mountThanosDissolveEngine(
  container: HTMLElement,
  snapshot: HTMLCanvasElement,
  viewportW: number,
  viewportH: number,
  dpr: number
): ThanosDissolveController {
  const aspect = viewportW / Math.max(1, viewportH);
  const { rgba: noiseRgba, scalar: noiseScalar } = buildSharedNoiseField(aspect);

  try {
    const renderer = new Renderer({
      width: viewportW,
      height: viewportH,
      dpr,
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    });
    const gl = renderer.gl;
    if (!gl) {
      throw new Error('WebGL context unavailable');
    }

    const canvas = gl.canvas;
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99;';
    canvas.setAttribute('data-testid', 'preloader-thanos-canvas');
    container.appendChild(canvas);

    gl.clearColor(0, 0, 0, 0);

    const snapshotTexture = new Texture(gl, {
      image: snapshot,
      flipY: true,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      generateMipmaps: false,
    });

    const noiseTexture = new Texture(gl, {
      image: noiseRgba,
      width: NOISE_SIZE,
      height: NOISE_SIZE,
      format: gl.RGBA,
      internalFormat: gl.RGBA,
      type: gl.UNSIGNED_BYTE,
      flipY: false,
      wrapS: gl.REPEAT,
      wrapT: gl.REPEAT,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      generateMipmaps: false,
    });

    const scene = new Transform();

    const quadGeo = new Triangle(gl);
    const quadProgram = new Program(gl, {
      vertex: QUAD_VERTEX,
      fragment: QUAD_FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tMap: { value: snapshotTexture },
        tNoise: { value: noiseTexture },
        uProgress: { value: 0 },
        uTime: { value: 0 },
      },
    });
    const quadMesh = new Mesh(gl, { geometry: quadGeo, program: quadProgram });
    quadMesh.setParent(scene);

    const buffers = buildParticleBuffers(snapshot, noiseScalar, viewportW);
    const particleGeo = new Geometry(gl, {
      position: { size: 2, data: buffers.positions },
      aColor: { size: 3, data: buffers.colors },
      aThreshold: { size: 1, data: buffers.thresholds },
      aKind: { size: 1, data: buffers.kinds },
      aSize: { size: 1, data: buffers.sizes },
      aSeed: { size: 3, data: buffers.seeds },
      aVel: { size: 2, data: buffers.vels },
    });
    const particleProgram = new Program(gl, {
      vertex: PARTICLES_VERTEX,
      fragment: PARTICLES_FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uDpr: { value: dpr },
      },
    });
    const particleMesh = new Mesh(gl, {
      mode: gl.POINTS,
      geometry: particleGeo,
      program: particleProgram,
    });
    particleMesh.setParent(scene);

    let disposed = false;

    const update = (progress: number, elapsedSec: number) => {
      if (disposed) return;
      quadProgram.uniforms.uProgress.value = progress;
      quadProgram.uniforms.uTime.value = elapsedSec;
      particleProgram.uniforms.uProgress.value = progress;
      particleProgram.uniforms.uTime.value = elapsedSec;
      renderer.render({ scene });
    };

    // Draw untouched frame 0 immediately so hiding the DOM produces zero flash or shift
    update(0, 0);

    return {
      engine: 'webgl-ogl-thanos',
      flakeCount: buffers.flakeCount,
      sandCount: buffers.sandCount,
      update,
      dispose: () => {
        if (disposed) return;
        disposed = true;
        try {
          quadGeo.remove();
          particleGeo.remove();
          quadProgram.remove();
          particleProgram.remove();
          if (snapshotTexture.texture) gl.deleteTexture(snapshotTexture.texture);
          if (noiseTexture.texture) gl.deleteTexture(noiseTexture.texture);
          const ext = gl.getExtension('WEBGL_lose_context');
          ext?.loseContext();
        } catch {
          // Ignore disposal errors if context already lost
        }
        canvas.remove();
        canvas.width = 0;
        canvas.height = 0;
      },
    };
  } catch {
    return createCanvasFallbackController(container, snapshot, noiseScalar, viewportW, viewportH, dpr);
  }
}
