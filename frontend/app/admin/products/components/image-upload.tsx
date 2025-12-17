"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import Image from "next/image";
import { X, Upload, ImageIcon, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  images: File[];
  existingImages?: string[];
  onImagesChange: (images: File[]) => void;
  onExistingImagesChange?: (images: string[]) => void;
  maxImages?: number;
  isRequired?: boolean;
  disabled?: boolean;
}

interface UploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
}

export function ImprovedImageUpload({
  images,
  existingImages = [],
  onImagesChange,
  onExistingImagesChange,
  maxImages = 5,
  isRequired = false,
  disabled = false,
}: ImageUploadProps) {
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    error: null,
  });

  const totalImages = images.length + existingImages.length;
  const canUploadMore = totalImages < maxImages;

  // Validate file before upload
  const validateFile = (file: File): string | null => {
    // Check file type
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      return "Please upload only JPG, PNG, WEBP, or GIF images";
    }

    // Check file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return "File size must be less than 5MB";
    }

    // Check for empty file
    if (file.size === 0) {
      return "File is empty. Please select a valid image file.";
    }

    return null;
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[], rejectedFiles: any[]) => {
      setUploadState({ isUploading: true, progress: 0, error: null });

      try {
        // Handle rejected files
        if (rejectedFiles.length > 0) {
          const firstRejection = rejectedFiles[0];
          const errorMessage =
            firstRejection.errors?.[0]?.message || "File validation failed";
          throw new Error(errorMessage);
        }

        // Validate each file
        const validFiles: File[] = [];
        for (const file of acceptedFiles) {
          console.log(
            `Validating file: ${file.name}, size: ${file.size}, type: ${file.type}`
          );

          const error = validateFile(file);
          if (error) {
            throw new Error(`${file.name}: ${error}`);
          }
          validFiles.push(file);
        }

        // Check if adding files would exceed limit
        const remainingSlots = maxImages - totalImages;
        const newImagesCount = Math.min(validFiles.length, remainingSlots);
        const filesToAdd = validFiles.slice(0, newImagesCount);

        console.log(
          `Adding ${filesToAdd.length} files:`,
          filesToAdd.map((f) => `${f.name} (${f.size} bytes)`)
        );

        // Simulate upload progress
        for (let i = 0; i <= 100; i += 20) {
          setUploadState((prev) => ({ ...prev, progress: i }));
          await new Promise((resolve) => setTimeout(resolve, 50));
        }

        // Add new images to existing ones
        const updatedImages = [...images, ...filesToAdd];
        onImagesChange(updatedImages);

        setUploadState({ isUploading: false, progress: 100, error: null });

        // Show warning if some files were skipped
        if (validFiles.length > newImagesCount) {
          setUploadState((prev) => ({
            ...prev,
            error: `Only ${newImagesCount} of ${validFiles.length} files were added due to the ${maxImages} image limit`,
          }));
        }
      } catch (error) {
        console.error("Image upload validation error:", error);
        setUploadState({
          isUploading: false,
          progress: 0,
          error: error instanceof Error ? error.message : "Upload failed",
        });
      }
    },
    [images, existingImages, maxImages, totalImages, onImagesChange]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } =
    useDropzone({
      onDrop,
      accept: {
        "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp"],
      },
      maxFiles: maxImages - totalImages,
      disabled: disabled || !canUploadMore || uploadState.isUploading,
      maxSize: 5 * 1024 * 1024, // 5MB
      multiple: true,
    });

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
    setUploadState((prev) => ({ ...prev, error: null }));
  };

  const removeExistingImage = (index: number) => {
    if (onExistingImagesChange) {
      const newImages = existingImages.filter((_, i) => i !== index);
      onExistingImagesChange(newImages);
      setUploadState((prev) => ({ ...prev, error: null }));
    }
  };

  // Validation message for required field
  const getValidationMessage = () => {
    if (isRequired && totalImages === 0) {
      return "At least one image is required";
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {/* Error Alert */}
      {uploadState.error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{uploadState.error}</AlertDescription>
        </Alert>
      )}

      {/* Validation Error */}
      {getValidationMessage() && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{getValidationMessage()}</AlertDescription>
        </Alert>
      )}

      {/* Upload Progress */}
      {uploadState.isUploading && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Processing images...
          </div>
          <Progress value={uploadState.progress} className="h-2" />
        </div>
      )}

      {/* Image Preview Grid */}
      {totalImages > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">
              Product Images ({totalImages}/{maxImages})
            </h4>
            {totalImages > 1 && (
              <p className="text-xs text-muted-foreground">
                First image will be the main product image
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {/* Existing Images */}
            {existingImages.map((url, index) => (
              <div
                key={`existing-${index}`}
                className="relative group aspect-square"
              >
                <div className="relative h-full w-full rounded-lg overflow-hidden border bg-muted">
                  <Image
                    src={url}
                    alt={`Product image ${index + 1}`}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                  />

                  {/* Main image indicator */}
                  {index === 0 && (
                    <div className="absolute top-2 left-2 z-10">
                      <span className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs px-3 py-1 rounded-full font-medium shadow-lg">
                        Main
                      </span>
                    </div>
                  )}

                  {/* Remove button */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => removeExistingImage(index)}
                      disabled={disabled}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {/* New Images */}
            {images.map((file, index) => {
              const imageUrl = URL.createObjectURL(file);
              return (
                <div
                  key={`new-${index}-${file.name}`}
                  className="relative group aspect-square"
                >
                  <div className="relative h-full w-full rounded-lg overflow-hidden border bg-muted">
                    <Image
                      src={imageUrl}
                      alt={`New product image ${index + 1}`}
                      fill
                      className="object-cover transition-transform group-hover:scale-105"
                      sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                      onLoad={() => {
                        // Clean up the object URL when image is loaded
                        URL.revokeObjectURL(imageUrl);
                      }}
                    />

                    {/* New image indicator */}
                    <div className="absolute top-2 left-2 z-10">
                      <span className="bg-gradient-to-r from-green-500 to-emerald-600 text-white text-xs px-3 py-1 rounded-full font-medium shadow-lg">
                        New
                      </span>
                    </div>

                    {/* Main image indicator for new images */}
                    {existingImages.length === 0 && index === 0 && (
                      <div className="absolute top-2 right-2 z-10">
                        <span className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs px-3 py-1 rounded-full font-medium shadow-lg">
                          Main
                        </span>
                      </div>
                    )}

                    {/* File info */}
                    <div className="absolute bottom-2 left-2 right-2 z-10">
                      <div className="bg-black/60 text-white text-xs px-2 py-1 rounded truncate">
                        {file.name}
                      </div>
                    </div>

                    {/* Remove button */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center">
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => removeImage(index)}
                        disabled={disabled}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Upload Area */}
      {canUploadMore && !uploadState.isUploading && (
        <div
          {...getRootProps()}
          className={cn(
            "relative rounded-xl border-2 border-dashed p-10 text-center transition-all duration-300 cursor-pointer",
            isDragActive && !isDragReject
              ? "border-primary bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 scale-[1.02] shadow-lg"
              : "border-muted-foreground/25 hover:border-primary/50 hover:bg-gradient-to-br hover:from-blue-50/50 hover:to-purple-50/50 dark:hover:from-blue-950/10 dark:hover:to-purple-950/10",
            isDragReject && "border-red-400 bg-red-50 dark:bg-red-950/20",
            disabled && "opacity-50 cursor-not-allowed pointer-events-none"
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center justify-center gap-4">
            <div
              className={cn(
                "rounded-full p-5 transition-all duration-300",
                isDragActive && !isDragReject
                  ? "bg-gradient-to-br from-blue-600 to-purple-600 text-white scale-110 shadow-xl"
                  : "bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950"
              )}
            >
              {isDragActive ? (
                <Upload className="h-10 w-10" />
              ) : (
                <ImageIcon className="h-10 w-10 text-blue-600 dark:text-blue-400" />
              )}
            </div>

            <div className="space-y-2">
              <p className="text-lg font-semibold">
                {isDragActive
                  ? isDragReject
                    ? "❌ Invalid file type"
                    : "📥 Drop images here"
                  : "📸 Click to upload or drag and drop"}
              </p>
              <p className="text-sm text-muted-foreground">
                PNG, JPG, JPEG, GIF or WEBP files (max 5MB each)
              </p>
              <p className="text-xs text-muted-foreground bg-blue-50 dark:bg-blue-950/20 px-3 py-1 rounded-full inline-block">
                {totalImages > 0
                  ? `${maxImages - totalImages} more images can be added`
                  : `Maximum ${maxImages} images allowed`}
              </p>
            </div>

            {totalImages === 0 && isRequired && (
              <div className="flex items-center gap-1 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                <span>At least one image is required</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload limit reached message */}
      {!canUploadMore && (
        <div className="text-center p-8 border-2 border-dashed rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
          <div className="p-4 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-full w-fit mx-auto mb-3">
            <ImageIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-sm font-semibold text-foreground mb-1">
            Maximum images reached ({maxImages})
          </p>
          <p className="text-xs text-muted-foreground">
            Remove an image to add a new one
          </p>
        </div>
      )}

      {/* Debug Info - Remove in production */}
      {process.env.NODE_ENV === "development" && images.length > 0 && (
        <div className="text-xs text-muted-foreground p-2 bg-muted rounded">
          <p>Debug: {images.length} files selected</p>
          {images.map((file, index) => (
            <p key={index}>
              {index + 1}. {file.name} ({(file.size / 1024).toFixed(1)} KB,{" "}
              {file.type})
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
