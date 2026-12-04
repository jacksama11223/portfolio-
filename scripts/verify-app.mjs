import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, '.tmp-test-build');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

async function bundleTsModule(entryRelPath, outName) {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const outfile = path.join(TMP_DIR, `${outName}.mjs`);
  await esbuild.build({
    entryPoints: [path.join(ROOT, entryRelPath)],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    logLevel: 'silent',
  });
  return import(pathToFileURL(outfile).href);
}

function assertDeepKeyParity(viNode, enNode, trail = 'COPY') {
  assert.equal(typeof viNode, typeof enNode, `Type mismatch at ${trail}`);
  if (Array.isArray(viNode)) {
    assert.ok(Array.isArray(enNode), `Expected array at ${trail}.en`);
    assert.equal(viNode.length, enNode.length, `Array length mismatch at ${trail}`);
    viNode.forEach((item, idx) => {
      if (typeof item === 'object' && item !== null) {
        assertDeepKeyParity(item, enNode[idx], `${trail}[${idx}]`);
      }
    });
    return;
  }
  if (typeof viNode === 'object' && viNode !== null) {
    const viKeys = Object.keys(viNode).sort();
    const enKeys = Object.keys(enNode).sort();
    assert.deepEqual(viKeys, enKeys, `Locale key mismatch at ${trail}`);
    for (const key of viKeys) {
      assertDeepKeyParity(viNode[key], enNode[key], `${trail}.${key}`);
    }
    return;
  }
  if (typeof viNode === 'string') {
    assert.ok(viNode.trim().length > 0, `Empty VI string at ${trail}`);
    assert.ok(enNode.trim().length > 0, `Empty EN string at ${trail}`);
  }
}

