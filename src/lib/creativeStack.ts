// Verified imports & categorized registry for the 50-library creative portfolio stack

// 1. 3D Core, WebGL & React 3D Ecosystem
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as R3F from '@react-three/fiber';
import * as Drei from '@react-three/drei';
import * as R3FPostprocessing from '@react-three/postprocessing';
import * as Postprocessing from 'postprocessing';
import * as maathEasing from 'maath/easing';
import * as R3FA11y from '@react-three/a11y';
import { create as createZustandStore } from 'zustand';
import { persist as zustandPersist } from 'zustand/middleware';
import * as Koota from 'koota';
import ThreeGlobe from 'three-globe';
import ReactGlobe from 'react-globe.gl';

// 2. Custom Shaders, Distortion, Liquid & Transitions
import * as twgl from 'twgl.js';
import simplexNoise3d from 'glsl-noise/simplex/3d.glsl?raw';
import { Curtains, Plane } from 'curtainsjs';
import * as OGL from 'ogl';
import createREGL from 'regl';
import * as TheatreCore from '@theatre/core';
import TheatreStudio from '@theatre/studio';
import * as UIKit from '@react-three/uikit';
import { Text as TroikaText } from 'troika-three-text';
import * as Leva from 'leva';
import { Perf as R3FPerf } from 'r3f-perf';

// 3. Scroll Animation, Smooth Scroll & Spatial Motion
import Lenis from 'lenis';
import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as MotionReact from 'motion/react';
import Swup from 'swup';
import barba from '@barba/core';
import VanillaTilt from 'vanilla-tilt';
import ReactParallaxTilt from 'react-parallax-tilt';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import Rellax from 'rellax';
import SplitType from 'split-type';
import Splitting from 'splitting';
import Parallax from 'parallax-js';

// 4. Typography, Editorial Layout & Case Study Showcase
import * as RadixUI from 'radix-ui';
import * as SwiperReact from 'swiper/react';
import * as Vaul from 'vaul';
import * as LucideIcons from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as ReactQuery from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';

// 5. Soundscape, Particles, Media & Performance Helpers
import { Howl, Howler } from 'howler';
import * as Tone from 'tone';
import * as TsParticlesEngine from 'tsparticles';
import Particles, { ParticlesProvider, useParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import * as R3FOffscreen from '@react-three/offscreen';
import { useInView } from 'react-intersection-observer';
import localforage from 'localforage';
import * as Hamo from '@darkroom.engineering/hamo';

export const CREATIVE_STACK_MODULES = {
  core3D: {
    THREE,
    EffectComposer,
    GLTFLoader,
    DRACOLoader,
    KTX2Loader,
    RoomEnvironment,
    R3F,
    Drei,
    R3FPostprocessing,
    Postprocessing,
    maathEasing,
    R3FA11y,
    createZustandStore,
    zustandPersist,
    Koota,
    ThreeGlobe,
    ReactGlobe,
  },
  shadersAndFX: {
    twgl,
    simplexNoise3d,
    Curtains,
    Plane,
    OGL,
    createREGL,
    TheatreCore,
    TheatreStudio,
    UIKit,
    TroikaText,
    Leva,
    R3FPerf,
  },
  motionAndScroll: {
    Lenis,
    gsap,
    Observer,
    ScrollTrigger,
    MotionReact,
    Swup,
    barba,
    VanillaTilt,
    ReactParallaxTilt,
    useAutoAnimate,
    Rellax,
    SplitType,
    Splitting,
    Parallax,
  },
  uiAndShowcase: {
    RadixUI,
    SwiperReact,
    Vaul,
    LucideIcons,
    clsx,
    twMerge,
    ReactQuery,
    Toaster,
    toast,
  },
  audioAndPerformance: {
    Howl,
    Howler,
    Tone,
    TsParticlesEngine,
    Particles,
    ParticlesProvider,
    useParticlesProvider,
    loadSlim,
    R3FOffscreen,
    useInView,
    localforage,
    Hamo,
  },
};

export function cn(...inputs: Parameters<typeof clsx>) {
  return twMerge(clsx(inputs));
}
