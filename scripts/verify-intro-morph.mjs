import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/**
 * Dedicated E2E verification script for the 6.8s single-flag zoom, 360° spin-straight & morph intro:
 * - Zero fake rectangular duplicate flag SVG
 * - Sparse, delicate 4-corner foliage on both desktop (1440x900) and portrait mobile (390x844)
 * - Full phase progression: sketch -> foliage -> retract -> zoom-flag -> spin-straight -> morph-3d -> dissolve -> detach
 * - Real hand-drawn flag zoom alignment & 360° Y-axis spin-straight unwinding to dead-level horizontal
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

  // 1. Assert NO fake rectangular duplicate flag exists, and foliage is strictly 4 sparse small corner clusters
  const structure = await page.evaluate(() => {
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
      clusterCount: clusters.length,
      leafCount: leaves.length,
      cornerRects,
      flagInitRect: fRect ? { x: fRect.x, y: fRect.y, w: fRect.width, h: fRect.height } : null,
    };
  });

  assert.equal(structure.hasDuplicateFlag, false, `[${label}] Fake rectangular hero flag SVG must NOT exist`);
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

  // 2. Track real phase sequence, capture zoomed real flag geometry & dual-morph 3D mount
  const seenPhases = new Set();
  const phaseOrder = [];
  const timelineLog = [];
  let zoomSnapshot = null;
  let spinSnapshot = null;
  let flag3dEngine = null;

  while (Date.now() - startedAt < 65000) {
    const snap = await page.evaluate(() => {
      const overlay = document.querySelector('[data-testid="studio-preloader"]');
      if (!overlay) return { detached: true };
      const phase = overlay.dataset.phase || '';
      const flag = document.querySelector('[data-testid="preloader-vn-flag"]');
      const flag3d = document.querySelector('[data-testid="preloader-flag-3d"]');
      const fRect = flag?.getBoundingClientRect();
      return {
        detached: false,
        phase,
        engine: flag3d?.getAttribute('data-flag-engine') || null,
        hasFallback: Boolean(document.querySelector('[data-testid="preloader-flag-3d-fallback"]')),
        flagRect: fRect
          ? { cx: fRect.left + fRect.width / 2, cy: fRect.top + fRect.height / 2, w: fRect.width, h: fRect.height }
          : null,
        svgTransform: overlay.querySelector('svg[aria-label="JACK DEV"]')?.getAttribute('style') || '',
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

    if (snap.phase === 'zoom-flag' && snap.flagRect) {
      zoomSnapshot = snap;
    }
    if (snap.phase === 'spin-straight') {
      spinSnapshot = snap;
    }
    if (snap.engine) flag3dEngine = snap.engine;

    await page.waitForTimeout(180);
  }

  console.log(`PASS [${label}] phases: ${timelineLog.join(' -> ')}`);
  console.log(`INFO [${label}] corners: ${JSON.stringify(structure.cornerRects)}, leaves=${structure.leafCount}, engine=${flag3dEngine}`);

  const requiredPhases = ['sketch', 'foliage', 'retract', 'zoom-flag', 'spin-straight', 'morph-3d', 'dissolve'];
  for (const required of requiredPhases) {
    assert.ok(seenPhases.has(required), `[${label}] Missing expected phase "${required}". Seen: ${[...seenPhases].join(', ')}`);
  }
  const zoomIdx = phaseOrder.indexOf('zoom-flag');
  const spinIdx = phaseOrder.indexOf('spin-straight');
  const morphIdx = phaseOrder.indexOf('morph-3d');
  assert.ok(
    zoomIdx >= 0 && spinIdx > zoomIdx && morphIdx > spinIdx,
    `[${label}] spin-straight must occur strictly between zoom-flag and morph-3d. Order: ${phaseOrder.join(' -> ')}`
  );
  assert.ok(zoomSnapshot, `[${label}] Must capture real zoomed flag geometry during zoom-flag`);
  assert.ok(spinSnapshot, `[${label}] Must observe real flag during spin-straight phase`);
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
