/// <reference types="vite/client" />

declare module '*.glsl?raw' {
  const content: string;
  export default content;
}

declare module 'troika-three-text' {
  export const Text: any;
  export const preloadFont: any;
}

declare module '@tsparticles/react' {
  import type { ComponentType } from 'react';
  export const Particles: ComponentType<any>;
  export const ParticlesProvider: ComponentType<any>;
  export const useParticlesProvider: () => any;
  export default Particles;
}
