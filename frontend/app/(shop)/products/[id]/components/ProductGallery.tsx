// app/(shop)/products/[id]/components/ProductGallery.tsx
"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ZoomIn, Expand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const thumbnailsRef = useRef<HTMLDivElement>(null);

  if (!images || images.length === 0) {
    return (
      <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-xl flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
            <Image
              src="/api/placeholder/64/64"
              alt="No image"
              width={32}
              height={32}
              className="opacity-50"
            />
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">
            No images available
          </p>
        </div>
      </div>
    );
  }

  const handlePrevious = () => {
    setSelectedImage((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setSelectedImage((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const scrollThumbnails = (direction: "left" | "right") => {
    if (thumbnailsRef.current) {
      const scrollAmount = 100;
      thumbnailsRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* Main Image Display - Amazon Style */}
      <div className="relative group">
        <div className="aspect-square overflow-hidden bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
          <Image
            src={images[selectedImage]}
            alt={`${productName} - Image ${selectedImage + 1}`}
            width={600}
            height={600}
            className="object-contain w-full h-full p-4 transition-transform duration-300 group-hover:scale-105"
            priority={selectedImage === 0}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
          />

          {/* Zoom Overlay Text */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-white/90 dark:bg-gray-900/90 px-3 py-1.5 rounded text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
              <ZoomIn className="h-3.5 w-3.5" />
              Click to zoom
            </div>
          </div>

          {/* Zoom Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <div className="absolute inset-0 cursor-zoom-in" />
            </DialogTrigger>
            <DialogContent className="max-w-5xl w-full h-[90vh] p-4 bg-black/95">
              <div className="relative w-full h-full flex items-center justify-center">
                <Image
                  src={images[selectedImage]}
                  alt={`${productName} - Enlarged`}
                  width={1200}
                  height={1200}
                  className="object-contain max-w-full max-h-full"
                  sizes="90vw"
                />
                {images.length > 1 && (
                  <>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute left-4 top-1/2 -translate-y-1/2 bg-white hover:bg-gray-100"
                      onClick={handlePrevious}
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute right-4 top-1/2 -translate-y-1/2 bg-white hover:bg-gray-100"
                      onClick={handleNext}
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

      </div>

      {/* Thumbnails - Amazon Style (Vertical on desktop, Horizontal on mobile) */}
      {images.length > 1 && (
        <div className="relative">
          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible scrollbar-hide">
            {images.map((image, index) => (
              <button
                key={index}
                onClick={() => setSelectedImage(index)}
                className={cn(
                  "flex-shrink-0 w-16 h-16 lg:w-20 lg:h-20 overflow-hidden border transition-all duration-200 bg-white dark:bg-gray-900",
                  selectedImage === index
                    ? "border-2 border-primary ring-1 ring-primary/30"
                    : "border border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600"
                )}
              >
                <Image
                  src={image}
                  alt={`${productName} thumbnail ${index + 1}`}
                  width={80}
                  height={80}
                  className="object-contain w-full h-full p-1"
                  sizes="80px"
                />
              </button>
            ))}
          </div>
          
          {/* Image indicator */}
          <div className="lg:hidden text-center mt-2">
            <span className="text-xs text-gray-500">
              {selectedImage + 1} / {images.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
