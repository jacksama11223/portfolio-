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
          backdropSrc.includes('mobileViewport ? 18 : 36'),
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
        await page.waitForSelector('#hero canvas', { timeout: 15000 });
        await page.waitForTimeout(1400);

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

        // Measure scroll rAF responsiveness on desktop cleanly from top down
        const scrollPacingDesktop = await page.evaluate(async () => {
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
            await new Promise((r) => setTimeout(r, 110));
          }
          cancelAnimationFrame(rafHandle);
          const totalMs = Math.max(performance.now() - start, 1);
          const avgFps = Math.round((deltas.length / totalMs) * 1000);
          return { frames: deltas.length, avgFps, maxDelta: Math.round(Math.max(...deltas, 0)) };
        });
        assert.ok(
          scrollPacingDesktop.frames >= 5,
          `Desktop scroll frames too low: ${JSON.stringify(scrollPacingDesktop)}`
        );

        // Return to top, reload clean for deterministic pre-scroll -> post-scroll blur-to-clear probe
        await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector('#hero', { timeout: 15000 });
        await page.waitForTimeout(700);

        // 1. Confirm brand isolation (zero external personal brand strings) + library DOM mounts
        const initialDesktopProbe = await page.evaluate(() => {
          const bodyText = (document.body.innerText || '').toLowerCase();
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const skill0Style = skill0 ? getComputedStyle(skill0) : null;
          const typedEl = document.querySelector('[data-testid="hero-typed-role"]');
          const splittingWords = document.querySelectorAll('#hero [data-splitting-subtitle="true"] .word');
          const fastMarquee = document.querySelector('[data-testid="fast-marquee-strip"] .rfm-marquee-container');
          const scrambleNodes = document.querySelectorAll('[data-scramble="true"]').length;
          return {
            hasForbiddenBrand: bodyText.includes('phuctoanit'),
            preRevealAttr: skill0?.getAttribute('data-revealed'),
            preOpacity: skill0Style?.opacity,
            preFilter: skill0Style?.filter,
            typedText: typedEl?.textContent || '',
            splittingWordCount: splittingWords.length,
            hasFastMarquee: Boolean(fastMarquee),
            scrambleNodes,
          };
        });
        assert.equal(initialDesktopProbe.hasForbiddenBrand, false, 'Rendered copy must contain zero forbidden brand strings');
        assert.equal(initialDesktopProbe.preRevealAttr, 'false', 'Below-fold skill block must start unrevealed before scroll');
        assert.equal(initialDesktopProbe.preOpacity, '0', `Pre-scroll BlurReveal opacity must be 0, got ${initialDesktopProbe.preOpacity}`);
        assert.ok(
          initialDesktopProbe.preFilter && initialDesktopProbe.preFilter.includes('blur(6px)'),
          `Pre-scroll BlurReveal filter must be blur(6px), got ${initialDesktopProbe.preFilter}`
        );
        assert.ok(initialDesktopProbe.typedText.includes('01.'), 'Hero Typed.js role line must mount cleanly');
        assert.ok(initialDesktopProbe.splittingWordCount >= 4, 'Splitting.js must split Hero subtitle into .word nodes');
        assert.ok(initialDesktopProbe.hasFastMarquee, 'React Fast Marquee container must be mounted');
        assert.ok(initialDesktopProbe.scrambleNodes >= 5, 'ScrambleText must bind to nav/CTAs/stats');

        // 2. Scroll to Process & Skills matrix -> verify opacity transitions 0 -> 1 and blur(6px) -> blur(0px)/none
        await page.locator('[data-testid="skill-group-0"]').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => {
          const el = document.querySelector('[data-testid="skill-group-0"]');
          return el && getComputedStyle(el).opacity === '1';
        }, null, { timeout: 2500 });
        const postRevealProbe = await page.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const st = skill0 ? getComputedStyle(skill0) : null;
          return {
            postRevealAttr: skill0?.getAttribute('data-revealed'),
            postOpacity: st?.opacity,
            postFilter: st?.filter,
          };
        });
        assert.equal(postRevealProbe.postRevealAttr, 'true', 'Skill block must reveal when scrolled into viewport');
        assert.equal(postRevealProbe.postOpacity, '1', `Post-scroll opacity must reach 1, got ${postRevealProbe.postOpacity}`);
        assert.ok(
          postRevealProbe.postFilter === 'none' || postRevealProbe.postFilter === 'blur(0px)',
          `Post-scroll filter must settle to none/blur(0px), got ${postRevealProbe.postFilter}`
        );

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
        await page.waitForSelector('#hero canvas', { timeout: 10000 });
        const heroCanvasBox = await page.locator('#hero canvas').first().boundingBox();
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

        // Verify Recruiter Fast-Track + ATS PDF CV Modal
        await page.locator('[data-testid="open-recruiter-modal-btn"]').click();
        await page.waitForSelector('[data-testid="recruiter-dossier-modal"]', { timeout: 6000 });
        await page.locator('[data-testid="recruiter-tab-cv"]').click();
        await page.waitForSelector('[data-testid="ats-printable-cv"]', { timeout: 4000 });
        const atsText = await page.locator('[data-testid="ats-printable-cv"]').innerText();
        assert.ok(atsText.includes('JackDEV'), 'ATS Printable CV must contain JackDEV identity');
        assert.ok(!atsText.toLowerCase().includes('phuctoanit'), 'ATS Printable CV must contain zero forbidden brand');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="recruiter-dossier-modal"]', { state: 'detached' });

        // Verify Global Command Palette (Ctrl+K / button)
        await page.locator('[data-testid="open-command-palette-btn"]').click();
        await page.waitForSelector('[data-testid="command-palette-modal"]', { timeout: 5000 });
        await page.locator('[data-testid="command-palette-input"]').fill('Figma');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="command-palette-modal"]', { state: 'detached' });

        // Verify Comparison Lab Fullscreen fills 100vw x 100vh & 100% Web sets split to 0%
        await page.locator('[data-testid="fullscreen-toggle-btn"]').scrollIntoViewIfNeeded();
        await page.locator('[data-testid="fullscreen-toggle-btn"]').click();
        await page.waitForSelector('[data-testid="fullscreen-stage-viewport"]', { timeout: 8000 });

        const fsBox = await page.locator('[data-testid="fullscreen-stage-viewport"]').boundingBox();
        assert.ok(fsBox, 'Comparison fullscreen stage boundingBox missing');
        assert.ok(
          fsBox.width >= 1438 && fsBox.height >= 898 && fsBox.x <= 1 && fsBox.y <= 1,
          `Comparison fullscreen stage must fill 1440x900 edge-to-edge, got ${JSON.stringify(fsBox)}`
        );

        await page.locator('[data-testid="fullscreen-100-web-btn"]').click();
        const sliderVal = await page
          .locator('[data-testid="comparison-fullscreen-modal"] [role="slider"]')
          .getAttribute('aria-valuenow');
        assert.equal(sliderVal, '0', '100% Web button must set split slider to 0% overlap');

        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-testid="comparison-fullscreen-modal"]', { state: 'detached' });

        // Verify 3 consecutive clicks on Projects nav link opens Dedicated Admin Workspace (/admin)
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(150);
        const navProjects = page.locator('[data-testid="nav-projects-link"]');
        assert.equal(await navProjects.isVisible(), true, 'Desktop Projects nav link must be visible');
        await navProjects.click({ force: true });
        await navProjects.click({ force: true });
        await navProjects.click({ force: true });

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
        await mPage.waitForTimeout(900);

        assert.equal(mErrors.length, 0, `Mobile page errors: ${mErrors.join('; ')}`);

        const mobileOverflow = await mPage.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        assert.equal(mobileOverflow, false, 'Mobile layout must have zero horizontal overflow');

        // Confirm pre-scroll blur state on mobile below-fold skill group before scrolling
        const mobilePreBlur = await mPage.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const st = skill0 ? getComputedStyle(skill0) : null;
          return {
            revealed: skill0?.getAttribute('data-revealed'),
            opacity: st?.opacity,
            filter: st?.filter,
          };
        });
        assert.equal(mobilePreBlur.revealed, 'false', 'Mobile below-fold block starts unrevealed');
        assert.equal(mobilePreBlur.opacity, '0', 'Mobile below-fold block starts opacity 0');
        assert.ok(
          mobilePreBlur.filter && mobilePreBlur.filter.includes('blur(6px)'),
          `Mobile below-fold block starts blur(6px), got ${mobilePreBlur.filter}`
        );

        // Confirm sticky header <= 15% vh, active 4px glass blur, character-by-character .char nodes, and cleared GPU willChange
        const mobileMetrics = await mPage.evaluate(() => {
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
          mobileMetrics.headerBlur.includes('blur') && mobileMetrics.pkgBlur.includes('blur'),
          `Mobile header & cards must keep active 4px glass blur, got header=${mobileMetrics.headerBlur}, pkg=${mobileMetrics.pkgBlur}`
        );

        // Confirm Mobile Hero renders active 3D WebGL canvas directly with zero manual toggle button
        await mPage.waitForSelector('#hero canvas', { timeout: 10000 });
        const mobileCanvasBox = await mPage.locator('#hero canvas').first().boundingBox();
        assert.ok(
          mobileCanvasBox && mobileCanvasBox.width >= 260 && mobileCanvasBox.height >= 260,
          `Mobile Hero must render active 3D WebGL canvas by default, got ${JSON.stringify(mobileCanvasBox)}`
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

        // Combined Mobile FPS benchmark: Lenis + ScrollTrigger + 4px Blur + Blur-to-Clear + Char Reveals + 3D Earth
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
          return { frames: deltas.length, avgFps, maxDelta: Math.round(Math.max(...deltas, 0)) };
        });
        assert.ok(
          scrollPacingMobile.frames >= 5,
          `Mobile combined blur+chars+scroll FPS pacing too low: ${JSON.stringify(scrollPacingMobile)}`
        );

        // Verify Mobile skill block resolves to opacity 1 and blur(0px)/none after scrolling into view
        await mPage.locator('[data-testid="skill-group-0"]').scrollIntoViewIfNeeded();
        await mPage.waitForFunction(() => {
          const el = document.querySelector('[data-testid="skill-group-0"]');
          return el && getComputedStyle(el).opacity === '1';
        }, null, { timeout: 2500 });
        const mobilePostBlur = await mPage.evaluate(() => {
          const skill0 = document.querySelector('[data-testid="skill-group-0"]');
          const st = skill0 ? getComputedStyle(skill0) : null;
          return {
            revealed: skill0?.getAttribute('data-revealed'),
            opacity: st?.opacity,
            filter: st?.filter,
          };
        });
        assert.equal(mobilePostBlur.revealed, 'true', 'Mobile skill block must reveal in viewport');
        assert.equal(mobilePostBlur.opacity, '1', `Mobile post-scroll opacity must reach 1, got ${mobilePostBlur.opacity}`);
        assert.ok(
          mobilePostBlur.filter === 'none' || mobilePostBlur.filter === 'blur(0px)',
          `Mobile post-scroll filter must settle to none/blur(0px), got ${mobilePostBlur.filter}`
        );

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
