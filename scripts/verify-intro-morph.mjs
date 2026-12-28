import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/**
 * Dedicated E2E verification script for the ~7.95s single-flag zoom, 10% rounded corners,
 * calm 1.6s 360° spin-straight, 3D hoist-to-fly morph & final flutter-burst intro:
 * - Zero fake rectangular duplicate flag SVG
 * - Sparse, delicate 4-corner foliage on both desktop (1440x900) and portrait mobile (390x844)
 * - Matching 10% rounded corners (data-corner-radius="0.10") across hand-drawn SVG & 3D WebGL stage
 * - Calm 1.6s 360° Y-axis spin-straight (data-spin-duration="1.6")
 * - Full phase progression: sketch -> foliage -> retract -> zoom-flag -> spin-straight -> morph-3d -> flutter-burst -> dissolve -> detach
 * - Gold star dust & ocean-blue outward particle burst emitted during flutter-burst (data-burst-count >= 40)
 * - Dual-texture hoist-to-fly wind-wave morph WebGL shader compiles with zero console/GLSL errors
 */
async function runViewportCheck(browser, baseUrl, label, viewport, isMobile = false) {
  const ctx = await browser.newContext({ viewport, hasTouch: isMobile, isMobile });
  const page = await ctx.newPage();
  const pageErrors = [];
  const shaderOrConsoleErrors = [];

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
        shaderOrConsoleErrors.push(txt);
      }
    }
  });

  const startedAt = Date.now();
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.waitForSelector('[data-testid="studio-preloader"]', { timeout: 12000 });

  // 1. Assert NO fake rectangular duplicate flag, 10% rounded flag SVG, 1.6s spin attribute & sparse 4-corner foliage
  const structure = await page.evaluate(() => {
    const overlay = document.querySelector('[data-testid="studio-preloader"]');
    const duplicate = document.querySelector('[data-testid="preloader-flag-cartoon-hero"]');
    const clusters = Array.from(document.querySelectorAll('[data-foliage-cluster]'));
    const leaves = Array.from(document.querySelectorAll('[data-foliage-leaf="true"]'));
    const cornerRects = clusters.map((el) => ({
      id: el.getAttribute('data-foliage-cluster'),
      w: el.offsetWidth,
      h: el.offsetHeight,
    }));
    const flag = document.querySelector('[data-testid="preloader-vn-flag"]');
    const fRect = flag?.getBoundingClientRect();
    return {
      hasDuplicateFlag: Boolean(duplicate),
      spinDuration: overlay?.getAttribute('data-spin-duration') || '',
      svgCornerRadius: flag?.getAttribute('data-corner-radius') || '',
      clusterCount: clusters.length,
      leafCount: leaves.length,
      cornerRects,
      flagInitRect: fRect ? { x: fRect.x, y: fRect.y, w: fRect.width, h: fRect.height } : null,
    };
  });

  assert.equal(structure.hasDuplicateFlag, false, `[${label}] Fake rectangular hero flag SVG must NOT exist`);
  assert.equal(structure.spinDuration, '1.6', `[${label}] Spin duration must be calmed to 1.6s`);
  assert.equal(structure.svgCornerRadius, '0.10', `[${label}] Hand-drawn SVG flag must declare 10% corner radius (0.10)`);
  assert.equal(structure.clusterCount, 4, `[${label}] Must render strictly 4 sparse corner clusters (no crowded edge strips)`);
  assert.ok(
    structure.leafCount >= 20 && structure.leafCount <= 36,
    `[${label}] Foliage density must be light & small (20..36 leaves), got ${structure.leafCount}`
  );
  for (const c of structure.cornerRects) {
    if (isMobile) {
      assert.ok(
        c.w <= 180 && c.h <= 200,
        `[${label}] Mobile corner cluster ${c.id} must stay compact & never crowd center, got ${JSON.stringify(c)}`
      );
    } else {
      assert.ok(
        c.w <= 280 && c.h <= 260,
        `[${label}] Desktop corner cluster ${c.id} must stay restrained at corner, got ${JSON.stringify(c)}`
      );
    }
  }

  // 2. Track real phase sequence, capture rounded 3D flag parity, calm spin & outward burst particle count
  const seenPhases = new Set();
  const phaseOrder = [];
  const timelineLog = [];
  let zoomSnapshot = null;
  let spinSnapshot = null;
  let flutterSeen = false;
  let maxBurstCount = 0;
  let flag3dEngine = null;
  let flag3dCornerRadius = '';

  while (Date.now() - startedAt < 75000) {
    const snap = await page.evaluate(() => {
      const overlay = document.querySelector('[data-testid="studio-preloader"]');
      if (!overlay) return { detached: true };
      const phase = overlay.dataset.phase || '';
      const flag = document.querySelector('[data-testid="preloader-vn-flag"]');
      const flag3d = document.querySelector('[data-testid="preloader-flag-3d"]');
      const particleCanvas = document.querySelector('[data-testid="preloader-particles-canvas"]');
      const fRect = flag?.getBoundingClientRect();
      return {
        detached: false,
        phase,
        engine: flag3d?.getAttribute('data-flag-engine') || null,
        flag3dCornerRadius: flag3d?.getAttribute('data-corner-radius') || '',
        burstCount: Number(particleCanvas?.getAttribute('data-burst-count') || '0') || 0,
        flagRect: fRect
          ? { cx: fRect.left + fRect.width / 2, cy: fRect.top + fRect.height / 2, w: fRect.width, h: fRect.height }
          : null,
      };
    });

    if (snap.detached) {
      timelineLog.push(`DETACHED@${Date.now() - startedAt}ms`);
      break;
    }

    if (!seenPhases.has(snap.phase)) {
      seenPhases.add(snap.phase);
      phaseOrder.push(snap.phase);
      timelineLog.push(`${snap.phase}@${Date.now() - startedAt}ms`);
    }

    if (snap.phase === 'zoom-flag' && snap.flagRect) zoomSnapshot = snap;
    if (snap.phase === 'spin-straight') spinSnapshot = snap;
    if (snap.phase === 'flutter-burst') flutterSeen = true;
    if (snap.burstCount > maxBurstCount) maxBurstCount = snap.burstCount;
    if (snap.engine) flag3dEngine = snap.engine;
    if (snap.flag3dCornerRadius) flag3dCornerRadius = snap.flag3dCornerRadius;

    await page.waitForTimeout(160);
  }

  console.log(`PASS [${label}] phases: ${timelineLog.join(' -> ')}`);
  console.log(
    `INFO [${label}] corners: ${JSON.stringify(structure.cornerRects)}, leaves=${structure.leafCount}, radius=${structure.svgCornerRadius}/${flag3dCornerRadius}, spin=${structure.spinDuration}s, burstParticles=${maxBurstCount}, engine=${flag3dEngine}`
  );

  const requiredPhases = [
    'sketch',
    'foliage',
    'retract',
    'zoom-flag',
    'spin-straight',
    'morph-3d',
    'flutter-burst',
    'dissolve',
  ];
  for (const required of requiredPhases) {
    assert.ok(seenPhases.has(required), `[${label}] Missing expected phase "${required}". Seen: ${[...seenPhases].join(', ')}`);
  }
  const zoomIdx = phaseOrder.indexOf('zoom-flag');
  const spinIdx = phaseOrder.indexOf('spin-straight');
  const morphIdx = phaseOrder.indexOf('morph-3d');
  const flutterIdx = phaseOrder.indexOf('flutter-burst');
  const dissolveIdx = phaseOrder.indexOf('dissolve');
  assert.ok(
    zoomIdx >= 0 && spinIdx > zoomIdx && morphIdx > spinIdx && flutterIdx > morphIdx && dissolveIdx > flutterIdx,
    `[${label}] Phase order mismatch. Expected zoom-flag < spin-straight < morph-3d < flutter-burst < dissolve. Got: ${phaseOrder.join(' -> ')}`
  );
  assert.ok(zoomSnapshot, `[${label}] Must capture real zoomed flag geometry during zoom-flag`);
  assert.ok(spinSnapshot, `[${label}] Must observe real flag during calm 1.6s spin-straight phase`);
  assert.ok(flutterSeen, `[${label}] Must enter flutter-burst phase before dissolving`);
  assert.equal(flag3dCornerRadius, '0.10', `[${label}] 3D WebGL flag must match 10% rounded corners (0.10)`);
  assert.ok(
    maxBurstCount >= 40,
    `[${label}] Flutter burst must emit gold & ocean-blue outward particles (>= 40), got ${maxBurstCount}`
  );
  assert.equal(
    flag3dEngine,
    'webgl-glsl-dual-morph',
    `[${label}] Dual-texture hoist-to-fly morph 3D flag shader must mount cleanly`
  );
  assert.equal(pageErrors.length, 0, `[${label}] Page errors: ${pageErrors.join('; ')}`);
  assert.equal(
    shaderOrConsoleErrors.length,
    0,
    `[${label}] Console/GLSL errors: ${shaderOrConsoleErrors.join(' | ')}`
  );

  // Confirm preloader actually detached
  const stillThere = await page.locator('[data-testid="studio-preloader"]').count();
  assert.equal(stillThere, 0, `[${label}] Preloader must detach completely after dissolve`);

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
    await runViewportCheck(browser, baseUrl, 'Desktop 1440x900', { width: 1440, height: 900 }, false);
    await runViewportCheck(browser, baseUrl, 'Mobile Portrait 390x844', { width: 390, height: 844 }, true);
    console.log('ALL INTRO MORPH & SPARSE FOLIAGE VERIFICATION CHECKS PASSED.');
  } finally {
    await browser.close();
    await vite.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('INTRO MORPH TEST FAILURE:', err);
  process.exit(1);
});