async function waitForHttpOk(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.text();
      }
    } catch {
      // retry until timeout
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function run() {
  const results = [];
  const step = async (name, fn) => {
    await fn();
    results.push(name);
    console.log(`PASS: ${name}`);
  };

  try {
    await step('1. Earth 3-layer satellite textures, spherical math & hub data integrity', async () => {
      const textureFiles = [
        'src/assets/textures/earth-day.jpg',
        'src/assets/textures/earth-blue-marble.jpg',
        'src/assets/textures/earth-topology.png',
        'src/assets/textures/earth-water.png',
        'src/assets/textures/clouds.png',
      ];
      for (const relTex of textureFiles) {
        const fullTex = path.join(ROOT, relTex);
        assert.ok(fs.existsSync(fullTex), `Missing Earth satellite texture: ${relTex}`);
        assert.ok(fs.statSync(fullTex).size > 50_000, `Satellite texture too small: ${relTex}`);
      }

      const earthMod = await bundleTsModule('src/lib/earthTextures.ts', 'earthTextures');
      const hubsMod = await bundleTsModule('src/data/globeHubs.ts', 'globeHubs');
      const seedMod = await bundleTsModule('src/data/seedData.ts', 'seedData');

      const { GLOBE_RADIUS, latLonToVec3 } = earthMod;
      assert.equal(GLOBE_RADIUS, 100, 'GLOBE_RADIUS must align with three-globe unit sphere (100)');

      const northPole = latLonToVec3(90, 0, GLOBE_RADIUS);
      assert.ok(Math.abs(northPole.y - GLOBE_RADIUS) < 1e-6);
      assert.ok(Math.hypot(northPole.x, northPole.z) < 1e-6);

      const southPole = latLonToVec3(-90, 0, GLOBE_RADIUS);
      assert.ok(Math.abs(southPole.y + GLOBE_RADIUS) < 1e-6);

      const nhaTrang = latLonToVec3(12.2388, 109.1967, GLOBE_RADIUS);
      assert.ok(Math.abs(Math.hypot(nhaTrang.x, nhaTrang.y, nhaTrang.z) - GLOBE_RADIUS) < 1e-5);
      assert.ok(nhaTrang.y > 0, 'Nha Trang vector must be in Northern Hemisphere');

      const hcm = latLonToVec3(10.8231, 106.6297, GLOBE_RADIUS);
      assert.ok(Math.abs(Math.hypot(hcm.x, hcm.y, hcm.z) - GLOBE_RADIUS) < 1e-5);
      assert.ok(hcm.y > 0, 'TP.HCM vector must be in Northern Hemisphere');

      const projectIds = new Set(seedMod.SEED_PROJECTS.map((p) => p.id));
      const hubIds = hubsMod.GLOBE_HUBS.map((h) => h.id);
      assert.ok(hubIds.includes('nha-trang') && hubIds.includes('tp-hcm'), 'Nha Trang & TP.HCM hubs required');
      for (const hub of hubsMod.GLOBE_HUBS) {
        assert.ok(projectIds.has(hub.projectId), `Hub ${hub.id} references unknown project ${hub.projectId}`);
      }
      assert.ok(hubsMod.GLOBE_ARCS.length >= 4, 'At least 4 Vietnam origin geodesic arcs required');

      const earthSrc = readText('src/lib/earthTextures.ts');
      assert.ok(earthSrc.includes('#FFCD00') && earthSrc.includes('#DA251D'), 'Vietnam flag gold & red colors present');
    });

    await step('2. Seed projects, Figma comparisons & local asset files', async () => {
      const seedMod = await bundleTsModule('src/data/seedData.ts', 'seedData');
      const blueprint = readJson('firebase-blueprint.json');
      const slugPattern = new RegExp(blueprint.entities.Project.properties.slug.pattern);

      assert.ok(seedMod.SEED_PROJECTS.length >= 4, 'Must provide 4-6 showcase projects');
      for (const project of seedMod.SEED_PROJECTS) {
        assert.match(project.slug, slugPattern, `Invalid project slug: ${project.slug}`);
        assert.ok(project.titleVi.length >= 2 && project.titleEn.length >= 2);
        assert.ok(project.challengeVi.length >= 5 && project.processVi.length >= 5 && project.resultVi.length >= 5);
        assert.ok(project.techStack.length >= 1 && project.techStack.length <= 8);
        assert.ok(project.lighthouseScore >= 90 && project.lighthouseScore <= 100);

        const assetPath = path.join(ROOT, project.coverImage.replace(/^\//, ''));
        assert.ok(fs.existsSync(assetPath), `Missing cover image: ${project.coverImage}`);
        assert.ok(fs.statSync(assetPath).size > 1000, `Empty cover image: ${project.coverImage}`);
      }

      const ducEnglish = seedMod.SEED_PROJECTS.find((p) => p.id === 'duc-english');
      assert.ok(ducEnglish, 'SEED_PROJECTS must include duc-english');
      assert.equal(ducEnglish.liveUrl, 'https://ducenglish.vercel.app');
      assert.equal(ducEnglish.coverImage, '/src/assets/images/ducenglish_preview.jpg');

      const ducCmp = seedMod.SEED_COMPARISONS.find((c) => c.id === 'cmp-duc-english');
      assert.ok(ducCmp, 'SEED_COMPARISONS must include cmp-duc-english');
      assert.equal(ducCmp.liveUrl, 'https://ducenglish.vercel.app');
      assert.equal(ducCmp.desktopImage, '/src/assets/images/ducenglish_preview.jpg');

      assert.ok(seedMod.SEED_COMPARISONS.length >= 4, 'Must provide multiple Figma comparison pairs');
      for (const cmp of seedMod.SEED_COMPARISONS) {
        assert.match(cmp.slug, slugPattern, `Invalid comparison slug: ${cmp.slug}`);
        assert.ok(Array.isArray(cmp.pins) && cmp.pins.length > 0 && cmp.pins.length <= 10);
        const desktopPath = path.join(ROOT, cmp.desktopImage.replace(/^\//, ''));
        assert.ok(fs.existsSync(desktopPath), `Missing comparison desktop image: ${cmp.desktopImage}`);
      }
    });

    await step('3. Streamlined copy, removed Hero CTA clutter & VI/EN parity', async () => {
      const i18nMod = await bundleTsModule('src/data/i18n.ts', 'i18n');
      assertDeepKeyParity(i18nMod.COPY.vi, i18nMod.COPY.en);
      assert.equal(i18nMod.COPY.vi.hero.headline, 'Hiện thực hóa mọi ý tưởng của bạn');
      assert.equal(i18nMod.COPY.en.hero.role, 'Frontend UI-to-Code Specialist');
      assert.equal('primaryBtn' in i18nMod.COPY.vi.hero, false, 'Hero primary CTA button must be removed');
      assert.equal('secondaryBtn' in i18nMod.COPY.vi.hero, false, 'Hero secondary CTA button must be removed');
      assert.ok(i18nMod.COPY.vi.hero.subcopy.length <= 90, 'Hero subcopy must remain concise');
      assert.ok(i18nMod.COPY.en.hero.subcopy.length <= 90, 'English Hero subcopy must remain concise');

      const heroSrc = readText('src/components/sections/HeroSection.tsx');
      assert.ok(!heroSrc.includes('primaryBtn') && !heroSrc.includes('secondaryBtn'), 'HeroSection must render zero CTA buttons');
    });

    await step('4. Firebase rules, blueprint & branding metadata parity', async () => {
      const rules = readText('firestore.rules');
      const blueprint = readJson('firebase-blueprint.json');
      const meta = readJson('metadata.json');
      const html = readText('index.html');

      assert.ok(meta.name.includes('JackDEV'), 'metadata.json must carry JackDEV brand');
      assert.ok(html.includes('<title>JackDEV'), 'index.html title must match JackDEV brand');

      assert.ok(rules.includes('allow read, write: if false;'), 'Default deny rule required');
      assert.ok(rules.includes('jacktayden@gmail.com'), 'Admin email restriction required');
      assert.ok(rules.includes('match /test/connection'), 'Connection probe rule required');
      for (const collectionKey of Object.keys(blueprint.firestore)) {
        const colName = collectionKey.split('/')[1];
        assert.ok(rules.includes(`match /${colName}/`), `Missing Firestore rule for ${colName}`);
      }
    });

    await step('5. Bright Ocean-Blue theme, zero extra backdrops & enlarged typography checks', async () => {
      const css = readText('src/index.css').toLowerCase();
      const html = readText('index.html').toLowerCase();
      assert.ok(css.includes('--ocean-canvas: #ecf6fd'), 'Ocean canvas CSS token required');
      assert.ok(css.includes('--ocean-ink: #0a2540'), 'Ocean ink CSS token required');
      assert.ok(css.includes('--ocean-primary: #0284c7'), 'Ocean primary CSS token required');
      assert.ok(css.includes('font-size: 17px'), 'Enlarged readable 17px root font-size required');
      assert.ok(html.includes('#ecf6fd') && !html.includes('#07080c'), 'index.html must default to bright Ocean-Blue');

      const themedFiles = [
        'src/App.tsx',
        'src/components/layout/TopNav.tsx',
        'src/components/sections/HeroSection.tsx',
        'src/components/sections/ProjectsSection.tsx',
        'src/components/sections/ComparisonLab.tsx',
        'src/components/sections/TrustAndPackages.tsx',
        'src/components/sections/ConversionHub.tsx',
      ];
      for (const file of themedFiles) {
        const content = readText(file).toLowerCase();
        assert.ok(!content.includes('#050506'), `Dark obsidian regression found in ${file}`);
      }

      const heroSrc = readText('src/components/sections/HeroSection.tsx');
      const kineticSrc = readText('src/components/motion/KineticHeading.tsx');
      const projectsSrc = readText('src/components/sections/ProjectsSection.tsx');
      const trustSrc = readText('src/components/sections/TrustAndPackages.tsx');
      const appSrc = readText('src/App.tsx');
      const globeScene = readText('src/components/webgl/VietnamGlobeScene.tsx');
      const heroCanvas = readText('src/components/webgl/HeroWebGLCanvas.tsx');

      assert.ok(
        heroSrc.includes('KineticHeading') && heroSrc.includes('xl:text-[104px]'),
        'Hero headline must use oversized KineticHeading scale (up to 104px)'
      );
      assert.ok(
        kineticSrc.includes('SplitType') && kineticSrc.includes('ScrollTrigger'),
        'KineticHeading must drive line/char reveals with SplitType + GSAP ScrollTrigger'
      );
      assert.ok(
        !projectsSrc.includes('bg-white/75') &&
          !projectsSrc.includes('rounded-2xl border border-[#0A2540]/12 bg-white') &&
          !trustSrc.includes('bg-white/75') &&
          !appSrc.includes('bg-white/85'),
        'Extra white/grey section & card backdrops must be removed for seamless ocean shader canvas flow'
      );
      assert.ok(
        !globeScene.includes('EffectComposer') &&
          globeScene.includes('setClearColor(0x000000, 0)') &&
          heroCanvas.includes('premultipliedAlpha: false') &&
          heroCanvas.includes("background: 'transparent'"),
        'Earth canvas must remain alpha-pure without opaque EffectComposer grey backdrop'
      );
    });

    await step('6. Visible OGL Previews, Hidden Bottom Dock, TopNav VI/EN & Vivid Ocean World', async () => {
      const backdropSrc = readText('src/components/webgl/UnseenOceanBackdrop.tsx');
      const globeScene = readText('src/components/webgl/VietnamGlobeScene.tsx');
      const reactGlobe = readText('src/components/webgl/ReactGlobeOverlay.tsx');
      const heroCanvas = readText('src/components/webgl/HeroWebGLCanvas.tsx');
      const vietnamModal = readText('src/components/webgl/VietnamDestination3DModal.tsx');
      const marqueeSrc = readText('src/components/motion/UnseenVelocityMarquee.tsx');
      const studioCursor = readText('src/components/webgl/StudioCursor.tsx');
      const liquidShader = readText('src/components/webgl/LiquidShaderImage.tsx');
      const projectsSrc = readText('src/components/sections/ProjectsSection.tsx');
      const trustSrc = readText('src/components/sections/TrustAndPackages.tsx');
      const topNavSrc = readText('src/components/layout/TopNav.tsx');
      const appSrc = readText('src/App.tsx');

      // High-contrast full-viewport synchronized GLSL ocean wave + tsparticles backdrop
      assert.ok(
        backdropSrc.includes('simplexNoise3d') &&
          backdropSrc.includes('uScroll') &&
          backdropSrc.includes('uVelocity') &&
          backdropSrc.includes('uMouse') &&
          backdropSrc.includes('swell') &&
          backdropSrc.includes('caustic * (0.42'),
        'UnseenOceanBackdrop must render vivid scroll-reactive ocean wave bands & caustics'
      );
      assert.ok(
        backdropSrc.includes('ParticlesProvider') &&
          backdropSrc.includes('loadSlim') &&
          backdropSrc.includes('number: { value: 52'),
        'UnseenOceanBackdrop must mount bright high-visibility @tsparticles motes'
      );
      assert.ok(
        appSrc.includes('UnseenOceanBackdrop'),
        'App must render UnseenOceanBackdrop persistently across the page'
      );

      // Hidden bottom floating white bars & compact VI/EN inside TopNav
      assert.ok(
        !appSrc.includes('StudioDock'),
        'Bottom floating white StudioDock bars must be completely removed from App.tsx'
      );
      assert.ok(
        topNavSrc.includes('toggleLocale') &&
          topNavSrc.includes('VI / EN') &&
          topNavSrc.includes('EN / VI'),
        'TopNav must provide compact VI / EN language switching'
      );

      // Project previews always visible (no CurtainsJS opacity-0 blanking) + alpha-pure OGL wave overlay
      assert.ok(
        !projectsSrc.includes('CurtainsWaveImage') &&
          projectsSrc.includes('LiquidShaderImage') &&
          projectsSrc.includes('react-parallax-tilt') &&
          projectsSrc.includes('KineticHeading') &&
          projectsSrc.includes('ScrollTrigger.create') &&
          projectsSrc.includes('highlightedProjectId'),
        'ProjectsSection must use permanently visible LiquidShaderImage previews with Tilt & ScrollTrigger'
      );
      assert.ok(
        liquidShader.includes('opacity-100') &&
          !liquidShader.includes('pointer-events-none opacity-0 absolute inset-0') &&
          liquidShader.includes('alpha: true') &&
          liquidShader.includes('textureUploaded = true') &&
          liquidShader.includes('scrollBridge.velocity'),
        'LiquidShaderImage must keep semantic preview img opacity-100 and fade OGL wave canvas only after GPU upload'
      );

      const comparisonLabSrc = readText('src/components/sections/ComparisonLab.tsx');
      const drawerSrc = readText('src/components/modals/ProjectCaseStudyDrawer.tsx');

      // Quick jump action: ProjectsSection & Drawer -> ComparisonLab
      assert.ok(
        projectsSrc.includes('handleJumpToComparison') &&
          projectsSrc.includes('copy.compareFigmaBtn') &&
          drawerSrc.includes('copy.compareFigmaBtn') &&
          drawerSrc.includes('setSelectedComparisonId'),
        'ProjectsSection and ProjectCaseStudyDrawer must render Figma ↔ Web quick jump buttons'
      );

      // ComparisonLab: drag shield, scrollable Figma mockup & view ratio presets
      assert.ok(
        comparisonLabSrc.includes('isDraggingSlider') &&
          comparisonLabSrc.includes('studio-scroll h-full w-full overflow-y-auto') &&
          comparisonLabSrc.includes('100% Web thật'),
        'ComparisonLab must feature drag-shield, scrollable Figma mockup, and ratio presets'
      );

      // Borderless 3-layer Earth + GSAP dive + 3D Vietnam World Modal
      assert.ok(
        !heroCanvas.includes('rounded-2xl border'),
        'HeroWebGLCanvas Earth stage should float borderlessly over the ocean shader backdrop'
      );
      assert.ok(globeScene.includes("from 'three-globe'"), 'VietnamGlobeScene must use three-globe');
      assert.ok(globeScene.includes('GLOBE_RADIUS * 1.008'), 'Layer 2 drifting clouds shell (1.008x) required');
      assert.ok(globeScene.includes('GLOBE_RADIUS * 1.03'), 'Layer 3 Fresnel atmosphere shell (1.03x) required');
      assert.ok(
        globeScene.includes('specularMap') && globeScene.includes('bumpScale'),
        'Water specularMap and topology bumpScale required'
      );
      assert.ok(
        globeScene.includes('flagMaterial') &&
          globeScene.includes('atmosphereMaterial') &&
          globeScene.includes('<Text') &&
          globeScene.includes('gsap.to(camera.position'),
        'GLSL Vietnam Flag, cyan Fresnel shader, Troika 3D labels, and GSAP dive transition required'
      );
      assert.ok(reactGlobe.includes("from 'react-globe.gl'"), 'ReactGlobeOverlay must wrap react-globe.gl');

      assert.ok(
        appSrc.includes('VietnamDestination3DModal') &&
          vietnamModal.includes('CameraControls') &&
          vietnamModal.includes('<Sky') &&
          vietnamModal.includes('<Text') &&
          vietnamModal.includes('oceanMaterial'),
        'Interactive 3D Vietnam destination modal with CameraControls, Sky, Ocean GLSL & Troika Text required'
      );

      // Unseen.co Scroll Choreography: Lenis, Observer marquee & Rellax
      assert.ok(
        appSrc.includes('Lenis') &&
          appSrc.includes('scrollBridge.progress') &&
          appSrc.includes('Rellax') &&
          appSrc.includes('UnseenVelocityMarquee'),
        'App must integrate Lenis, Rellax parallax, and UnseenVelocityMarquee'
      );
      assert.ok(
        marqueeSrc.includes('Observer') && marqueeSrc.includes('ScrollTrigger'),
        'UnseenVelocityMarquee must respond to scroll velocity with GSAP Observer + ScrollTrigger'
      );
      assert.ok(studioCursor.includes('data-cursor'), 'StudioCursor must read data-cursor labels');
      assert.ok(
        trustSrc.includes('KineticHeading') &&
          trustSrc.includes('highlightedTestimonialIndex') &&
          trustSrc.includes('rellax-layer'),
        'TrustAndPackages must use KineticHeading, Rellax depth, and highlight Earth endorsements'
      );
    });

    await step('7. Live Vite HTTP smoke check & production dist verification', async () => {
      const distHtmlPath = path.join(ROOT, 'dist', 'index.html');
      if (fs.existsSync(distHtmlPath)) {
        const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
        assert.ok(distHtml.includes('<title>JackDEV'), 'Built dist/index.html missing JackDEV title');
      }

      const { createServer } = await import('vite');
      const server = await createServer({
        root: ROOT,
        logLevel: 'silent',
        server: { port: 0, host: '127.0.0.1' },
      });
      await server.listen();
      try {
        const addr = server.httpServer?.address();
        const port = typeof addr === 'object' && addr ? addr.port : 3099;
        const body = await waitForHttpOk(`http://127.0.0.1:${port}/`, 10000);
        assert.ok(body.includes('<title>JackDEV'), 'Served HTML missing JackDEV title');
        assert.ok(body.includes('<div id="root"></div>'), 'Served HTML missing React root container');
      } finally {
        await server.close();
      }
    });

    console.log(`\nAll ${results.length} automated verification checks passed.`);
  } finally {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('\nTEST FAILURE:', err);
  process.exit(1);
});
