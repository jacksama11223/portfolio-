export type Locale = 'vi' | 'en';
export type PerformanceMode = 'auto' | 'full' | 'lite';
export type ComparisonViewMode = 'split' | 'side-by-side';
export type GlobeEngineMode = 'three-r3f' | 'react-globe';

export interface GlobeHub {
  id: string;
  nameVi: string;
  nameEn: string;
  city: string;
  lat: number;
  lng: number;
  isOrigin?: boolean;
  projectId: string;
  testimonialIndex: number;
  summaryVi: string;
  summaryEn: string;
}

export interface GlobeArc {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: [string, string];
  label: string;
}

export interface PortfolioProject {
  id: string;
  slug: string;
  titleVi: string;
  titleEn: string;
  categoryVi: string;
  categoryEn: string;
  clientName: string;
  year: string;
  coverImage: string;
  sandboxKey: string;
  liveUrl?: string;
  techStack: string[];
  challengeVi: string;
  challengeEn: string;
  processVi: string;
  processEn: string;
  resultVi: string;
  resultEn: string;
  lighthouseScore: number;
  loadTimeSec: string;
  fpsTarget: number;
  deliveryDays: number;
  orderIndex: number;
  fromFirestore?: boolean;
}

export interface AnnotationPin {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  titleVi: string;
  titleEn: string;
  detailVi: string;
  detailEn: string;
}

export interface ComparisonPair {
  id: string;
  slug: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  summaryEn: string;
  desktopImage: string;
  tabletImage?: string;
  mobileImage?: string;
  sandboxKey: string;
  liveUrl?: string;
  fidelityPercent: string;
  turnaroundDays: number;
  pins: AnnotationPin[];
  orderIndex: number;
  fromFirestore?: boolean;
}

export interface ClientInquiry {
  id: string;
  clientName: string;
  contactChannel: 'email' | 'zalo' | 'telegram';
  contactValue: string;
  referenceUrl?: string;
  mockupPreview?: string;
  budgetTier: string;
  preferredCallSlot?: string;
  notes: string;
  status: 'new' | 'contacted' | 'booked' | 'archived';
  createdAtLabel?: string;
}

export interface PrefilledQuoteData {
  referenceUrl?: string;
  mockupPreview?: string;
  projectTitle?: string;
  notes?: string;
  budgetTier?: string;
}
