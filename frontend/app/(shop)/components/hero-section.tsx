"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  ShoppingBag,
  Truck,
  Shield,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

// Types for responsive carousel images
interface ResponsiveImages {
  desktop: string;
  tablet?: string;
  mobile: string;
}

interface CarouselImage {
  _id: string;
  title: string;
  description?: string;
  imageUrl: string; // Fallback for backward compatibility
  responsiveImages?: ResponsiveImages;
  isActive: boolean;
  order: number;
}

import { api } from "@/lib/api";
import { AnimatePresence, motion } from "framer-motion";

export function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [carouselImages, setCarouselImages] = useState<CarouselImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState<{ [key: string]: boolean }>(
    {}
  );
  const [deviceType, setDeviceType] = useState<"desktop" | "tablet" | "mobile">(
    "desktop"
  );

  // Detect device type based on screen size with debouncing for performance
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const updateDeviceType = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const width = window.innerWidth;
        if (width < 640) {
          setDeviceType("mobile");
        } else if (width < 1024) {
          setDeviceType("tablet");
        } else {
          setDeviceType("desktop");
        }
      }, 150); // Debounce resize event
    };

    updateDeviceType();
    window.addEventListener("resize", updateDeviceType);
    return () => {
      window.removeEventListener("resize", updateDeviceType);
      clearTimeout(timeoutId);
    };
  }, []);

  // Get the appropriate image URL based on device type and available images
  const getResponsiveImageUrl = useCallback(
    (image: CarouselImage): string => {
      if (!image.responsiveImages) {
        return image.imageUrl; // Fallback to original imageUrl
      }

      switch (deviceType) {
        case "mobile":
          return (
            image.responsiveImages.mobile ||
            image.responsiveImages.desktop ||
            image.imageUrl
          );
        case "tablet":
          return (
            image.responsiveImages.tablet ||
            image.responsiveImages.desktop ||
            image.imageUrl
          );
        case "desktop":
        default:
          return image.responsiveImages.desktop || image.imageUrl;
      }
    },
    [deviceType]
  );

  // Auto-play functionality
  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % carouselImages.length);
  }, [carouselImages.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide(
      (prev) => (prev - 1 + carouselImages.length) % carouselImages.length
    );
  }, [carouselImages.length]);

  useEffect(() => {
    if (!isPlaying || carouselImages.length <= 1) return;

    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [isPlaying, nextSlide, carouselImages.length]);

  // Fetch carousel images from API
  useEffect(() => {
    const fetchCarouselImages = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await api.get("/carousel?activeOnly=true");

        if (response.data.success && response.data.carouselImages) {
          const images = response.data.carouselImages;
          setCarouselImages(images);

          if (images.length > 0) {
            setCurrentSlide(0); // Reset to first slide
          }
        } else {
          setError("No carousel images found");
        }
      } catch (error: any) {
        console.error("Error fetching carousel images:", error);
        setError(
          error.response?.data?.message || "Failed to load carousel images"
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchCarouselImages();
  }, []);

  // Preload images for better performance
  useEffect(() => {
    carouselImages.forEach((image) => {
      const imageUrl = getResponsiveImageUrl(image);
      const img = new window.Image();
      img.src = imageUrl;
    });
  }, [carouselImages, getResponsiveImageUrl]);

  // Keyboard navigation with accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        prevSlide();
      } else if (e.key === "ArrowRight") {
        nextSlide();
      } else if (e.key === " ") {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide, isPlaying]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleImageLoad = (imageId: string) => {
    setImageLoaded((prev) => ({ ...prev, [imageId]: true }));
  };

  const handleImageError = (imageId: string) => {
    console.error(`Failed to load image: ${imageId}`);
  };

  // Show loading state
  if (isLoading) {
    return (
      <section className="relative h-[40vh] sm:h-[50vh] md:h-[60vh] lg:h-[70vh] xl:h-[80vh] bg-gray-100">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex space-x-2">
            <span className="w-3 h-3 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></span>
            <span className="w-3 h-3 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></span>
            <span className="w-3 h-3 bg-primary rounded-full animate-bounce"></span>
          </div>
        </div>
      </section>
    );
  }

  // Show error state or fallback content
  if (error || carouselImages.length === 0) {
    return (
      <section className="relative h-[40vh] sm:h-[50vh] md:h-[60vh] lg:h-[70vh] xl:h-[80vh] bg-gradient-to-r from-gray-900 to-gray-700">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white px-4">
            <ShoppingBag className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 opacity-50" />
            <h2 className="text-xl sm:text-2xl md:text-4xl font-bold mb-2">
              Welcome to Our Store
            </h2>
            <p className="text-sm sm:text-base md:text-lg mb-6 md:mb-8 text-gray-300 max-w-md mx-auto">
              Discover amazing products and exclusive deals tailored just for
              you
            </p>
            <Link href="/shop">
              <Button
                size="lg"
                className="group bg-white text-black hover:bg-gray-100 w-full sm:w-auto"
              >
                Start Shopping
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Section */}
        <div className="absolute bottom-4 sm:bottom-8 left-0 right-0">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 bg-black/20 backdrop-blur-sm rounded-lg p-4 sm:p-6">
              <div className="flex items-center space-x-4 text-white">
                <div className="p-2 sm:p-3 bg-white/10 rounded-full">
                  <Truck className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base">
                    Free Shipping
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-300">
                    On orders over $50
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4 text-white">
                <div className="p-2 sm:p-3 bg-white/10 rounded-full">
                  <Shield className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base">
                    Secure Payment
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-300">
                    100% secure transactions
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4 text-white">
                <div className="p-2 sm:p-3 bg-white/10 rounded-full">
                  <ShoppingBag className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base">
                    Easy Returns
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-300">
                    30-day return policy
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const currentImage = carouselImages[currentSlide];
  const currentImageUrl = getResponsiveImageUrl(currentImage);

  return (
    <>
      {/* Hero Carousel */}
      <section className="relative h-[40vh] sm:h-[50vh] md:h-[60vh] lg:h-[70vh] xl:h-[80vh] overflow-hidden bg-gray-900">
        {/* Main Image with AnimatePresence for smooth transitions */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentSlide}-${deviceType}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <Image
              src={currentImageUrl}
              alt={currentImage.title}
              fill
              className="object-cover object-top" // Added object-top to prioritize top content in display
              priority={currentSlide === 0}
              loading={currentSlide === 0 ? "eager" : "lazy"}
              onLoad={() =>
                handleImageLoad(`${currentImage._id}-${deviceType}`)
              }
              onError={() =>
                handleImageError(`${currentImage._id}-${deviceType}`)
              }
              sizes="100vw"
              quality={90}
            />
            {!imageLoaded[`${currentImage._id}-${deviceType}`] && (
              <div className="absolute inset-0 bg-gray-300 flex items-center justify-center">
                <div className="flex space-x-2">
                  <span className="w-3 h-3 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-3 h-3 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-3 h-3 bg-gray-500 rounded-full animate-bounce"></span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Gradient Overlay 
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />

        {/* Content with motion for professional entrance 
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="max-w-xl sm:max-w-2xl lg:max-w-3xl text-white"
            >
              <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-3 sm:mb-4 md:mb-6 leading-tight tracking-tight">
                {currentImage?.title || "Welcome to Our Store"}
              </h1>

              {currentImage?.description && (
                <p className="text-sm sm:text-base md:text-lg lg:text-xl mb-6 md:mb-8 text-gray-200 leading-relaxed max-w-lg sm:max-w-xl lg:max-w-2xl">
                  {currentImage.description}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Link href="/shop">
                  <Button
                    size="lg"
                    className="group bg-white text-black hover:bg-gray-100 transform hover:scale-105 transition-all duration-300 w-full sm:w-auto text-sm sm:text-base"
                  >
                    Shop Now
                    <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/categories">
                  <Button
                    size="lg"
                    variant="outline"
                    className="bg-white/10 backdrop-blur-sm hover:bg-white/20 border-white/30 text-white hover:text-white transform hover:scale-105 transition-all duration-300 w-full sm:w-auto text-sm sm:text-base"
                  >
                    Browse Categories
                  </Button>
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        */}
        {/* Navigation Controls */}
        {carouselImages.length > 1 && (
          <>
            {/* Previous/Next Buttons */}
            <button
              onClick={prevSlide}
              className="absolute left-2 sm:left-4 md:left-8 top-1/2 transform -translate-y-1/2 p-2 sm:p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full text-white transition-all duration-300 hover:scale-110 z-10"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6" />
            </button>

            <button
              onClick={nextSlide}
              className="absolute right-2 sm:right-4 md:right-8 top-1/2 transform -translate-y-1/2 p-2 sm:p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full text-white transition-all duration-300 hover:scale-110 z-10"
              aria-label="Next slide"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6" />
            </button>

            {/* Dots Indicator */}
            <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10">
              {carouselImages.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 rounded-full transition-all duration-300 ${
                    index === currentSlide
                      ? "bg-white scale-125"
                      : "bg-white/50 hover:bg-white/70"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>

            {/* Play/Pause Button */}
            <button
              onClick={togglePlayPause}
              className="absolute bottom-4 sm:bottom-6 md:bottom-8 right-4 sm:right-6 md:right-8 p-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full text-white transition-all duration-300 hover:scale-110 z-10"
              aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
            >
              {isPlaying ? (
                <Pause className="h-3 w-3 sm:h-4 sm:w-4" />
              ) : (
                <Play className="h-3 w-3 sm:h-4 sm:w-4" />
              )}
            </button>
          </>
        )}

        {/* Progress Bar */}
        {carouselImages.length > 1 && isPlaying && (
          <div className="absolute bottom-0 left-0 w-full h-1 bg-white/20">
            <motion.div
              className="h-full bg-white"
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 5, ease: "linear" }}
            />
          </div>
        )}
      </section>
    </>
  );
}
