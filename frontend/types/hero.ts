// types/hero.ts
export interface ResponsiveImages {
  desktop: string;
  tablet?: string;
  mobile: string;
}

export interface CarouselImage {
  _id: string;
  title: string;
  description?: string;
  imageUrl: string; // Fallback for backward compatibility
  responsiveImages?: ResponsiveImages;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CarouselStats {
  total: number;
  active: number;
  inactive: number;
  withResponsiveImages: number;
  responsivePercentage: number;
}

export type DeviceType = "mobile" | "tablet" | "desktop";

export interface HeroError {
  type: "network" | "data" | "unknown";
  message: string;
  retryable: boolean;
  timestamp: number;
}

export interface CarouselConfig {
  autoPlayInterval: number;
  transitionDuration: number;
  imageQuality: number;
  preloadCount: number;
  maxRetries: number;
}

export interface FeatureItem {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  color: string;
}

export interface ImageLoadStatus {
  loading: boolean;
  loaded: boolean;
  error: boolean;
  timestamp: number;
}

export interface CarouselControls {
  isPlaying: boolean;
  currentSlide: number;
  totalSlides: number;
  canGoNext: boolean;
  canGoPrevious: boolean;
}

export interface ResponsiveBreakpoints {
  mobile: number;
  tablet: number;
}

export interface HeroSectionProps {
  className?: string;
  autoPlay?: boolean;
  showControls?: boolean;
  showIndicators?: boolean;
  enableKeyboard?: boolean;
  pauseOnHover?: boolean;
  config?: Partial<CarouselConfig>;
}

// API Response Types
export interface CarouselApiResponse {
  success: boolean;
  carouselImages: CarouselImage[];
  total: number;
  message?: string;
}

export interface CarouselStatsResponse {
  success: boolean;
  stats: CarouselStats;
}

// Event Types
export interface CarouselChangeEvent {
  previousSlide: number;
  currentSlide: number;
  totalSlides: number;
  direction: "next" | "previous";
}

export interface ImageLoadEvent {
  imageId: string;
  success: boolean;
  loadTime?: number;
}

// Hook Types
export interface UseCarouselOptions {
  autoPlay?: boolean;
  interval?: number;
  pauseOnHover?: boolean;
  enableKeyboard?: boolean;
}

export interface UseCarouselReturn {
  currentSlide: number;
  isPlaying: boolean;
  goToSlide: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;
  togglePlayPause: () => void;
  setIsPlaying: (playing: boolean) => void;
}

export interface UseResponsiveImageReturn {
  currentImageUrl: string;
  isLoaded: boolean;
  isLoading: boolean;
  hasError: boolean;
  retry: () => void;
}

// Performance Types
export interface PerformanceMetrics {
  imageLoadTime: number;
  transitionTime: number;
  totalRenderTime: number;
  memoryUsage?: number;
}

export interface OptimizationSettings {
  lazyLoad: boolean;
  preloadCount: number;
  imageQuality: number;
  enableWebP: boolean;
  maxConcurrentLoads: number;
}
