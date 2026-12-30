import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/**
 * Dedicated E2E verification script for the ~4.2s organic ink/smoke dissolve intro:
 * - Uses built-in GSAP + SVG turbulence noise filter (#ink-dissolve-filter: feTurbulence + feDisplacementMap)
 * - Zero flag zoom, zero spin-straight, zero 3D flag morph, zero flutter-burst, zero fake duplicate flag
 * - Sparse, delicate 4-corner foliage (28 tiny leaves) on both desktop (1440x900) and portrait mobile (390x844)
 * - Clean 3-phase progression: sketch -> foliage -> dissolve -> detach
 * - Emits drifting ink/smoke wisps (data-smoke-count >= 20) & activates SVG displacement during dissolve
 * - Zero JS/console errors
 */
async function runViewportCheck(browser, baseUrl, label, viewport, isMobile = false) {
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

  // 1. Assert streamlined ink/smoke dissolve structure & sparse 4-corner foliage
  const structure = await page.evaluate(() => {
    const overlay = document.querySelector('[data-testid="studio-preloader"]');
    const duplicate = document.querySelector('[data-testid="preloader-flag-cartoon-hero"]');
    const flag3d = document.querySelector('[data-testid="preloader-flag-3d"]');
    const filterEl = document.querySelector('#ink-dissolve-filter');
    const hasTurbulence = Boolean(filterEl?.querySelector('feTurbulence'));
    const hasDisplace = Boolean(filterEl?.querySelector('feDisplacementMap'));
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
      hasInkFilter: Boolean(filterEl),
      hasTurbulence,
      hasDisplace,
      svgCornerRadius: flag?.getAttribute('data-corner-radius') || '',
      clusterCount: clusters.length,
      leafCount: leaves.length,
      cornerRects,
    };
  });

  assert.equal(structure.dissolveEngine, 'gsap-svg-turbulence', `[${label}] Must use GSAP + SVG turbulence dissolve`);
  assert.equal(structure.hasDuplicateFlag, false, `[${label}] Fake rectangular hero flag SVG must NOT exist`);
  assert.equal(structure.hasFlag3dStage, false, `[${label}] Secondary 3D WebGL flag stage must NOT exist`);
  assert.equal(
    structure.hasInkFilter && structure.hasTurbulence && structure.hasDisplace,
    true,
    `[${label}] #ink-dissolve-filter must contain feTurbulence and feDisplacementMap`
  );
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

  // 2. Track exact 3-phase flow, verify ink filter activates & smoke wisps emit during dissolve
  const seenPhases = new Set();
  const phaseOrder = [];
  const timelineLog = [];
  let maxSmokeCount = 0;
  let filterActivated = false;
  let maxDisplaceScale = 0;

  while (Date.now() - startedAt < 40000) {
    const snap = await page.evaluate(() => {
      const overlay = document.querySelector('[data-testid="studio-preloader"]');
      if (!overlay) return { detached: true };
      const phase = overlay.dataset.phase || '';
      const svg = overlay.querySelector('svg[aria-label="JACK DEV"]');
      const smokeCanvas = document.querySelector('[data-testid="preloader-smoke-canvas"]');
      const dispEl = document.querySelector('#ink-dissolve-filter feDisplacementMap');
      return {
        detached: false,
        phase,
        svgFilter: svg?.style?.filter || '',
        dispScale: Number(dispEl?.getAttribute('scale') || '0') || 0,
        smokeCount: Number(smokeCanvas?.getAttribute('data-smoke-count') || '0') || 0,
      };
    });

    if (snap.detached) {
      timelineLog.push(`DETACHED@${Date.now() - startedAt}ms`);
      break;
    }

    if (snap.svgFilter.includes('ink-dissolve-filter')) filterActivated = true;
    if (snap.dispScale > maxDisplaceScale) maxDisplaceScale = snap.dispScale;
    if (snap.smokeCount > maxSmokeCount) maxSmokeCount = snap.smokeCount;

    if (!seenPhases.has(snap.phase)) {
      seenPhases.add(snap.phase);
      phaseOrder.push(snap.phase);
      timelineLog.push(`${snap.phase}@${Date.now() - startedAt}ms`);
    }

    await page.waitForTimeout(120);
  }

  console.log(`PASS [${label}] phases: ${timelineLog.join(' -> ')}`);
  console.log(
    `INFO [${label}] corners: ${JSON.stringify(structure.cornerRects)}, leaves=${structure.leafCount}, filterActive=${filterActivated}, maxDisp=${maxDisplaceScale.toFixed(1)}, smokeWisps=${maxSmokeCount}`
  );

  for (const forbidden of ['retract', 'zoom-flag', 'zoom-enter', 'spin-straight', 'morph-3d', 'flutter-burst']) {
    assert.equal(
      seenPhases.has(forbidden),
      false,
      `[${label}] Old zoom/spin/morph phase "${forbidden}" must NOT appear`
    );
  }
  for (const required of ['sketch', 'foliage', 'dissolve']) {
    assert.ok(seenPhases.has(required), `[${label}] Missing expected phase "${required}". Seen: ${[...seenPhases].join(', ')}`);
  }
  const foliageIdx = phaseOrder.indexOf('foliage');
  const dissolveIdx = phaseOrder.indexOf('dissolve');
  assert.ok(
    foliageIdx >= 0 && dissolveIdx > foliageIdx,
    `[${label}] Phase order mismatch. Expected foliage < dissolve. Got: ${phaseOrder.join(' -> ')}`
  );
  assert.equal(filterActivated, true, `[${label}] SVG #ink-dissolve-filter must activate during dissolve`);
  assert.ok(maxDisplaceScale > 1, `[${label}] feDisplacementMap scale must ramp upward during ink dissolve, got ${maxDisplaceScale}`);
  assert.ok(maxSmokeCount >= 20, `[${label}] Must emit drifting ink/smoke wisps (>= 20), got ${maxSmokeCount}`);
  assert.equal(pageErrors.length, 0, `[${label}] Page errors: ${pageErrors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `[${label}] Console errors: ${consoleErrors.join(' | ')}`);

  // Confirm preloader detached completely
  const stillThere = await page.locator('[data-testid="studio-preloader"]').count();
  assert.equal(stillThere, 0, `[${label}] Preloader must detach completely into main screen`);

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
    console.log('ALL ORGANIC INK/SMOKE DISSOLVE INTRO VERIFICATION CHECKS PASSED.');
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
