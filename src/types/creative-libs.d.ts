/// <reference types="vite/client" />

declare module '*.glsl?raw' {
  const content: string;
  export default content;
}

declare module 'curtainsjs' {
  export const Curtains: any;
  export const Plane: any;
  export const Vec2: any;
  export const Vec3: any;
  const curtainsDefault: any;
  export default curtainsDefault;
}

declare module 'troika-three-text' {
  export const Text: any;
  export const preloadFont: any;
}

declare module '@barba/core' {
  const barba: any;
  export default barba;
}

declare module '@tsparticles/react' {
  import type { ComponentType } from 'react';
  export const Particles: ComponentType<any>;
  export const ParticlesProvider: ComponentType<any>;
  export const useParticlesProvider: () => any;
  export default Particles;
}

declare module 'rellax' {
  const Rellax: any;
  export default Rellax;
}
