// Mutable high-frequency scroll & pointer bridge so Three.js render loops never trigger React re-renders
export const scrollBridge = {
  progress: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
};
