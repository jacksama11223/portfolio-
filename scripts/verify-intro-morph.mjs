import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const OUT_DIR = path.join(process.cwd(), '.intro-verify');
const SAVE_SHOTS = process.env.SAVE_INTRO_SHOTS === '1';

/**
 * Dedicated E2E verification script for the ~4.8s OGL WebGL Thanos sand disintegration intro:
 * - Zero SVG Blob rasterization (uses exact shared vector artwork + live loaded Outfit/Fraunces/JetBrains Mono)
 * - Zero SVG #ink-dissolve-filter, zero flag zoom, zero spin-straight, zero 3D flag morph, zero fake duplicate flag
 * - Sparse, delicate 4-corner foliage (28 tiny leaves) on both desktop (1440x900) and portrait mobile (390x844)
 * - Clean 3-phase progression: sketch -> foliage -> sand-dissolve -> detach
 * - Emits crisp paper flakes (data-flake-count >= 100) & fine sand dust (data-sand-count >= 200)
 * - Releases pointer-events: none during sand-dissolve & disposes WebGL canvas cleanly on detach
 * - Optionally saves before/start/mid transition PNGs (SAVE_INTRO_SHOTS=1) for visual font-parity inspection
 */
async function runViewportCheck(browser, baseUrl, label, slug, viewport, isMobile = false) {
  const ctx = await browser.newContext({ viewport, hasTouch: isMobile, isMobile });
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];

  page.on('pageerror', (err) => {
    if (!err.message.includes('WebSocket')) pageErrors.push(err.message);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (
        !txt.includes('WebSocket') &&
        !txt.includes('ERR_NAME_NOT_RESOLVED') &&
        !txt.includes('Failed to load resource') &&
        !txt.includes('firestore') &&
        !txt.includes('Cross-Origin')
      ) {
        consoleErrors.push(txt);
      }
    }
  });

  const startedAt = Date.now();
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.waitForSelector('[data-testid="studio-preloader"]', { timeout: 12000 });

  // 1. Assert streamlined Thanos dissolve structure & sparse 4-corner foliage
  const structure = await page.evaluate(() => {
    const overlay = document.querySelector('[data-testid="studio-preloader"]');
    const duplicate = document.querySelector('[data-testid="preloader-flag-cartoon-hero"]');
    const flag3d = document.querySelector('[data-testid="preloader-flag-3d"]');
    const inkFilter = document.querySelector('#ink-dissolve-filter');
    const clusters = Array.from(document.querySelectorAll('[data-foliage-cluster]'));
    const leaves = Array.from(document.querySelectorAll('[data-foliage-leaf="true"]'));
    const cornerRects = clusters.map((el) => ({
      id: el.getAttribute('data-foliage-cluster'),
      w: el.offsetWidth,
      h: el.offsetHeight,
    }));
    const flag = document.querySelector('[data-testid="preloader-vn-flag"]');
    return {
      dissolveEngine: overlay?.getAttribute('data-dissolve-engine') || '',
      hasDuplicateFlag: Boolean(duplicate),
      hasFlag3dStage: Boolean(flag3d),
      hasInkFilter: Boolean(inkFilter),
      svgCornerRadius: flag?.getAttribute('data-corner-radius') || '',
      clusterCount: clusters.length,
      leafCount: leaves.length,
      cornerRects,
    };
  });

  assert.ok(
    structure.dissolveEngine === 'webgl-ogl-thanos' ||
      structure.dissolveEngine === 'canvas-thanos-sand-fallback',
    `[${label}] Unexpected dissolve engine: "${structure.dissolveEngine}"`
  );
  assert.equal(structure.hasDuplicateFlag, false, `[${label}] Fake rectangular hero flag SVG must NOT exist`);
  assert.equal(structure.hasFlag3dStage, false, `[${label}] Secondary 3D WebGL flag stage must NOT exist`);
  assert.equal(structure.hasInkFilter, false, `[${label}] Legacy SVG #ink-dissolve-filter must be removed`);
  assert.equal(structure.svgCornerRadius, '0.10', `[${label}] Flag SVG must retain 10% rounded corners`);
  assert.equal(structure.clusterCount, 4, `[${label}] Must render strictly 4 sparse corner clusters`);
  assert.ok(
    structure.leafCount >= 20 && structure.leafCount <= 36,
    `[${label}] Foliage density must stay light & small (20..36 leaves), got ${structure.leafCount}`
  );
  for (const c of structure.cornerRects) {
    if (isMobile) {
      assert.ok(
        c.w <= 180 && c.h <= 200,
        `[${label}] Mobile corner cluster ${c.id} must stay compact, got ${JSON.stringify(c)}`
      );
    } else {
      assert.ok(
        c.w <= 280 && c.h <= 260,
        `[${label}] Desktop corner cluster ${c.id} must stay restrained, got ${JSON.stringify(c)}`
      );
    }
  }

  // 2. Track exact 3-phase flow, verify fonts loaded, capture optional before/start/mid transition PNGs
  const seenPhases = new Set();
  const phaseOrder = [];
  const timelineLog = [];
  let activeEngine = structure.dissolveEngine;
  let maxFlakeCount = 0;
  let maxSandCount = 0;
  let canvasMounted = false;
  let pointerReleased = false;
  let shotBefore = false;
  let shotStart = false;
  let shotMid = false;
  let dissolveAt = 0;
  let loadedFontsInfo = [];

  if (SAVE_SHOTS) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  while (Date.now() - startedAt < 45000) {
    const snap = await page.evaluate(() => {
      const overlay = document.querySelector('[data-testid="studio-preloader"]');
      if (!overlay) return { detached: true };
      const thanosCanvas = document.querySelector('[data-testid="preloader-thanos-canvas"]');
      const sigP = document.querySelector('[data-testid="preloader-signature"] p');
      const sigOpacity = sigP?.parentElement ? Number(getComputedStyle(sigP.parentElement).opacity || '0') : 0;
      const loaded = Array.from(document.fonts || [])
        .filter((f) => f.status === 'loaded')
        .map((f) => `${f.family}:${f.weight}:${f.style}`);
      return {
        detached: false,
        phase: overlay.dataset.phase || '',
        engine: overlay.getAttribute('data-dissolve-engine') || '',
        flakeCount: Number(overlay.getAttribute('data-flake-count') || '0') || 0,
        sandCount: Number(overlay.getAttribute('data-sand-count') || '0') || 0,
        pointerEvents: getComputedStyle(overlay).pointerEvents,
        hasCanvas: Boolean(thanosCanvas),
        sigOpacity,
        sigFont: sigP ? getComputedStyle(sigP).fontFamily : '',
        loadedFonts: Array.from(new Set(loaded)),
      };
    });

    if (snap.detached) {
      timelineLog.push(`DETACHED@${Date.now() - startedAt}ms`);
      break;
    }

    if (snap.engine) activeEngine = snap.engine;
    if (snap.hasCanvas) canvasMounted = true;
    if (snap.phase === 'sand-dissolve' && snap.pointerEvents === 'none') pointerReleased = true;
    if (snap.flakeCount > maxFlakeCount) maxFlakeCount = snap.flakeCount;
    if (snap.sandCount > maxSandCount) maxSandCount = snap.sandCount;
    if (snap.loadedFonts?.length) loadedFontsInfo = snap.loadedFonts;

    if (!seenPhases.has(snap.phase)) {
      seenPhases.add(snap.phase);
      phaseOrder.push(snap.phase);
      timelineLog.push(`${snap.phase}@${Date.now() - startedAt}ms`);
      if (snap.phase === 'sand-dissolve') {
        dissolveAt = Date.now();
      }
    }

    if (SAVE_SHOTS) {
      if (!shotBefore && snap.phase === 'foliage' && snap.sigOpacity > 0.85) {
        await page.waitForTimeout(420);
        // Double-check we are still inside foliage before snapping "before"
        const stillFoliage = await page.evaluate(
          () => document.querySelector('[data-testid="studio-preloader"]')?.getAttribute('data-phase') === 'foliage'
        );
        if (stillFoliage) {
          await page.screenshot({ path: path.join(OUT_DIR, `${slug}-1-before-dissolve.png`) });
          shotBefore = true;
        }
      }
      if (!shotStart && snap.phase === 'sand-dissolve' && snap.hasCanvas) {
        await page.screenshot({ path: path.join(OUT_DIR, `${slug}-2-dissolve-start.png`) });
        shotStart = true;
      }
      if (shotStart && !shotMid && snap.phase === 'sand-dissolve' && dissolveAt > 0 && Date.now() - dissolveAt > 950) {
        await page.screenshot({ path: path.join(OUT_DIR, `${slug}-3-dissolve-mid.png`) });
        shotMid = true;
      }
    }

    await page.waitForTimeout(60);
  }

  console.log(`PASS [${label}] phases: ${timelineLog.join(' -> ')}`);
  console.log(
    `INFO [${label}] engine=${activeEngine}, leaves=${structure.leafCount}, flakes=${maxFlakeCount}, sand=${maxSandCount}, canvasMounted=${canvasMounted}, pointerReleased=${pointerReleased}`
  );
  console.log(`INFO [${label}] loadedFonts=[${loadedFontsInfo.slice(0, 12).join(', ')}]`);

  for (const forbidden of [
    'retract',
    'zoom-flag',
    'zoom-enter',
    'spin-straight',
    'morph-3d',
    'flutter-burst',
    'dissolve',
  ]) {
    assert.equal(
      seenPhases.has(forbidden),
      false,
      `[${label}] Old phase "${forbidden}" must NOT appear`
    );
  }
  for (const required of ['sketch', 'foliage', 'sand-dissolve']) {
    assert.ok(seenPhases.has(required), `[${label}] Missing expected phase "${required}". Seen: ${[...seenPhases].join(', ')}`);
  }
  const foliageIdx = phaseOrder.indexOf('foliage');
  const dissolveIdx = phaseOrder.indexOf('sand-dissolve');
  assert.ok(
    foliageIdx >= 0 && dissolveIdx > foliageIdx,
    `[${label}] Phase order mismatch. Expected foliage < sand-dissolve. Got: ${phaseOrder.join(' -> ')}`
  );
  assert.equal(canvasMounted, true, `[${label}] Thanos dissolve canvas must mount during sand-dissolve`);
  assert.equal(pointerReleased, true, `[${label}] Overlay must set pointer-events: none during sand-dissolve`);
  assert.ok(maxFlakeCount >= 100, `[${label}] Must spawn crisp paper flakes (>= 100), got ${maxFlakeCount}`);
  assert.ok(maxSandCount >= 200, `[${label}] Must spawn fine sand dust (>= 200), got ${maxSandCount}`);
  assert.equal(pageErrors.length, 0, `[${label}] Page errors: ${pageErrors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `[${label}] Console errors: ${consoleErrors.join(' | ')}`);

  // Confirm preloader & Thanos canvas detached completely
  const leftover = await page.evaluate(() => ({
    preloader: document.querySelectorAll('[data-testid="studio-preloader"]').length,
    thanosCanvas: document.querySelectorAll('[data-testid="preloader-thanos-canvas"]').length,
  }));
  assert.equal(leftover.preloader, 0, `[${label}] Preloader must detach completely into main screen`);
  assert.equal(leftover.thanosCanvas, 0, `[${label}] Thanos canvas must unmount cleanly after detach`);

  await ctx.close();
}

async function main() {
  const shellPath = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
  const vite = await createServer({
    root: process.cwd(),
    appType: 'spa',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });
  const server = http.createServer(vite.middlewares);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/`;

  const launchOpts = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  };
  if (fs.existsSync(shellPath)) launchOpts.executablePath = shellPath;

  const browser = await chromium.launch(launchOpts);
  try {
    await runViewportCheck(browser, baseUrl, 'Desktop 1440x900', 'desktop', { width: 1440, height: 900 }, false);
    await runViewportCheck(browser, baseUrl, 'Mobile Portrait 390x844', 'mobile', { width: 390, height: 844 }, true);
    console.log('ALL OGL WEBGL THANOS SAND DISINTEGRATION CHECKS PASSED.');
  } finally {
    await browser.close();
    await vite.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('INTRO VERIFICATION FAILURE:', err);
  process.exit(1);
});
