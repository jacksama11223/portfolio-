// Mutable zero-rerender runtime bridge & GPU budget coordinator for WebGL render loops
const activePauseSources = new Set<string>();
const pauseListeners = new Set<() => void>();

function syncPauseAttribute() {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.gpuBackgroundPaused =
      activePauseSources.size > 0 ? 'true' : 'false';
  }
}

export const scrollBridge = {
  progress: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
  modalPaused: false,
  lastScrollAt: 0,
};

export function setBackgroundGpuPaused(sourceId: string, paused: boolean): void {
  const prevPaused = activePauseSources.size > 0;
  if (paused) {
    activePauseSources.add(sourceId);
  } else {
    activePauseSources.delete(sourceId);
  }
  const nextPaused = activePauseSources.size > 0;
  scrollBridge.modalPaused = nextPaused;
  syncPauseAttribute();
  if (prevPaused !== nextPaused) {
    pauseListeners.forEach((listener) => listener());
  }
}

export function subscribeGpuPauseChange(listener: () => void): () => void {
  pauseListeners.add(listener);
  return () => {
    pauseListeners.delete(listener);
  };
}

const heroRevealListeners = new Set<() => void>();
let heroRevealTriggered = false;

export function triggerHeroEarthReveal(): void {
  if (heroRevealTriggered) return;
  heroRevealTriggered = true;
  heroRevealListeners.forEach((listener) => listener());
}

export function subscribeHeroEarthReveal(listener: () => void): () => void {
  heroRevealListeners.add(listener);
  return () => {
    heroRevealListeners.delete(listener);
  };
}

export function markScrollActivity(velocity: number, progress: number): void {
  scrollBridge.velocity = velocity;
  scrollBridge.progress = progress;
  if (Math.abs(velocity) > 0.05) {
    scrollBridge.lastScrollAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
  }
}

let lastNativeScrollY = 0;
export function markNativeScrollPulse(currentScrollY: number): void {
  const delta = Math.abs(currentScrollY - lastNativeScrollY);
  lastNativeScrollY = currentScrollY;
  if (delta >= 40) {
    scrollBridge.lastScrollAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (Math.abs(scrollBridge.velocity) < 3.5) {
      scrollBridge.velocity = Math.min(12, delta / 24);
    }
  }
}

export function isFastScrollingNow(threshold = 3.2): boolean {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return Math.abs(scrollBridge.velocity) > threshold && now - scrollBridge.lastScrollAt < 220;
}

export const shaderConfig = {
  rippleStrength: 1.0,
  rgbShift: 1.0,
  grainAlpha: 0.024,
  waveSpeed: 1.0,
  asciiDensity: 46,
};
