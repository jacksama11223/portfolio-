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

    await step('2. Real live websites only (Hậu Tận Thế & Duc English), comparisons & local assets', async () => {
      const seedMod = await bundleTsModule('src/data/seedData.ts', 'seedData');
      const sandboxesSrc = readText('src/components/sandboxes/LiveProjectSandboxes.tsx');
      const blueprint = readJson('firebase-blueprint.json');
      const slugPattern = new RegExp(blueprint.entities.Project.properties.slug.pattern);

      assert.ok(seedMod.SEED_PROJECTS.length >= 2, 'Must provide real showcase projects');
      for (const project of seedMod.SEED_PROJECTS) {
        assert.match(project.slug, slugPattern, `Invalid project slug: ${project.slug}`);
        assert.ok(project.titleVi.length >= 2 && project.titleEn.length >= 2);
        assert.ok(project.liveUrl && project.liveUrl.startsWith('https://'), `Every showcase project must have a real https:// liveUrl: ${project.id}`);
        assert.ok(project.challengeVi.length >= 5 && project.processVi.length >= 5 && project.resultVi.length >= 5);
        assert.ok(project.techStack.length >= 1 && project.techStack.length <= 8);
        assert.ok(project.lighthouseScore >= 90 && project.lighthouseScore <= 100);

        const assetPath = path.join(ROOT, project.coverImage.replace(/^\//, ''));
        assert.ok(fs.existsSync(assetPath), `Missing cover image: ${project.coverImage}`);
        assert.ok(fs.statSync(assetPath).size > 1000, `Empty cover image: ${project.coverImage}`);
      }

      assert.ok(
        !sandboxesSrc.includes('FintechSandbox') &&
          !sandboxesSrc.includes('LuxuryCommerceSandbox') &&
          !sandboxesSrc.includes('MorphicAgencySandbox'),
        'Simulated mock web sandboxes must be completely removed'
      );

      const hauTanThe = seedMod.SEED_PROJECTS.find((p) => p.id === 'hau-tan-the');
      assert.ok(hauTanThe, 'SEED_PROJECTS must include hau-tan-the');
      assert.equal(hauTanThe.liveUrl, 'https://hautanthe.vercel.app/');
      assert.equal(hauTanThe.coverImage, '/src/assets/images/hau_tan_the_preview_1796510376820.jpg');

      const ducEnglish = seedMod.SEED_PROJECTS.find((p) => p.id === 'duc-english');
      assert.ok(ducEnglish, 'SEED_PROJECTS must include duc-english');
      assert.equal(ducEnglish.liveUrl, 'https://ducenglish.vercel.app');
      assert.equal(ducEnglish.coverImage, '/src/assets/images/ducenglish_preview.jpg');

      const hauCmp = seedMod.SEED_COMPARISONS.find((c) => c.id === 'cmp-hau-tan-the');
      assert.ok(hauCmp, 'SEED_COMPARISONS must include cmp-hau-tan-the');
      assert.equal(hauCmp.liveUrl, 'https://hautanthe.vercel.app/');

      const ducCmp = seedMod.SEED_COMPARISONS.find((c) => c.id === 'cmp-duc-english');
      assert.ok(ducCmp, 'SEED_COMPARISONS must include cmp-duc-english');
      assert.equal(ducCmp.liveUrl, 'https://ducenglish.vercel.app');
      assert.equal(ducCmp.desktopImage, '/src/assets/images/ducenglish_preview.jpg');

      assert.ok(seedMod.SEED_COMPARISONS.length >= 2, 'Must provide real Figma comparison pairs');
      for (const cmp of seedMod.SEED_COMPARISONS) {
        assert.match(cmp.slug, slugPattern, `Invalid comparison slug: ${cmp.slug}`);
        assert.ok(cmp.liveUrl && cmp.liveUrl.startsWith('https://'), `Comparison must point to real liveUrl: ${cmp.id}`);
        assert.ok(Array.isArray(cmp.pins) && cmp.pins.length > 0 && cmp.pins.length <= 10);
        const desktopPath = path.join(ROOT, cmp.desktopImage.replace(/^\//, ''));
        assert.ok(fs.existsSync(desktopPath), `Missing comparison desktop image: ${cmp.desktopImage}`);
      }
    });

    await step('3. Streamlined copy, HR workspace triggers & VI/EN parity', async () => {
      const i18nMod = await bundleTsModule('src/data/i18n.ts', 'i18n');
      assertDeepKeyParity(i18nMod.COPY.vi, i18nMod.COPY.en);
      assert.equal(i18nMod.COPY.vi.hero.headline, 'Hiện thực hóa mọi ý tưởng của bạn');
      assert.equal(i18nMod.COPY.en.hero.role, 'Frontend UI-to-Code Specialist');
      assert.equal('primaryBtn' in i18nMod.COPY.vi.hero, false, 'Old Hero primary CTA clutter must stay removed');
      assert.equal('secondaryBtn' in i18nMod.COPY.vi.hero, false, 'Old Hero secondary CTA clutter must stay removed');
      assert.ok(i18nMod.COPY.vi.hero.recruiterBtn.length > 5, 'Recruiter Fast-Track CTA copy required');
      assert.ok(i18nMod.COPY.vi.recruiter.title.length > 5, 'Recruiter dossier translations required');
      assert.ok(i18nMod.COPY.vi.admin.backToPortfolio.length > 3, 'Dedicated admin workspace back button copy required');
      assert.equal('enterpriseLab' in i18nMod.COPY.vi, false, 'Enterprise Lab copy must stay removed');
      assert.equal('admin' in i18nMod.COPY.vi.nav, false, 'Visible Admin nav button copy must stay removed');
      assert.ok(i18nMod.COPY.vi.hero.subcopy.length <= 90, 'Hero subcopy must remain concise');
      assert.ok(i18nMod.COPY.en.hero.subcopy.length <= 90, 'English Hero subcopy must remain concise');

      const heroSrc = readText('src/components/sections/HeroSection.tsx');
      assert.ok(!heroSrc.includes('primaryBtn') && !heroSrc.includes('secondaryBtn'), 'HeroSection must keep clean non-cluttered workspace triggers');
      assert.ok(!heroSrc.includes('enterprise-lab') && !heroSrc.includes('labBtn'), 'HeroSection must not reference Enterprise Lab');
      assert.ok(heroSrc.includes('open-recruiter-modal-btn') && heroSrc.includes('open-command-palette-btn'), 'HeroSection must expose Recruiter & Command-K triggers');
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

    await step('5. WCAG AAA Ocean Editorial theme, Pruned Stack, Film Grain & Variable Typography', async () => {
      const pkg = readJson('package.json');
      const deps = pkg.dependencies || {};
      const pruned = [
        '@barba/core',
        '@theatre/core',
        '@theatre/studio',
        '@types/aos',
        '@types/parallax-js',
        '@types/splitting',
        'animate.css',
        'aos',
        'curtainsjs',
        'koota',
        'parallax-js',
        'regl',
        'rellax',
        'split-type',
        'splitting',
        'swup',
        'vanilla-tilt',
      ];
      for (const name of pruned) {
        assert.equal(name in deps, false, `Legacy package must be pruned: ${name}`);
      }
      assert.ok('@gsap/react' in deps, '@gsap/react must be installed');
      assert.ok('three-custom-shader-material' in deps, 'three-custom-shader-material must be installed');

      const srgbToLin = (c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const luminance = (hex) => {
        const clean = hex.replace('#', '');
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
      };
      const contrastRatio = (a, b) => {
        const l1 = luminance(a);
        const l2 = luminance(b);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };

      assert.ok(contrastRatio('#061a2e', '#e8f3fc') >= 12, 'WCAG AAA headline contrast >= 12:1 required');
      assert.ok(contrastRatio('#183d5d', '#e8f3fc') >= 7, 'WCAG AAA muted body contrast >= 7:1 required');
      assert.ok(contrastRatio('#ffffff', '#025891') >= 7, 'WCAG AAA primary button contrast >= 7:1 required');
      assert.ok(contrastRatio('#991e0d', '#e8f3fc') >= 7, 'WCAG AAA editorial accent contrast >= 7:1 required');

      const css = readText('src/index.css').toLowerCase();
      const html = readText('index.html').toLowerCase();
      assert.ok(css.includes('--ocean-canvas: #e8f3fc'), 'WCAG AAA ocean canvas CSS token required');
      assert.ok(css.includes('--ocean-ink: #061a2e'), 'WCAG AAA ocean ink CSS token required');
      assert.ok(css.includes('--ocean-primary: #025891'), 'WCAG AAA primary cobalt CSS token required');
      assert.ok(css.includes('--studio-accent: #991e0d'), 'WCAG AAA editorial accent CSS token required');
      assert.ok(css.includes('.studio-film-grain'), 'Film grain CSS class required');
      assert.ok(css.includes('font-variation-settings'), 'Variable font scroll interpolation required');
      assert.ok(css.includes('font-size: 17px'), 'Enlarged readable 17px root font-size required');
      assert.ok(html.includes('#e8f3fc') && !html.includes('#07080c'), 'index.html must default to WCAG AAA Ocean-Blue');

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
      const splittingSrc = readText('src/components/motion/SplittingText.tsx');
      const projectsSrc = readText('src/components/sections/ProjectsSection.tsx');
      const trustSrc = readText('src/components/sections/TrustAndPackages.tsx');
      const appSrc = readText('src/App.tsx');
      const globeScene = readText('src/components/webgl/VietnamGlobeScene.tsx');
      const heroCanvas = readText('src/components/webgl/HeroWebGLCanvas.tsx');

      assert.ok(
        heroSrc.includes('CursorReactiveType') &&
          heroSrc.includes('KineticHeading') &&
          heroSrc.includes('xl:text-[100px]'),
        'Hero must pair CursorReactiveType FBO canvas with KineticHeading HTML fallback'
      );
      assert.ok(
        kineticSrc.includes('SplitText') &&
          kineticSrc.includes('useGSAP') &&
          kineticSrc.includes('document.fonts.ready') &&
          kineticSrc.includes('gsap.matchMedia()'),
        'KineticHeading must drive line-masked reveals with GSAP SplitText + useGSAP + fonts.ready + matchMedia'
      );
      assert.ok(
        splittingSrc.includes('SplitText') &&
          splittingSrc.includes('useGSAP') &&
          splittingSrc.includes('document.fonts.ready'),
        'SplittingText must drive line-masked reveals with GSAP SplitText + useGSAP'
      );
      assert.ok(
        !projectsSrc.includes('bg-white/75') &&
          !trustSrc.includes('bg-white/75') &&
          !appSrc.includes('bg-white/85'),
        'Extra white/grey section backdrops must stay removed for seamless ocean shader canvas flow'
      );
      assert.ok(
        !globeScene.includes('EffectComposer') &&
          globeScene.includes('setClearColor(0x000000, 0)') &&
          heroCanvas.includes('premultipliedAlpha: false') &&
          heroCanvas.includes("background: 'transparent'"),
        'Earth canvas must remain alpha-pure without opaque EffectComposer grey backdrop'
      );
    });

    await step('6. FBO Type, Wave/ASCII Shaders, CustomShaderMaterial, Unified Lenis Ticker & Preloader/Sound/Leva', async () => {
      const backdropSrc = readText('src/components/webgl/UnseenOceanBackdrop.tsx');
      const fboTypeSrc = readText('src/components/webgl/CursorReactiveType.tsx');
      const domSyncSrc = readText('src/components/webgl/DomWebGLSync.tsx');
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
      const preloaderSrc = readText('src/components/motion/StudioPreloader.tsx');
      const levaSrc = readText('src/components/webgl/ShaderDebugLeva.tsx');
      const appSrc = readText('src/App.tsx');

      assert.ok(
        fboTypeSrc.includes('useFBO') &&
          fboTypeSrc.includes('createPortal') &&
          fboTypeSrc.includes('uVelocity') &&
          fboTypeSrc.includes('uRgbShift'),
        'CursorReactiveType must use R3F useFBO + createPortal + RGB shift + scroll velocity slant'
      );
      assert.ok(
        domSyncSrc.includes('ResizeObserver') &&
          domSyncSrc.includes('IntersectionObserver') &&
          domSyncSrc.includes('document.fonts'),
        'DomWebGLSync must handle self-owned DOM-to-WebGL measurement cleanly'
      );
      assert.ok(
        backdropSrc.includes('simplexNoise3d') &&
          backdropSrc.includes('studio-film-grain') &&
          backdropSrc.includes('uScroll') &&
          backdropSrc.includes('uVelocity') &&
          backdropSrc.includes('uMouse') &&
          backdropSrc.includes('swell'),
        'UnseenOceanBackdrop must render vivid scroll-reactive ocean wave bands, caustics & film grain'
      );
      assert.ok(
        backdropSrc.includes('ParticlesProvider') &&
          backdropSrc.includes('loadSlim') &&
          backdropSrc.includes('mobileViewport ? 10 : 20') &&
          backdropSrc.includes('modalPaused') &&
          fboTypeSrc.includes('data-fbo-active') &&
          fboTypeSrc.includes('needsMoreFrames'),
        'UnseenOceanBackdrop & CursorReactiveType must keep full effects with smart GPU idle/modal-pause scheduling'
      );
      assert.ok(appSrc.includes('UnseenOceanBackdrop'), 'App must render UnseenOceanBackdrop persistently');
      assert.ok(!appSrc.includes('StudioDock'), 'Bottom floating StudioDock must remain removed');
      assert.ok(
        topNavSrc.includes('DualWaveLink') &&
          topNavSrc.includes('toggleLocale') &&
          topNavSrc.includes('VI / EN') &&
          topNavSrc.includes('EN / VI'),
        'TopNav must render DualWaveLink hover links and compact VI/EN language switching'
      );

      assert.ok(
        projectsSrc.includes('LiquidShaderImage') &&
          projectsSrc.includes('shader-mode-wave') &&
          projectsSrc.includes('shader-mode-ascii') &&
          projectsSrc.includes('useGSAP') &&
          projectsSrc.includes('ScrollTrigger.create'),
        'ProjectsSection must provide Wave | ASCII Liquid toggle with ScrollTrigger scrub'
      );
      assert.ok(
        liquidShader.includes('uAsciiMix') &&
          liquidShader.includes('glyphPattern') &&
          liquidShader.includes('opacity-100') &&
          liquidShader.includes('textureUploaded = true'),
        'LiquidShaderImage must support GPU Wave & ASCII Liquid modes while keeping preview visible'
      );

      const comparisonLabSrc = readText('src/components/sections/ComparisonLab.tsx');
      const drawerSrc = readText('src/components/modals/ProjectCaseStudyDrawer.tsx');
      assert.ok(
        projectsSrc.includes('handleJumpToComparison') &&
          drawerSrc.includes('setSelectedComparisonId'),
        'ProjectsSection and Drawer must render Figma ↔ Web quick jump buttons'
      );
      assert.ok(
        comparisonLabSrc.includes('isDraggingSlider') &&
          comparisonLabSrc.includes('studio-scroll h-full w-full overflow-y-auto') &&
          comparisonLabSrc.includes('100% Web thật'),
        'ComparisonLab must feature drag-shield, scrollable Figma mockup, and ratio presets'
      );

      assert.ok(
        globeScene.includes("from 'three-custom-shader-material/vanilla'") &&
          globeScene.includes("from 'three-globe'") &&
          globeScene.includes('GLOBE_RADIUS * 1.008') &&
          globeScene.includes('GLOBE_RADIUS * 1.03'),
        'VietnamGlobeScene must use three-custom-shader-material + 3-layer ThreeGlobe Earth'
      );
      assert.ok(reactGlobe.includes("from 'react-globe.gl'"), 'ReactGlobeOverlay must wrap react-globe.gl');
      assert.ok(
        appSrc.includes('VietnamDestination3DModal') &&
          vietnamModal.includes('CameraControls') &&
          vietnamModal.includes('<Sky') &&
          vietnamModal.includes('<Text') &&
          vietnamModal.includes('oceanMaterial'),
        'Interactive 3D Vietnam destination modal required'
      );

      assert.ok(
        appSrc.includes('ReactLenis') &&
          appSrc.includes('autoRaf: false') &&
          appSrc.includes('MotionConfig') &&
          appSrc.includes('footer-sound-toggle') &&
          appSrc.includes('StudioPreloader') &&
          appSrc.includes('ShaderDebugLeva'),
        'App must unify ReactLenis on gsap.ticker, MotionConfig, Preloader, Footer Sound Toggle, and lazy Leva debug'
      );
      assert.ok(
        marqueeSrc.includes('Observer') && marqueeSrc.includes('ScrollTrigger'),
        'UnseenVelocityMarquee must respond to scroll velocity with GSAP Observer + ScrollTrigger'
      );
      assert.ok(studioCursor.includes('trailRef') && studioCursor.includes('data-cursor'), 'Fluid StudioCursor required');
      const foliageSrc = readText('src/components/motion/LushFoliageOverlay.tsx');
      const flag3dSrc = readText('src/components/motion/WavingFlag3DStage.tsx');
      assert.ok(
        preloaderSrc.includes('gsap.timeline') &&
          preloaderSrc.includes('#7F9D79') &&
          preloaderSrc.includes('JACK') &&
          preloaderSrc.includes('DEV') &&
          preloaderSrc.includes('preloader-vn-flag') &&
          preloaderSrc.includes('preloader-pencil') &&
          preloaderSrc.includes('preloader-vines') &&
          preloaderSrc.includes('LushFoliageOverlay') &&
          preloaderSrc.includes('WavingFlag3DStage') &&
          !preloaderSrc.includes('preloader-flag-cartoon-hero') &&
          preloaderSrc.includes('zoom-flag') &&
          preloaderSrc.includes('spin-straight') &&
          preloaderSrc.includes('rotationY: 360') &&
          preloaderSrc.includes('duration: 1.6') &&
          preloaderSrc.includes('skewX: -14') &&
          preloaderSrc.includes('morph-3d') &&
          preloaderSrc.includes('flutter-burst') &&
          preloaderSrc.includes('data-burst-count') &&
          preloaderSrc.includes('data-spin-duration="1.6"') &&
          preloaderSrc.includes('FLAG_CORNER_RADIUS_RATIO') &&
          preloaderSrc.includes('dissolve') &&
          preloaderSrc.includes('perspective') &&
          preloaderSrc.includes('#024B7D') &&
          preloaderSrc.includes('#061A2E') &&
          preloaderSrc.includes('preloader-star-portal-ring') &&
          preloaderSrc.includes('triggerHeroEarthReveal') &&
          preloaderSrc.includes('radial-gradient(circle at 50% 50%') &&
          preloaderSrc.includes('Made by Hoang Dang Quang') &&
          preloaderSrc.includes('07/10/2004') &&
          preloaderSrc.includes('#C93326') &&
          preloaderSrc.includes('#F2C94C') &&
          preloaderSrc.includes('prefers-reduced-motion') &&
          foliageSrc.includes('data-foliage-leaf') &&
          foliageSrc.includes('data-foliage-stem') &&
          foliageSrc.includes('data-foliage-depth') &&
          flag3dSrc.includes('createVietnamFlagTexture') &&
          flag3dSrc.includes('createSketchFlagTexture') &&
          flag3dSrc.includes('traceRoundedRectPath') &&
          flag3dSrc.includes('sdRoundedBox') &&
          flag3dSrc.includes('uCornerRadius') &&
          flag3dSrc.includes('uFlutter') &&
          flag3dSrc.includes('THREE.ShaderMaterial') &&
          flag3dSrc.includes('uMorph') &&
          flag3dSrc.includes('uDissolve') &&
          !flag3dSrc.includes('handoffTiltY') &&
          flag3dSrc.includes('renderer.dispose') &&
          levaSrc.includes('useControls'),
        'Preloader (~7.95s 10% rounded corners -> sparse 4-corner foliage -> calm 1.6s 360° spin-straight -> dual-texture 3D morph -> flutter-burst gold/blue particles -> ocean navy -> soft dissolve) & Leva debug modules required'
      );
      assert.ok(
        trustSrc.includes('KineticHeading') &&
          trustSrc.includes('highlightedTestimonialIndex') &&
          !trustSrc.includes('rellax-layer'),
        'TrustAndPackages must use KineticHeading without legacy Rellax'
      );
    });

    await step('7. Express & Vercel API, Apps Script validation, .gitignore & live Vite smoke check', async () => {
      const serverMod = await bundleTsModule('server.ts', 'server');
      const mailerMod = await bundleTsModule('src/server/inquiryMailer.ts', 'inquiryMailer');
      const adminAuthMod = await bundleTsModule('src/server/adminAuth.ts', 'adminAuth');
      const vercelHealthMod = await bundleTsModule('api/health.ts', 'vercelHealth');
      const vercelNotifyMod = await bundleTsModule('api/inquiries/notify.ts', 'vercelNotify');
      const vercelAdminAuthMod = await bundleTsModule('api/admin/auth.ts', 'vercelAdminAuth');

      // Validate SSRF allowlist on APPS_SCRIPT_WEBHOOK_URL
      const prevHookUrl = process.env.APPS_SCRIPT_WEBHOOK_URL;
      try {
        process.env.APPS_SCRIPT_WEBHOOK_URL = 'https://evil.com/macros/s/fake/exec';
        assert.equal(mailerMod.getValidatedAppsScriptUrl(), null, 'Untrusted Apps Script host must be rejected');

        process.env.APPS_SCRIPT_WEBHOOK_URL = 'http://script.google.com/macros/s/fake/exec';
        assert.equal(mailerMod.getValidatedAppsScriptUrl(), null, 'Non-HTTPS Apps Script URL must be rejected');

        process.env.APPS_SCRIPT_WEBHOOK_URL = 'https://script.google.com/macros/s/abc123/exec';
        assert.equal(
          mailerMod.getValidatedAppsScriptUrl(),
          'https://script.google.com/macros/s/abc123/exec',
          'Official Google Apps Script HTTPS URL must be accepted'
        );
      } finally {
        if (prevHookUrl === undefined) {
          delete process.env.APPS_SCRIPT_WEBHOOK_URL;
        } else {
          process.env.APPS_SCRIPT_WEBHOOK_URL = prevHookUrl;
        }
      }

      // Ensure accidental non-email INQUIRY_NOTIFY_EMAIL (e.g., swapped App Password) never leaks via targetEmail
      const prevNotifyEmail = process.env.INQUIRY_NOTIFY_EMAIL;
      try {
        process.env.INQUIRY_NOTIFY_EMAIL = 'abcd efgh ijkl mnop';
        assert.equal(mailerMod.isNotifyEmailValid(), false, 'Non-email INQUIRY_NOTIFY_EMAIL must flag notifyEmailValid=false');
        assert.equal(
          mailerMod.getNotifyRecipient(),
          'jacktayden@gmail.com',
          'Invalid INQUIRY_NOTIFY_EMAIL must never be returned as targetEmail'
        );
      } finally {
        if (prevNotifyEmail === undefined) {
          delete process.env.INQUIRY_NOTIFY_EMAIL;
        } else {
          process.env.INQUIRY_NOTIFY_EMAIL = prevNotifyEmail;
        }
      }

      const apiApp = serverMod.createApiApp();
      const apiServer = await new Promise((resolve) => {
        const srv = apiApp.listen(0, '127.0.0.1', () => resolve(srv));
      });
      const prevAdminUser = process.env.ADMIN_USERNAME;
      const prevAdminPass = process.env.ADMIN_PASSWORD;
      try {
        const apiAddr = apiServer.address();
        const apiPort = typeof apiAddr === 'object' && apiAddr ? apiAddr.port : 3199;
        const apiBase = `http://127.0.0.1:${apiPort}`;

        const healthRes = await fetch(`${apiBase}/api/health`);
        assert.equal(healthRes.status, 200);
        const healthData = await healthRes.json();
        assert.equal(healthData.ok, true);
        assert.equal(healthData.platform, 'express');
        assert.ok(['apps_script', 'smtp', 'none'].includes(healthData.activeChannel));
        assert.equal(typeof healthData.appsScriptConfigured, 'boolean');
        assert.equal(healthData.targetEmail, 'jacktayden@gmail.com');

        // Verify /api/admin/auth Express routes (env mode + wrong password + valid token + setup flow)
        process.env.ADMIN_USERNAME = 'sample_admin';
        process.env.ADMIN_PASSWORD = 'sample_secret_password';

        const authStatusEnv = await fetch(`${apiBase}/api/admin/auth`);
        assert.equal(authStatusEnv.status, 200);
        const authStatusEnvJson = await authStatusEnv.json();
        assert.equal(authStatusEnvJson.mode, 'env');
        assert.equal(authStatusEnvJson.needsSetup, false);
        assert.equal(authStatusEnvJson.authenticated, false);

        const wrongLoginRes = await fetch(`${apiBase}/api/admin/auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', username: 'sample_admin', password: 'wrong' }),
        });
        assert.equal(wrongLoginRes.status, 401, 'Invalid admin password must return HTTP 401');

        const okLoginRes = await fetch(`${apiBase}/api/admin/auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'login',
            username: 'sample_admin',
            password: 'sample_secret_password',
          }),
        });
        assert.equal(okLoginRes.status, 200);
        const okLoginJson = await okLoginRes.json();
        assert.equal(okLoginJson.authenticated, true);
        assert.ok(typeof okLoginJson.token === 'string' && okLoginJson.token.includes('.'));

        const verifiedRes = await fetch(`${apiBase}/api/admin/auth`, {
          headers: { Authorization: `Bearer ${okLoginJson.token}` },
        });
        const verifiedJson = await verifiedRes.json();
        assert.equal(verifiedJson.authenticated, true);
        assert.equal(verifiedJson.username, 'sample_admin');

        // Also test first-run scrypt claim flow when env vars are omitted
        delete process.env.ADMIN_USERNAME;
        delete process.env.ADMIN_PASSWORD;
        adminAuthMod.resetClaimedAdminForTestOnly();

        const setupRequiredRes = await fetch(`${apiBase}/api/admin/auth`);
        const setupRequiredJson = await setupRequiredRes.json();
        assert.equal(setupRequiredJson.needsSetup, true);

        const unconfiguredLoginRes = await fetch(`${apiBase}/api/admin/auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', username: 'claimuser', password: 'claimpass' }),
        });
        assert.equal(unconfiguredLoginRes.status, 409);

        const setupRes = await fetch(`${apiBase}/api/admin/auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'setup', username: 'claimuser', password: 'claimpass' }),
        });
        assert.equal(setupRes.status, 200);
        const setupJson = await setupRes.json();
        assert.equal(setupJson.mode, 'claimed');
        assert.equal(setupJson.authenticated, true);

        const badRes = await fetch(`${apiBase}/api/inquiries/notify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientName: 'A', contactChannel: 'zalo', contactValue: '', notes: '' }),
        });
        assert.equal(badRes.status, 400, 'Invalid inquiry payload must return HTTP 400');

        const xssUrlRes = await fetch(`${apiBase}/api/inquiries/notify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientName: 'Tester',
            contactChannel: 'email',
            contactValue: 'test@example.com',
            referenceUrl: 'javascript:alert(1)',
            notes: 'Testing unsafe scheme rejection',
          }),
        });
        assert.equal(xssUrlRes.status, 400, 'Unsafe javascript: referenceUrl must return HTTP 400');

        const validRes = await fetch(`${apiBase}/api/inquiries/notify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientName: 'Minh Nguyen',
            contactChannel: 'zalo',
            contactValue: '0909123456',
            referenceUrl: 'https://hautanthe.vercel.app/',
            budgetTier: '25M – 50M VND',
            notes: 'Can bao gia thiet ke web game tuong tac',
            locale: 'vi',
          }),
        });
        const validData = await validRes.json();
        assert.equal(validData.ok, true, `Valid inquiry API notify failed: ${JSON.stringify(validData)}`);
        assert.ok(
          validData.emailStatus === 'sent' || validData.emailStatus === 'config_required',
          `Unexpected emailStatus: ${validData.emailStatus}`
        );
      } finally {
        adminAuthMod.resetClaimedAdminForTestOnly();
        if (prevAdminUser === undefined) delete process.env.ADMIN_USERNAME;
        else process.env.ADMIN_USERNAME = prevAdminUser;
        if (prevAdminPass === undefined) delete process.env.ADMIN_PASSWORD;
        else process.env.ADMIN_PASSWORD = prevAdminPass;
        await new Promise((resolve) => apiServer.close(resolve));
      }

      // Direct execution check of self-contained Vercel serverless handlers (/api/health, /api/inquiries/notify, /api/admin/auth)
      const createMockRes = () => {
        const headers = {};
        let body = '';
        return {
          statusCode: 200,
          headers,
          setHeader(k, v) {
            headers[String(k).toLowerCase()] = String(v);
          },
          end(chunk = '') {
            body += String(chunk);
          },
          json() {
            return JSON.parse(body || '{}');
          },
        };
      };

      const vHealthRes = createMockRes();
      vercelHealthMod.default({ method: 'GET', headers: {} }, vHealthRes);
      assert.equal(vHealthRes.statusCode, 200);
      const vHealthJson = vHealthRes.json();
      assert.equal(vHealthJson.ok, true);
      assert.equal(vHealthJson.platform, 'vercel');
      assert.equal(vHealthJson.targetEmail, 'jacktayden@gmail.com');

      const vMethodRes = createMockRes();
      await vercelNotifyMod.default({ method: 'GET', headers: {} }, vMethodRes);
      assert.equal(vMethodRes.statusCode, 405, 'Vercel notify handler must reject GET with 405');

      const vInvalidRes = createMockRes();
      await vercelNotifyMod.default(
        { method: 'POST', headers: {}, body: { clientName: 'X', contactChannel: 'zalo', contactValue: '', notes: '' } },
        vInvalidRes
      );
      assert.equal(vInvalidRes.statusCode, 400, 'Vercel notify handler must reject invalid body with 400');

      const vAuthMethodRes = createMockRes();
      await vercelAdminAuthMod.default({ method: 'DELETE', headers: {} }, vAuthMethodRes);
      assert.equal(vAuthMethodRes.statusCode, 405, 'Vercel admin auth handler must reject DELETE with 405');

      const vAuthGetRes = createMockRes();
      await vercelAdminAuthMod.default({ method: 'GET', headers: {} }, vAuthGetRes);
      assert.equal(vAuthGetRes.statusCode, 200);
      assert.equal(vAuthGetRes.json().ok, true);

      const vercelCfgText = readText('vercel.json');
      const vercelCfg = JSON.parse(vercelCfgText);
      assert.equal(vercelCfg.framework, 'vite', 'vercel.json must declare Vite framework');
      assert.equal(vercelCfg.outputDirectory, 'dist', 'vercel.json outputDirectory must be dist');
      assert.ok(
        !vercelCfgText.includes('"/api/(.*)"'),
        'vercel.json must not contain self-looping /api/(.*) rewrite'
      );

      const gitignoreText = readText('.gitignore');
      assert.ok(gitignoreText.includes('.env*'), '.gitignore must keep .env* secrets ignored');

      const envExampleText = readText('.env.example');
      assert.ok(
        envExampleText.includes('ADMIN_USERNAME=') && envExampleText.includes('ADMIN_PASSWORD='),
        '.env.example must document ADMIN_USERNAME and ADMIN_PASSWORD placeholders'
      );

      const apiHealthSrc = readText('api/health.ts');
      const apiNotifySrc = readText('api/inquiries/notify.ts');
      const apiAdminAuthSrc = readText('api/admin/auth.ts');
      assert.ok(
        !apiHealthSrc.includes('../src/') &&
          !apiNotifySrc.includes('../src/') &&
          !apiAdminAuthSrc.includes('../src/'),
        'Vercel /api/*.ts handlers must remain self-contained with zero cross-directory src/ imports'
      );

      const adminSrc = readText('src/components/admin/AdminPanel.tsx');
      assert.ok(
        adminSrc.includes('admin-mail-diagnostics') &&
          adminSrc.includes('admin-send-test-mail-btn') &&
          adminSrc.includes('admin-copy-apps-script-btn'),
        'AdminPanel must include Gmail/Vercel API diagnostics and Google Apps Script setup snippet'
      );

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

    await step('8. Default 3D WebGL, Zero Enterprise Lab, 3-Click Admin Trigger & GPU Optimization', async () => {
      const heroCanvas = readText('src/components/webgl/HeroWebGLCanvas.tsx');
      const globeScene = readText('src/components/webgl/VietnamGlobeScene.tsx');
      const comparisonLab = readText('src/components/sections/ComparisonLab.tsx');
      const drawerSrc = readText('src/components/modals/ProjectCaseStudyDrawer.tsx');
      const liquidShader = readText('src/components/webgl/LiquidShaderImage.tsx');
      const oceanBackdrop = readText('src/components/webgl/UnseenOceanBackdrop.tsx');
      const studioCursor = readText('src/components/webgl/StudioCursor.tsx');
      const storeSrc = readText('src/store/usePortfolioStore.ts');
      const topNavSrc = readText('src/components/layout/TopNav.tsx');
      const adminSrc = readText('src/components/admin/AdminPanel.tsx');

      // 1. Default 3D WebGL Earth (no manual toggle button, no hr-fast gate)
      assert.ok(
        !storeSrc.includes('experienceMode') &&
          !heroCanvas.includes('toggle-3d-showcase-btn') &&
          !heroCanvas.includes('hr-fast') &&
          !oceanBackdrop.includes('hr-fast') &&
          !liquidShader.includes('hr-fast') &&
          heroCanvas.includes('VietnamGlobeScene') &&
          heroCanvas.includes('IntersectionObserver') &&
          heroCanvas.includes('frameloop={inView ?') &&
          heroCanvas.includes('isMobile ? 1 :') &&
          heroCanvas.includes("touchAction: 'pan-y'"),
        'HeroWebGLCanvas must mount 3D WebGL directly without manual toggle, pause off-screen, and use dpr 1'
      );
      assert.ok(
        globeScene.includes('isMobile || isSoftwareGl ? 32 : 56') &&
          globeScene.includes('if (isMobile || isSoftwareGl)'),
        'VietnamGlobeScene must reduce geometry segments and skip PMREM cubemap baking on mobile'
      );

      // 2. Enterprise Capability Lab files & sections completely removed
      assert.equal(
        fs.existsSync(path.join(ROOT, 'src/components/sections/EnterpriseLabSection.tsx')),
        false,
        'EnterpriseLabSection.tsx must be deleted'
      );
      assert.equal(
        fs.existsSync(path.join(ROOT, 'src/components/lab/AnalyticsDashboardDemo.tsx')),
        false,
        'Lab demo components must be deleted'
      );

      // 3. Hidden Admin entry in TopNav (3 consecutive clicks on Projects link) + Dedicated Admin Workspace
      assert.ok(
        !topNavSrc.includes('copy.admin') &&
          topNavSrc.includes('CONSECUTIVE_CLICK_GAP_MS') &&
          topNavSrc.includes('handleProjectsNavClick') &&
          topNavSrc.includes('nav-projects-link') &&
          topNavSrc.includes('mobile-nav-projects-link'),
        'TopNav must hide visible Admin button and route 3 consecutive Projects clicks to Admin Workspace'
      );
      assert.ok(
        adminSrc.includes('data-testid="admin-workspace-page"') &&
          adminSrc.includes('data-testid="admin-login-form"') &&
          adminSrc.includes('data-testid="admin-add-website-form"') &&
          adminSrc.includes('data-testid="admin-preview-iframe"') &&
          adminSrc.includes('sandbox="allow-scripts allow-same-origin allow-forms allow-popups"') &&
          !/\blocalStorage\s*\./.test(adminSrc),
        'AdminPanel must be a dedicated workspace with quick add website + iframe preview and in-memory token only'
      );

      // 4. True 100vw x 100vh Fullscreen viewers
      assert.ok(
        comparisonLab.includes('Maximize2') &&
          comparisonLab.includes('h-screen w-screen') &&
          comparisonLab.includes('setSplitPercent(0)') &&
          comparisonLab.includes('hideToolbar'),
        'ComparisonLab must expand edge-to-edge 100vw x 100vh, set 100% Web to 0%, and hide redundant toolbar'
      );
      assert.ok(
        drawerSrc.includes('h-screen w-screen') &&
          drawerSrc.includes('hideToolbar') &&
          drawerSrc.includes('data-testid="project-live-viewport"'),
        'ProjectCaseStudyDrawer must open live websites at true 100vw x 100vh edge-to-edge'
      );

      // 5. WebGL context pooling, mediump shader & zero-re-render cursor
      assert.ok(
        liquidShader.includes('IntersectionObserver') &&
          liquidShader.includes('mountWebGL') &&
          liquidShader.includes('activeCleanup'),
        'LiquidShaderImage must mount WebGL only in view and dispose context off-screen'
      );
      assert.ok(
        oceanBackdrop.includes('precision mediump float') &&
          oceanBackdrop.includes('visibilitychange') &&
          oceanBackdrop.includes('fpsLimit: mobileViewport ? 24 : 30'),
        'UnseenOceanBackdrop must use mediump float, visibility pausing, and capped particle fpsLimit'
      );
      assert.ok(
        !studioCursor.includes('useState') && studioCursor.includes('labelRef'),
        'StudioCursor must mutate DOM refs directly with zero React state re-renders'
      );
    });

    await step('9. Headless Chromium Desktop & Mobile E2E (Default 3D WebGL, 3-Click Admin Workspace & Iframe Preview)', async () => {
      const { chromium } = await import('playwright-core');
      const shellPath = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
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
      if (fs.existsSync(shellPath)) {
        launchOpts.executablePath = shellPath;
      }

      const http = await import('node:http');
      const serverMod = await bundleTsModule('server.ts', 'serverE2E');
      const e2eApp = serverMod.createApiApp();
      const server = http.createServer(e2eApp);

      const { createServer } = await import('vite');
      const vite = await createServer({
        root: ROOT,
        appType: 'spa',
        logLevel: 'silent',
        server: { middlewareMode: true, hmr: { server } },
      });
      e2eApp.use(vite.middlewares);

      await new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => resolve());
      });

      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 3099;
      const baseUrl = `http://127.0.0.1:${port}/`;

      const browser = await chromium.launch(launchOpts);
      try {
        // --- A. Desktop (1440 x 900) ---
        const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await desktopCtx.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));
        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });

        await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector('[data-testid="studio-preloader"]', { timeout: 12000 });
        const firstLoadPreloader = await page.evaluate(() => {
          const overlay = document.querySelector('[data-testid="studio-preloader"]');
          const flag = document.querySelector('[data-testid="preloader-vn-flag"]');
          const pencil = document.querySelector('[data-testid="preloader-pencil"]');
          const vines = document.querySelector('[data-testid="preloader-vines"]');
          const lushFoliage = document.querySelector('[data-testid="preloader-lush-foliage"]');
          const lushLeavesCount = document.querySelectorAll('[data-foliage-leaf="true"]').length;
          const portalRing = document.querySelector('[data-testid="preloader-star-portal-ring"]');
          const cartoonHeroFlag = document.querySelector('[data-testid="preloader-flag-cartoon-hero"]');
          const brandText = document.querySelector('[data-testid="preloader-brand-text"]');
          const signature = document.querySelector('[data-testid="preloader-signature"]');
          return {
            present: Boolean(overlay),
            paperColor: overlay?.getAttribute('data-theme-paper') || '',
            hasFlagSvg: Boolean(flag),
            hasCartoonHeroFlag: Boolean(cartoonHeroFlag),
            hasPencil: Boolean(pencil),
            hasVines: Boolean(vines),
            hasLushFoliage: Boolean(lushFoliage),
            lushLeavesCount,
            hasPortalRing: Boolean(portalRing),
            brandText: brandText?.textContent || '',
            signatureText: signature?.textContent || '',
          };
        });
        assert.equal(firstLoadPreloader.present, true, 'Intro preloader must appear on fresh page load');
        assert.equal(firstLoadPreloader.paperColor, '#7F9D79', 'Preloader must use sage-green paper #7F9D79');
        assert.equal(firstLoadPreloader.hasFlagSvg, true, 'Preloader must render inline SVG Vietnam flag');
        assert.equal(firstLoadPreloader.hasCartoonHeroFlag, false, 'Must NOT render duplicate rectangular hero flag SVG');
        assert.equal(firstLoadPreloader.hasPencil, true, 'Preloader must render animated wooden pencil');
        assert.equal(firstLoadPreloader.hasVines, true, 'Preloader must render growing botanical vines');
        assert.equal(firstLoadPreloader.hasLushFoliage, true, 'Preloader must render sparse 4-corner foliage overlay');
        assert.ok(
          firstLoadPreloader.lushLeavesCount >= 20 && firstLoadPreloader.lushLeavesCount <= 36,
          `Corner foliage must stay small & sparse (20..36 leaves), got ${firstLoadPreloader.lushLeavesCount}`
        );
        assert.equal(firstLoadPreloader.hasPortalRing, true, 'Preloader must render soft golden mist ring');
        assert.ok(
          firstLoadPreloader.brandText.includes('JACK') && firstLoadPreloader.brandText.includes('DEV'),
          `Preloader must render JACK DEV sketch text, got "${firstLoadPreloader.brandText}"`
        );
        assert.ok(
          firstLoadPreloader.signatureText.includes('Made by Hoang Dang Quang') &&
            firstLoadPreloader.signatureText.includes('07/10/2004'),
          `Preloader signature must include name and birth date, got "${firstLoadPreloader.signatureText}"`
        );
        await page.waitForSelector('[data-testid="studio-preloader"]', { state: 'detached', timeout: 75000 });
        await page.waitForSelector('#hero canvas', { timeout: 15000 });
        await page.waitForTimeout(1800);

        assert.equal(pageErrors.length, 0, `Desktop page errors: ${pageErrors.join('; ')}`);
        const appConsoleErrors = consoleErrors.filter(
          (e) =>
            !e.includes('ERR_NAME_NOT_RESOLVED') &&
            !e.includes('Failed to load resource') &&
            !e.includes('firestore') &&
            !e.includes('Cross-Origin')
        );
        assert.equal(
          appConsoleErrors.length,
          0,
          `Unexpected Desktop console errors: ${appConsoleErrors.join(' | ')}`
        );

        const desktopOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        assert.equal(desktopOverflow, false, 'Desktop layout must have zero horizontal overflow');

        // Measure scroll rAF responsiveness & frame-jank delta on desktop cleanly from top down
        const scrollPacingDesktop = await page.evaluate(async () => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const deltas = [];
          const start = performance.now();
          let last = start;
          let rafHandle = 0;
          const loop = (now) => {
            deltas.push(now - last);
            last = now;
            rafHandle = requestAnimationFrame(loop);
          };
          rafHandle = requestAnimationFrame(loop);
          for (let y = 0; y <= 2700; y += 300) {
            window.scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 160));
          }
          cancelAnimationFrame(rafHandle);
          const totalMs = Math.max(performance.now() - start, 1);
          const avgFps = Math.round((deltas.length / totalMs) * 1000);
          const jankFrames = deltas.filter((d) => d > 250).length;
          return {
            frames: deltas.length,
            avgFps,
            maxDelta: Math.round(Math.max(...deltas, 0)),
            jankFrames,
          };
        });
        assert.ok(
          scrollPacingDesktop.frames >= 4 && scrollPacingDesktop.maxDelta <= 1800,
          `Desktop scroll frame pacing or jank ceiling out of bounds: ${JSON.stringify(scrollPacingDesktop)}`
        );

        // Return to top, reload clean: confirm preloader replays every reload and click-to-skip detaches cleanly
        await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector('#hero', { timeout: 15000 });
        await page.waitForSelector('[data-testid="studio-preloader"]', { timeout: 3000 });
        await page.evaluate(() => {
          document.querySelector('[data-testid="studio-preloader"]')?.click();
        });
        await page.waitForSelector('[data-testid="studio-preloader"]', { state: 'detached', timeout: 6000 });
        await page.waitForTimeout(400);

        // 1. Confirm brand isolation, compositor-only BlurReveal, GSAP SplitText, FBO Hero, Film Grain, DualWave Nav, CLS <= 0.05 & zero Leva on root
        const initialDesktopProbe = await page.evaluate(async () => {
          await document.fonts.ready;
          const bodyText = (document.body.innerText || '').toLowerCase();
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const skill0Style = skill0 ? getComputedStyle(skill0) : null;
          const typedEl = document.querySelector('[data-testid="hero-typed-role"]');
          const splittingWords = document.querySelectorAll('#hero [data-splitting-subtitle="true"] .word');
          const fastMarquee = document.querySelector('[data-testid="fast-marquee-strip"] .rfm-marquee-container');
          const dualWaveLinks = document.querySelectorAll('[data-dual-wave="true"]').length;
          const filmGrain = document.querySelector('[data-testid="studio-film-grain"]');
          const filmGrainBlend = filmGrain ? getComputedStyle(filmGrain).mixBlendMode : '';
          const fboEl = document.querySelector('[data-testid="hero-fbo-canvas"]');
          const fboCanvas = fboEl?.querySelector('canvas');
          const fboActive = fboEl?.getAttribute('data-fbo-active');
          const pkgCard = document.querySelector('#packages .rounded-xl');
          const pkgBlur = pkgCard ? getComputedStyle(pkgCard).backdropFilter : 'none';
          const gpuPausedInit = document.documentElement.dataset.gpuBackgroundPaused;
          const levaMounted = Boolean(document.querySelector('[data-testid="leva-shader-debug"]'));
          const clsEntries = performance.getEntriesByType('layout-shift') || [];
          const cls = clsEntries.reduce((sum, e) => (e.hadRecentInput ? sum : sum + e.value), 0);
          return {
            hasForbiddenBrand: bodyText.includes('phuctoanit'),
            preRevealAttr: skill0?.getAttribute('data-revealed'),
            preOpacity: skill0Style?.opacity,
            preFilter: skill0Style?.filter,
            typedText: typedEl?.textContent || '',
            splittingWordCount: splittingWords.length,
            hasFastMarquee: Boolean(fastMarquee),
            dualWaveLinks,
            hasFilmGrain: Boolean(filmGrain),
            filmGrainBlend,
            hasFboCanvas: Boolean(fboCanvas),
            fboActive,
            pkgBlur,
            gpuPausedInit,
            levaMounted,
            cls,
          };
        });
        assert.equal(initialDesktopProbe.hasForbiddenBrand, false, 'Rendered copy must contain zero forbidden brand strings');
        assert.equal(initialDesktopProbe.preRevealAttr, 'false', 'Below-fold skill block must start unrevealed before scroll');
        assert.equal(initialDesktopProbe.preOpacity, '0', `Pre-scroll BlurReveal opacity must be 0, got ${initialDesktopProbe.preOpacity}`);
        assert.equal(
          initialDesktopProbe.preFilter,
          'none',
          `Compositor-only BlurReveal must not use CSS blur filters, got ${initialDesktopProbe.preFilter}`
        );
        assert.ok(initialDesktopProbe.typedText.includes('01.'), 'Hero Typed.js role line must mount cleanly');
        assert.ok(initialDesktopProbe.splittingWordCount >= 4, 'GSAP SplitText must split Hero subtitle into .word nodes');
        assert.ok(initialDesktopProbe.hasFastMarquee, 'React Fast Marquee container must be mounted');
        assert.ok(initialDesktopProbe.dualWaveLinks >= 5, 'TopNav Dual-Layer Wave Slide links must mount cleanly');
        assert.equal(initialDesktopProbe.hasFilmGrain, true, 'Film grain overlay must mount cleanly');
        assert.equal(
          initialDesktopProbe.filmGrainBlend,
          'normal',
          `Film grain must avoid heavy mix-blend-mode passes, got ${initialDesktopProbe.filmGrainBlend}`
        );
        assert.equal(initialDesktopProbe.hasFboCanvas, true, 'Hero CursorReactiveType FBO canvas must mount cleanly');
        assert.equal(initialDesktopProbe.fboActive, 'idle', 'Hero FBO canvas must sleep at idle when pointer is outside');
        assert.equal(initialDesktopProbe.pkgBlur, 'none', `Scrolling cards must skip backdrop-blur over WebGL, got ${initialDesktopProbe.pkgBlur}`);
        assert.equal(initialDesktopProbe.gpuPausedInit, 'false', 'Background GPU loops must be active when no modal is open');
        assert.equal(initialDesktopProbe.levaMounted, false, 'Leva debug panel must NOT mount unless ?debug=shader is set');
        assert.ok(initialDesktopProbe.cls <= 0.05, `Desktop CLS must stay <= 0.05, got ${initialDesktopProbe.cls}`);

        // 1b. Hover Hero FBO headline -> verify shader wakes on pointer move
        const fboBox = await page.locator('[data-testid="hero-fbo-canvas"]').boundingBox();
        if (fboBox) {
          await page.mouse.move(fboBox.x + fboBox.width * 0.5, fboBox.y + fboBox.height * 0.5);
          await page.waitForFunction(
            () => document.querySelector('[data-testid="hero-fbo-canvas"]')?.getAttribute('data-fbo-active') === 'active',
            null,
            { timeout: 3000 }
          );
          await page.mouse.move(10, 10);
        }

        // 2. Scroll to Process & Skills matrix -> verify compositor opacity transitions 0 -> 1 cleanly
        await page.locator('[data-testid="skill-group-0"]').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => {
          const el = document.querySelector('[data-testid="skill-group-0"]');
          return el && getComputedStyle(el).opacity === '1';
        }, null, { timeout: 5000 });
        const postRevealProbe = await page.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const st = skill0 ? getComputedStyle(skill0) : null;
          return {
            postRevealAttr: skill0?.getAttribute('data-revealed'),
            postOpacity: st?.opacity,
          };
        });
        assert.equal(postRevealProbe.postRevealAttr, 'true', 'Skill block must reveal when scrolled into viewport');
        assert.equal(postRevealProbe.postOpacity, '1', `Post-scroll opacity must reach 1, got ${postRevealProbe.postOpacity}`);

        // 3. Scroll back up to Hero -> verify once:true stays crisp without flickering back to opacity 0
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(250);
        const reverseScrollOpacity = await page.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          return {
            revealed: skill0?.getAttribute('data-revealed'),
            opacity: skill0 ? getComputedStyle(skill0).opacity : null,
          };
        });
        assert.equal(reverseScrollOpacity.revealed, 'true', 'Reverse scroll must keep revealed blocks visible');
        assert.equal(reverseScrollOpacity.opacity, '1', 'Reverse scroll must not flicker back to opacity 0');

        // 3b. Verify Projects Shader Mode toggle (Wave <-> ASCII Liquid) & Footer Sound Toggle
        await page.locator('[data-testid="shader-mode-ascii"]').scrollIntoViewIfNeeded();
        await page.locator('[data-testid="shader-mode-ascii"]').click();
        assert.ok(
          (await page.locator('[data-shader-mode="ascii"]').count()) >= 1,
          'Clicking ASCII Liquid must switch project shader cards to ASCII mode'
        );
        await page.locator('[data-testid="shader-mode-wave"]').click();
        assert.ok(
          (await page.locator('[data-shader-mode="wave"]').count()) >= 1,
          'Clicking Wave Shader must switch project shader cards back to Wave mode'
        );

        const soundBtn = page.locator('[data-testid="footer-sound-toggle"]');
        await soundBtn.scrollIntoViewIfNeeded();
        assert.equal(await soundBtn.getAttribute('aria-pressed'), 'false', 'Sound toggle must default off');
        await soundBtn.click();
        assert.equal(await soundBtn.getAttribute('aria-pressed'), 'true', 'Sound toggle must turn on cleanly');
        await soundBtn.click();

        // 4. Verify AutoAnimate project tech filtering narrows to Game (Hậu Tận Thế) cleanly
        const totalProjectsBefore = await page.locator('#projects article').count();
        assert.equal(totalProjectsBefore, 2, `Expected exactly 2 real projects, got ${totalProjectsBefore}`);
        await page.locator('[data-testid="tech-filter-game"]').click();
        await page.waitForFunction(
          (before) => document.querySelectorAll('#projects article').length < before,
          totalProjectsBefore,
          { timeout: 2500 }
        );
        const filteredProjectsCount = await page.locator('#projects article').count();
        assert.equal(
          filteredProjectsCount,
          1,
          `Game filter should isolate Hậu Tận Thế (after=${filteredProjectsCount})`
        );
        await page.locator('[data-testid="tech-filter-all"]').click();
        await page.waitForFunction(
          (before) => document.querySelectorAll('#projects article').length === before,
          totalProjectsBefore,
          { timeout: 2500 }
        );

        // Verify clicking Hậu Tận Thế opens true 100vw x 100vh edge-to-edge live game iframe
        await page.locator('#project-card-hau-tan-the').scrollIntoViewIfNeeded();
        await page.locator('#project-card-hau-tan-the').click();
        await page.waitForSelector('[data-testid="project-live-viewport"]', { timeout: 8000 });

        const gameIframeSrc = await page
          .locator('[data-testid="project-live-viewport"] iframe')
          .getAttribute('src');
        assert.equal(
          gameIframeSrc,
          'https://hautanthe.vercel.app/',
          `Hậu Tận Thế live iframe src mismatch: ${gameIframeSrc}`
        );

        const drawerBox = await page.locator('[data-testid="project-live-viewport"]').boundingBox();
        assert.ok(drawerBox, 'Project live viewport boundingBox missing');
        assert.ok(
          drawerBox.width >= 1438 && drawerBox.height >= 898 && drawerBox.x <= 1 && drawerBox.y <= 1,
          `Project live viewport must fill 1440x900 edge-to-edge, got ${JSON.stringify(drawerBox)}`
        );

        await page.locator('[data-testid="project-drawer-close-btn"]').click();
        await page.waitForSelector('[data-testid="project-fullscreen-drawer"]', { state: 'detached' });

        // Confirm Default 3D WebGL Canvas mounts immediately, with zero 3D toggle and zero Enterprise Lab
        await page.waitForSelector('[data-testid="hero-earth-canvas"] canvas', { timeout: 10000 });
        const heroCanvasBox = await page.locator('[data-testid="hero-earth-canvas"] canvas').first().boundingBox();
        assert.ok(
          heroCanvasBox && heroCanvasBox.width >= 260 && heroCanvasBox.height >= 260,
          `Desktop Hero must mount 3D WebGL canvas by default, got ${JSON.stringify(heroCanvasBox)}`
        );
        assert.equal(
          await page.locator('[data-testid="toggle-3d-showcase-btn"]').count(),
          0,
          'Manual 3D toggle button must not exist'
        );
        assert.equal(
          await page.locator('[data-testid="enterprise-lab-section"]').count(),
          0,
          'Enterprise Capability Lab must not render'
        );
        const topHeaderText = (await page.locator('[data-testid="top-header"]').innerText()).toLowerCase();
        assert.ok(
          !topHeaderText.includes('quản trị') && !topHeaderText.includes('admin'),
          `Header must not show visible Admin button, got: ${topHeaderText}`
        );

        // Verify Recruiter Fast-Track + ATS PDF CV Modal & background GPU pause/resume
        await page.locator('[data-testid="open-recruiter-modal-btn"]').click();
        await page.waitForSelector('[data-testid="recruiter-dossier-modal"]', { timeout: 6000 });
        const gpuPausedWhileModal = await page.evaluate(
          () => document.documentElement.dataset.gpuBackgroundPaused
        );
        assert.equal(gpuPausedWhileModal, 'true', 'Background GPU loops must pause while modal is open');
        await page.locator('[data-testid="recruiter-tab-cv"]').click();
        await page.waitForSelector('[data-testid="ats-printable-cv"]', { timeout: 4000 });
        const atsText = await page.locator('[data-testid="ats-printable-cv"]').innerText();
        assert.ok(atsText.includes('JackDEV'), 'ATS Printable CV must contain JackDEV identity');
        assert.ok(atsText.includes('Đại học Thái Bình Dương'), 'ATS Printable CV must mention Thai Binh Duong University');
        assert.ok(atsText.includes('FPT Software Sài Gòn'), 'ATS Printable CV must mention FPT Software Saigon');
        assert.ok(atsText.includes('Upwork'), 'ATS Printable CV must mention Upwork experience');
        assert.ok(!atsText.toLowerCase().includes('phuctoanit'), 'ATS Printable CV must contain zero forbidden brand');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="recruiter-dossier-modal"]', { state: 'detached' });
        const gpuResumedAfterModal = await page.evaluate(
          () => document.documentElement.dataset.gpuBackgroundPaused
        );
        assert.equal(gpuResumedAfterModal, 'false', 'Background GPU loops must resume cleanly after modal closes');

        // Verify Global Command Palette (Ctrl+K / button)
        await page.locator('[data-testid="open-command-palette-btn"]').click();
        await page.waitForSelector('[data-testid="command-palette-modal"]', { timeout: 5000 });
        await page.locator('[data-testid="command-palette-input"]').fill('Figma');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="command-palette-modal"]', { state: 'detached' });

        await page.evaluate(() => {
          const btn = document.querySelector('[data-testid="fullscreen-toggle-btn"]');
          btn?.scrollIntoView({ behavior: 'instant' });
          btn?.click();
        });
        await page.waitForSelector('[data-testid="fullscreen-stage-viewport"]', { timeout: 8000 });

        const fsBox = await page.locator('[data-testid="fullscreen-stage-viewport"]').boundingBox();
        assert.ok(fsBox, 'Comparison fullscreen stage boundingBox missing');
        assert.ok(
          fsBox.width >= 1438 && fsBox.height >= 898 && fsBox.x <= 1 && fsBox.y <= 1,
          `Comparison fullscreen stage must fill 1440x900 edge-to-edge, got ${JSON.stringify(fsBox)}`
        );

        await page.waitForTimeout(300);
        await page.locator('[data-testid="fullscreen-100-web-btn"]').click({ force: true });
        const sliderVal = await page
          .locator('[data-testid="comparison-fullscreen-modal"] [role="slider"]')
          .getAttribute('aria-valuenow');
        assert.equal(sliderVal, '0', '100% Web button must set split slider to 0% overlap');

        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="comparison-fullscreen-modal"]', { state: 'detached' });

        // Verify Interactive CV Section (#curriculum-vitae) embedded inside Hero below 3D Globe
        await page.evaluate(() => {
          document.querySelector('[data-testid="nav-cv-link"]')?.click();
        });
        await page.waitForSelector('#hero [data-testid="interactive-cv-section"]', { timeout: 6000 });
        await page.waitForTimeout(750);

        const cvAudit = await page.evaluate(() => {
          const cvSections = document.querySelectorAll('[data-testid="interactive-cv-section"]');
          const cvInHero = document.querySelector('#hero [data-testid="interactive-cv-section"]');
          const avatarFrame = document.querySelector('[data-testid="cv-avatar-frame"]');
          const avatarImg = document.querySelector('[data-testid="cv-avatar-img"]');
          const rechartsSvg = document.querySelector('[data-testid="cv-recharts-container"] svg');
          const rechartsBox = rechartsSvg ? rechartsSvg.getBoundingClientRect() : null;
          const staggerCards = Array.from(document.querySelectorAll('#curriculum-vitae .cv-stagger-card'));
          const hiddenCards = staggerCards.filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.99);
          const hauLink = document.querySelector('[data-testid="cv-live-link-hau-tan-the"]');
          const ducLink = document.querySelector('[data-testid="cv-live-link-duc-english"]');
          const printSheet = document.querySelector('[data-testid="printable-cv-a4-sheet"]');
          const eduCard = document.querySelector('[data-testid="cv-education-card"]');
          const skillsCard = document.querySelector('[data-testid="cv-ats-skills-card"]');
          const workCard = document.querySelector('[data-testid="cv-work-experience-card"]');
          return {
            sectionCount: cvSections.length,
            insideHero: Boolean(cvInHero),
            hasEduCard: Boolean(eduCard),
            hasSkillsCard: Boolean(skillsCard),
            hasWorkCard: Boolean(workCard),
            text: cvInHero ? cvInHero.innerText : '',
            avatarLoaded: Boolean(avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0),
            avatarRoundedFull: Boolean(avatarFrame && avatarFrame.className.includes('rounded-full')),
            avatarObjectPos: avatarImg ? getComputedStyle(avatarImg).objectPosition : '',
            hasRechartsSvg: Boolean(rechartsBox && rechartsBox.width > 120 && rechartsBox.height > 100),
            staggerCount: staggerCards.length,
            hiddenCardCount: hiddenCards.length,
            hauHref: hauLink?.getAttribute('href'),
            hauTarget: hauLink?.getAttribute('target'),
            ducHref: ducLink?.getAttribute('href'),
            ducTarget: ducLink?.getAttribute('target'),
            printHtml: printSheet ? printSheet.innerHTML : '',
          };
        });

        assert.equal(cvAudit.sectionCount, 1, 'Must render exactly 1 Interactive CV section without duplicates');
        assert.equal(cvAudit.insideHero, true, 'Interactive CV section must be embedded inside #hero below 3D Globe');
        assert.equal(cvAudit.hasEduCard, true, 'ATS CV must render education card');
        assert.equal(cvAudit.hasSkillsCard, true, 'ATS CV must render grouped ATS skills matrix card');
        assert.equal(cvAudit.hasWorkCard, true, 'ATS CV must render formal & freelance work experience card');
        assert.ok(cvAudit.text.includes('Hoàng Đăng Quang'), 'CV must display Hoang Dang Quang');
        assert.ok(cvAudit.text.includes('07/10/2004'), 'CV must display birth date 07/10/2004');
        assert.ok(cvAudit.text.includes('Nha Trang'), 'CV must display Nha Trang');
        assert.ok(cvAudit.text.includes('Đại học Thái Bình Dương'), 'CV must display Thai Binh Duong University');
        assert.ok(
          cvAudit.text.includes('Khoa học Máy tính') || cvAudit.text.includes('Computer Science'),
          'CV must highlight Computer Science major'
        );
        assert.ok(cvAudit.text.includes('FPT Software Sài Gòn'), 'CV must display FPT Software Saigon');
        assert.ok(
          cvAudit.text.includes('Tháng 04 – Tháng 11') || cvAudit.text.includes('April – November'),
          'CV must display April to November tenure at FPT Software'
        );
        assert.ok(cvAudit.text.includes('Upwork'), 'CV must display Upwork freelance experience');
        assert.ok(
          cvAudit.text.includes('RESTful API') &&
            cvAudit.text.includes('Microservices') &&
            cvAudit.text.includes('MySQL'),
          'ATS skills matrix must highlight RESTful API, Microservices, and MySQL'
        );
        assert.ok(
          cvAudit.text.includes('Bài toán') && cvAudit.text.includes('Cách tôi giải quyết'),
          'CV live projects must focus on Problem -> Execution -> Outcome'
        );
        assert.equal(cvAudit.avatarLoaded, true, 'CV circular avatar image must load properly');
        assert.equal(cvAudit.avatarRoundedFull, true, 'CV avatar frame must be circular (rounded-full)');
        assert.ok(
          cvAudit.avatarObjectPos !== '50% 0%' && cvAudit.avatarObjectPos !== 'top',
          `CV avatar must center face instead of object-top, got ${cvAudit.avatarObjectPos}`
        );
        assert.equal(cvAudit.hasRechartsSvg, true, 'Recharts performance bar chart must render SVG inside CV');
        assert.ok(cvAudit.staggerCount >= 4 && cvAudit.hiddenCardCount === 0, 'All GSAP scroll-reveal CV cards must reach opacity 1');
        assert.equal(cvAudit.hauHref, 'https://hautanthe.vercel.app/', 'Hau Tan The live website link required');
        assert.equal(cvAudit.hauTarget, '_blank', 'Live link must open safely in new tab');
        assert.equal(cvAudit.ducHref, 'https://ducenglish.vercel.app', 'Duc English live website link required');
        assert.equal(cvAudit.ducTarget, '_blank', 'Live link must open safely in new tab');
        assert.ok(
          cvAudit.printHtml.includes('07/10/2004') &&
            cvAudit.printHtml.includes('Đại học Thái Bình Dương') &&
            cvAudit.printHtml.includes('FPT Software Sài Gòn') &&
            cvAudit.printHtml.includes('Upwork') &&
            cvAudit.printHtml.includes('Microservices') &&
            cvAudit.printHtml.includes('MySQL'),
          'Printable 1-page A4 sheet must include full ATS details (07/10/2004, Thai Binh Duong, FPT Software, Upwork, Microservices, MySQL)'
        );
        assert.ok(await page.locator('[data-testid="print-cv-btn"]').isVisible(), 'Print CV A4 button must be visible');

        // Verify StudioSectorsRail (4 separated unfable panels, hover CV letter image, curtain transition -> fullscreen CV view)
        await page.evaluate(() => {
          const el = document.getElementById('studio-sectors');
          if (el) {
            const top = el.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top, behavior: 'instant' });
          }
        });
        await page.waitForSelector('[data-testid="studio-sectors-rail"]', { timeout: 6000 });
        await page.waitForTimeout(350);
        // Re-confirm pinned position after any prior smooth-scroll inertia completes
        await page.evaluate(() => {
          const el = document.getElementById('studio-sectors');
          if (el) {
            const top = el.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top, behavior: 'instant' });
          }
        });
        await page.waitForTimeout(250);

        const sectorsOceanTheme = await page.evaluate(
          () => document.querySelector('[data-testid="studio-sectors-rail"]')?.getAttribute('data-theme-ocean')
        );
        assert.equal(sectorsOceanTheme, 'true', 'StudioSectorsRail must use ocean navy theme');
        const sectorsAudit = await page.evaluate(() => {
          const ids = ['cv', 'projects', 'compare', 'contact'];
          return ids.map((id) => {
            const card = document.querySelector(`[data-testid="sector-card-${id}"]`);
            const img = document.querySelector(`[data-testid="sector-img-${id}"]`);
            return {
              id,
              exists: Boolean(card),
              title: card?.innerText || '',
              imgLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
            };
          });
        });
        assert.equal(sectorsAudit.length, 4, 'StudioSectorsRail must render 4 separated panels');
        for (const item of sectorsAudit) {
          assert.equal(item.exists, true, `Sector card ${item.id} must exist`);
          assert.equal(item.imgLoaded, true, `Sector hover artwork ${item.id} must load cleanly`);
        }

        // Hover / focus CV card -> verify glossy black CV letter image reveal activates
        await page.locator('[data-testid="sector-card-cv"]').focus();
        await page.locator('[data-testid="sector-card-cv"]').dispatchEvent('mouseenter');
        await page.waitForFunction(
          () => {
            const wrap = document.querySelector('[data-testid="sector-img-wrap-cv"]');
            return wrap && parseFloat(getComputedStyle(wrap).opacity) >= 0.9;
          },
          null,
          { timeout: 12000, polling: 150 }
        ).catch(async (err) => {
          const diag = await page.evaluate(() => {
            const wrap = document.querySelector('[data-testid="sector-img-wrap-cv"]');
            return {
              activeEl: document.activeElement?.getAttribute('data-testid'),
              scrollY: window.scrollY,
              wrapClass: wrap?.className,
              wrapOpacity: wrap ? getComputedStyle(wrap).opacity : null,
              anims: wrap
                ? wrap.getAnimations().map((a) => ({
                    playState: a.playState,
                    currentTime: a.currentTime,
                    effect: a.effect?.getTiming?.(),
                  }))
                : [],
            };
          });
          console.error('[sector-card-cv diag]', JSON.stringify(diag));
          throw err;
        });
        const cvHoverOpacity = await page.evaluate(() => {
          const wrap = document.querySelector('[data-testid="sector-img-wrap-cv"]');
          return wrap ? parseFloat(getComputedStyle(wrap).opacity) : 0;
        });
        assert.ok(
          cvHoverOpacity >= 0.9,
          `Hovering CV sector must reveal glossy black CV letter artwork (opacity >= 0.9), got ${cvHoverOpacity}`
        );

        // Click CV card -> fires clip-path curtain transition overlay and opens fullscreen ATS CV directly on CV tab
        await page.evaluate(() => {
          document.querySelector('[data-testid="sector-card-cv"]')?.click();
        });
        await page.waitForSelector('[data-testid="page-transition-overlay"]', { timeout: 3000 });
        await page.waitForSelector('[data-testid="recruiter-dossier-modal"][data-fullscreen="true"]', {
          timeout: 5000,
        });
        await page.waitForSelector('[data-testid="ats-printable-cv"]', { timeout: 4000 });
        const fullscreenCvText = await page.locator('[data-testid="ats-printable-cv"]').innerText();
        assert.ok(
          fullscreenCvText.includes('Đại học Thái Bình Dương') &&
            fullscreenCvText.includes('FPT Software Sài Gòn') &&
            fullscreenCvText.includes('Upwork'),
          'Fullscreen CV opened from CV sector must render full ATS resume immediately'
        );
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="recruiter-dossier-modal"]', { state: 'detached' });

        // Verify 3 consecutive clicks on Projects nav link opens Dedicated Admin Workspace (/admin)
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(200);
        const navProjects = page.locator('[data-testid="nav-projects-link"]');
        assert.equal(await navProjects.isVisible(), true, 'Desktop Projects nav link must be visible');
        await page.evaluate(() => {
          const btn = document.querySelector('[data-testid="nav-projects-link"]');
          if (btn) {
            btn.click();
            btn.click();
            btn.click();
          }
        });

        await page.waitForSelector('[data-testid="admin-workspace-page"]', { timeout: 6000 });
        assert.ok(page.url().endsWith('/admin'), `Expected /admin URL after 3 clicks, got ${page.url()}`);
        await page.waitForSelector('[data-testid="admin-login-form"]', { timeout: 4000 });

        await page.locator('[data-testid="admin-username-input"]').fill('e2e_admin_user');
        await page.locator('[data-testid="admin-password-input"]').fill('e2e_admin_pass');
        await page.locator('[data-testid="admin-login-submit-btn"]').click();

        await page.waitForSelector('[data-testid="admin-add-website-form"]', { timeout: 6000 });
        await page.locator('[data-testid="admin-website-title-input"]').fill('Saigon Demo Showcase');
        const generatedSlug = await page.locator('[data-testid="admin-website-slug-input"]').inputValue();
        assert.equal(generatedSlug, 'saigon-demo-showcase', 'Title must auto-generate clean slug');

        await page.locator('[data-testid="admin-website-url-input"]').fill('https://example.com');
        await page.waitForSelector('[data-testid="admin-preview-iframe"]', { timeout: 4000 });
        const previewIframeSrc = await page.locator('[data-testid="admin-preview-iframe"]').getAttribute('src');
        assert.equal(previewIframeSrc, 'https://example.com/', 'Admin live iframe preview must load entered HTTPS URL');

        await page.locator('[data-testid="admin-tab-inquiries"]').click();
        await page.waitForSelector('[data-testid="admin-mail-diagnostics"]', { timeout: 4000 });

        await page.locator('[data-testid="admin-back-portfolio-btn"]').click();
        await page.waitForSelector('#hero', { timeout: 6000 });
        assert.ok(!page.url().endsWith('/admin'), 'Back to portfolio button must restore root URL');

        // Verify ?debug=shader mounts Leva tuner & reduced-motion activates HTML H1 fallback cleanly
        await page.goto(`${baseUrl}?debug=shader`, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector('[data-testid="leva-shader-debug"]', { timeout: 8000 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector('#hero h1', { timeout: 8000 });
        const reducedProbe = await page.evaluate(() => ({
          preloaderCount: document.querySelectorAll('[data-testid="studio-preloader"]').length,
          fboCount: document.querySelectorAll('[data-testid="hero-fbo-canvas"]').length,
          h1Opacity: getComputedStyle(document.querySelector('#hero h1')).opacity,
        }));
        assert.equal(reducedProbe.preloaderCount, 0, 'Preloader must bypass immediately under reduced motion');
        assert.equal(reducedProbe.fboCount, 0, 'FBO canvas must yield to HTML fallback under reduced motion');
        assert.equal(reducedProbe.h1Opacity, '1', 'Fallback HTML <h1> must be opacity 1 when WebGL FBO is disabled');

        console.log(`INFO: Desktop Scroll FPS Telemetry -> ${JSON.stringify(scrollPacingDesktop)}`);
        await desktopCtx.close();

        // --- B. Mobile (390 x 844) ---
        const mobileCtx = await browser.newContext({
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
        const mPage = await mobileCtx.newPage();
        const mErrors = [];
        mPage.on('pageerror', (err) => mErrors.push(err.message));

        await mPage.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await mPage.waitForSelector('#hero', { timeout: 15000 });
        if ((await mPage.locator('[data-testid="studio-preloader"]').count()) > 0) {
          // Verify 4 compact corner leaf clusters stay neatly at corners on portrait mobile without crowding center
          const mobileFoliageLayout = await mPage.evaluate(() => {
            const box = (id) => {
              const el = document.querySelector(`[data-foliage-cluster="${id}"]`);
              if (!el) return null;
              return { w: el.offsetWidth, h: el.offsetHeight };
            };
            return {
              count: document.querySelectorAll('[data-foliage-cluster]').length,
              tl: box('tl'),
              tr: box('tr'),
              bl: box('bl'),
              br: box('br'),
            };
          });
          assert.equal(mobileFoliageLayout.count, 4, 'Mobile must render strictly 4 delicate corner leaf clusters');
          for (const corner of ['tl', 'tr', 'bl', 'br']) {
            assert.ok(
              mobileFoliageLayout[corner] &&
                mobileFoliageLayout[corner].w <= 180 &&
                mobileFoliageLayout[corner].h <= 200,
              `Mobile corner ${corner} must stay small & compact without crowding center, got ${JSON.stringify(mobileFoliageLayout[corner])}`
            );
          }
          await mPage.waitForSelector('[data-testid="studio-preloader"]', { state: 'detached', timeout: 45000 });
        }
        await mPage.waitForTimeout(500);

        assert.equal(mErrors.length, 0, `Mobile page errors: ${mErrors.join('; ')}`);

        const mobileOverflow = await mPage.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        assert.equal(mobileOverflow, false, 'Mobile layout must have zero horizontal overflow');

        // Confirm pre-scroll compositor reveal state on mobile below-fold skill group before scrolling
        const mobilePreReveal = await mPage.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const st = skill0 ? getComputedStyle(skill0) : null;
          return {
            revealed: skill0?.getAttribute('data-revealed'),
            opacity: st?.opacity,
            filter: st?.filter,
          };
        });
        assert.equal(mobilePreReveal.revealed, 'false', 'Mobile below-fold block starts unrevealed');
        assert.equal(mobilePreReveal.opacity, '0', 'Mobile below-fold block starts opacity 0');
        assert.equal(
          mobilePreReveal.filter,
          'none',
          `Mobile below-fold block must avoid CSS blur filters, got ${mobilePreReveal.filter}`
        );

        // Confirm sticky header <= 15% vh, active 4px glass blur, character-by-character .char nodes, and cleared GPU willChange
        const mobileMetrics = await mPage.evaluate(async () => {
          await document.fonts.ready;
          const htmlFont = parseFloat(getComputedStyle(document.documentElement).fontSize);
          const h1El = document.querySelector('#hero h1');
          const h1Font = h1El ? parseFloat(getComputedStyle(h1El).fontSize) : 0;
          const heroChars = document.querySelectorAll('#hero h1 .char');
          const firstCharWillChange = heroChars[0]
            ? getComputedStyle(heroChars[0]).willChange
            : 'auto';
          const headerEl = document.querySelector('[data-testid="top-header"]');
          const headerRect = headerEl ? headerEl.getBoundingClientRect() : { height: 999 };
          const headerBlur = headerEl ? getComputedStyle(headerEl).backdropFilter : 'none';
          const quickNavEl = document.querySelector('[data-testid="mobile-quick-nav"]');
          const quickNavRect = quickNavEl ? quickNavEl.getBoundingClientRect() : { width: 0, height: 0 };
          const pkgCard = document.querySelector('#packages .rounded-xl');
          const pkgBlur = pkgCard ? getComputedStyle(pkgCard).backdropFilter : 'none';
          return {
            htmlFont,
            h1Font,
            heroCharCount: heroChars.length,
            firstCharWillChange,
            headerHeight: headerRect.height,
            headerBlur,
            quickNavWidth: quickNavRect.width,
            quickNavHeight: quickNavRect.height,
            pkgBlur,
          };
        });
        assert.ok(
          mobileMetrics.htmlFont <= 15.2,
          `Mobile root html fontSize must scale compactly (<=15.2px), got ${mobileMetrics.htmlFont}`
        );
        assert.ok(
          mobileMetrics.h1Font > 24 && mobileMetrics.h1Font <= 42,
          `Mobile Hero H1 fontSize must stay readable & compact (<=42px), got ${mobileMetrics.h1Font}`
        );
        assert.ok(
          mobileMetrics.heroCharCount >= 8 && mobileMetrics.firstCharWillChange === 'auto',
          `Mobile KineticHeading must render char-by-char .char nodes and clear GPU willChange after reveal, got ${JSON.stringify(mobileMetrics)}`
        );
        assert.ok(
          mobileMetrics.headerHeight <= 126,
          `Mobile sticky header must stay <=15% viewport (<=126px), got ${mobileMetrics.headerHeight}`
        );
        assert.ok(
          mobileMetrics.quickNavWidth >= 300 && mobileMetrics.quickNavHeight >= 20,
          `Mobile horizontal quick nav must be visible, got ${JSON.stringify(mobileMetrics)}`
        );
        assert.ok(
          mobileMetrics.headerBlur.includes('blur') && mobileMetrics.pkgBlur === 'none',
          `Mobile header must keep blur while scrolling cards skip backdrop-blur over WebGL, got header=${mobileMetrics.headerBlur}, pkg=${mobileMetrics.pkgBlur}`
        );

        // Confirm Mobile Hero renders active 3D WebGL canvas directly with zero manual toggle button
        await mPage.waitForSelector('[data-testid="hero-earth-canvas"] canvas', { timeout: 10000 });
        const mobileCanvasBox = await mPage.locator('[data-testid="hero-earth-canvas"] canvas').first().boundingBox();
        assert.ok(
          mobileCanvasBox && mobileCanvasBox.width >= 200 && mobileCanvasBox.height >= 80,
          `Mobile Hero must render active WebGL canvas by default, got ${JSON.stringify(mobileCanvasBox)}`
        );
        assert.equal(
          await mPage.locator('[data-testid="toggle-3d-showcase-btn"]').count(),
          0,
          'Mobile must not render manual 3D toggle button'
        );
        const mobileHeaderText = (await mPage.locator('[data-testid="top-header"]').innerText()).toLowerCase();
        assert.ok(
          !mobileHeaderText.includes('quản trị') && !mobileHeaderText.includes('admin'),
          `Mobile header must not show visible Admin button, got: ${mobileHeaderText}`
        );

        // Combined Mobile FPS benchmark: Lenis + ScrollTrigger + Compositor Reveals + Char Reveals + 3D Earth
        const scrollPacingMobile = await mPage.evaluate(async () => {
          const deltas = [];
          const start = performance.now();
          let last = start;
          let rafHandle = 0;
          const loop = (now) => {
            deltas.push(now - last);
            last = now;
            rafHandle = requestAnimationFrame(loop);
          };
          rafHandle = requestAnimationFrame(loop);
          for (let y = 0; y <= 3000; y += 300) {
            window.scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 110));
          }
          cancelAnimationFrame(rafHandle);
          const totalMs = Math.max(performance.now() - start, 1);
          const avgFps = Math.round((deltas.length / totalMs) * 1000);
          const jankFrames = deltas.filter((d) => d > 250).length;
          return {
            frames: deltas.length,
            avgFps,
            maxDelta: Math.round(Math.max(...deltas, 0)),
            jankFrames,
          };
        });
        assert.ok(
          scrollPacingMobile.frames >= 4 && scrollPacingMobile.maxDelta <= 1800,
          `Mobile combined scroll FPS pacing or jank ceiling out of bounds: ${JSON.stringify(scrollPacingMobile)}`
        );

        // Verify Mobile skill block resolves to opacity 1 after scrolling into view
        await mPage.locator('[data-testid="skill-group-0"]').scrollIntoViewIfNeeded();
        await mPage.waitForFunction(() => {
          const el = document.querySelector('[data-testid="skill-group-0"]');
          return el && getComputedStyle(el).opacity === '1';
        }, null, { timeout: 2500 });
        const mobilePostReveal = await mPage.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const st = skill0 ? getComputedStyle(skill0) : null;
          return {
            revealed: skill0?.getAttribute('data-revealed'),
            opacity: st?.opacity,
          };
        });
        assert.equal(mobilePostReveal.revealed, 'true', 'Mobile skill block must reveal in viewport');
        assert.equal(mobilePostReveal.opacity, '1', `Mobile post-scroll opacity must reach 1, got ${mobilePostReveal.opacity}`);

        // Return to top, then click mobile horizontal quick-nav link -> jumps smoothly down to Comparison Lab
        await mPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await mPage.waitForTimeout(150);
        await mPage.locator('[data-testid="mobile-quick-nav"] a[href="#comparison-lab"]').click();
        await mPage.waitForFunction(() => window.scrollY > 1000, null, { timeout: 5000 });
        const jumpedScrollY = await mPage.evaluate(() => window.scrollY);
        assert.ok(
          jumpedScrollY > 1000,
          `Mobile quick-nav click must scroll down page, got scrollY=${jumpedScrollY}`
        );

        // Confirm clicking project opens 390 x 844 edge-to-edge full screen on mobile
        await mPage.locator('#project-card-duc-english').scrollIntoViewIfNeeded();
        await mPage.locator('#project-card-duc-english').click();
        await mPage.waitForSelector('[data-testid="project-live-viewport"]', { timeout: 8000 });
        const mDrawerBox = await mPage.locator('[data-testid="project-live-viewport"]').boundingBox();
        assert.ok(
          mDrawerBox && mDrawerBox.width >= 388 && mDrawerBox.height >= 842,
          `Mobile project live viewport must fill 390x844 edge-to-edge, got ${JSON.stringify(mDrawerBox)}`
        );
        await mPage.locator('[data-testid="project-drawer-close-btn"]').click();
        console.log(`INFO: Mobile Scroll FPS Telemetry -> ${JSON.stringify(scrollPacingMobile)}`);
        await mobileCtx.close();
      } finally {
        await browser.close();
        await vite.close();
        await new Promise((resolve) => server.close(resolve));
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
