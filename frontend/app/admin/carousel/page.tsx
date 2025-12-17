"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Edit,
  Trash2,
  GripVertical,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Monitor,
  Smartphone,
  Tablet,
  Info,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

interface ResponsiveImages {
  desktop: string;
  tablet?: string;
  mobile: string;
}

interface CarouselImage {
  _id: string;
  title: string;
  description?: string;
  imageUrl: string;
  responsiveImages: ResponsiveImages;
  isActive: boolean;
  order: number;
  createdBy: {
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface CarouselStats {
  total: number;
  active: number;
  inactive: number;
  withResponsiveImages: number;
  responsivePercentage: number;
}

interface FormFiles {
  desktop: File | null;
  tablet: File | null;
  mobile: File | null;
}

interface FormPreviews {
  desktop: string | null;
  tablet: string | null;
  mobile: string | null;
}

export default function ResponsiveCarouselManagement() {
  const [carouselImages, setCarouselImages] = useState<CarouselImage[]>([]);
  const [stats, setStats] = useState<CarouselStats>({
    total: 0,
    active: 0,
    inactive: 0,
    withResponsiveImages: 0,
    responsivePercentage: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<CarouselImage | null>(null);
  const [draggedItem, setDraggedItem] = useState<CarouselImage | null>(null);
  const [previewDevice, setPreviewDevice] = useState<
    "desktop" | "tablet" | "mobile"
  >("desktop");
  const [migrating, setMigrating] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    order: "",
  });
  const [selectedFiles, setSelectedFiles] = useState<FormFiles>({
    desktop: null,
    tablet: null,
    mobile: null,
  });
  const [filePreviews, setFilePreviews] = useState<FormPreviews>({
    desktop: null,
    tablet: null,
    mobile: null,
  });
  const [submitting, setSubmitting] = useState(false);

  // Image requirements for different devices
  const imageRequirements = {
    desktop: {
      recommended: "1920x800px",
      minWidth: 1200,
      minHeight: 400,
      maxSize: "10MB",
      description: "High resolution for desktop displays",
    },
    tablet: {
      recommended: "1024x600px",
      minWidth: 768,
      minHeight: 400,
      maxSize: "5MB",
      description:
        "Optimized for tablet screens (optional - will use desktop if not provided)",
    },
    mobile: {
      recommended: "750x600px",
      minWidth: 375,
      minHeight: 300,
      maxSize: "3MB",
      description: "Optimized for mobile screens",
    },
  };

  const fetchCarouselImages = async () => {
    try {
      const response = await api.get("/carousel/admin");
      setCarouselImages(response.data.carouselImages);
    } catch (error) {
      toast.error("Failed to fetch carousel images");
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get("/carousel/stats");
      setStats(response.data.stats);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      await Promise.all([fetchCarouselImages(), fetchStats()]);
      setLoading(false);
    };
    fetchData();
  }, []);

  const validateImageFile = (
    file: File,
    deviceType: keyof typeof imageRequirements
  ): string | null => {
    const requirements = imageRequirements[deviceType];

    // Check file size
    const maxSizeBytes = parseInt(requirements.maxSize) * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `${deviceType} image must be smaller than ${requirements.maxSize}`;
    }

    // Check file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return "Only JPEG, PNG, and WebP formats are allowed";
    }

    return null;
  };

  const createFilePreview = (file: File): string => {
    return URL.createObjectURL(file);
  };

  const cleanupPreviews = () => {
    Object.values(filePreviews).forEach((preview) => {
      if (preview && typeof preview === "string") {
        URL.revokeObjectURL(preview);
      }
    });
  };

  const handleFileChange = (deviceType: keyof FormFiles, file: File | null) => {
    if (file) {
      const error = validateImageFile(file, deviceType);
      if (error) {
        toast.error(error);
        return;
      }

      // Cleanup old preview
      if (filePreviews[deviceType]) {
        URL.revokeObjectURL(filePreviews[deviceType] as string);
      }

      const preview = createFilePreview(file);

      setSelectedFiles((prev) => ({
        ...prev,
        [deviceType]: file,
      }));

      setFilePreviews((prev) => ({
        ...prev,
        [deviceType]: preview,
      }));
    } else {
      // Clean up when file is removed
      if (filePreviews[deviceType]) {
        URL.revokeObjectURL(filePreviews[deviceType] as string);
      }

      setSelectedFiles((prev) => ({
        ...prev,
        [deviceType]: null,
      }));

      setFilePreviews((prev) => ({
        ...prev,
        [deviceType]: null,
      }));
    }
  };

  const removeFile = (deviceType: keyof FormFiles) => {
    handleFileChange(deviceType, null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // if (!formData.title.trim()) {
    //   toast.error("Title is required");
    //   return;
    // }

    // For new images, require desktop and mobile
    if (!editingImage) {
      if (!selectedFiles.desktop) {
        toast.error("Desktop image is required for new carousel items");
        return;
      }
      if (!selectedFiles.mobile) {
        toast.error("Mobile image is required for new carousel items");
        return;
      }
    }

    setSubmitting(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("title", formData.title);

      if (formData.description) {
        formDataToSend.append("description", formData.description);
      }

      if (formData.order) {
        formDataToSend.append("order", formData.order);
      }

      // Append device-specific images
      if (selectedFiles.desktop) {
        formDataToSend.append("desktopImage", selectedFiles.desktop);
      }
      if (selectedFiles.tablet) {
        formDataToSend.append("tabletImage", selectedFiles.tablet);
      }
      if (selectedFiles.mobile) {
        formDataToSend.append("mobileImage", selectedFiles.mobile);
      }

      // Add headers to indicate which images are present
      const headers: any = { "Content-Type": "multipart/form-data" };
      if (selectedFiles.tablet) {
        headers["x-has-tablet-image"] = "true";
      }
      if (selectedFiles.mobile) {
        headers["x-has-mobile-image"] = "true";
      }

      if (editingImage) {
        await api.put(`/carousel/${editingImage._id}`, formDataToSend, {
          headers,
        });
        toast.success("Carousel image updated successfully");
      } else {
        await api.post("/carousel", formDataToSend, { headers });
        toast.success("Responsive carousel image created successfully");
      }

      await Promise.all([fetchCarouselImages(), fetchStats()]);
      closeModal();
    } catch (error: any) {
      console.error("Submission error:", error);
      toast.error(error.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (imageId: string) => {
    try {
      await api.put(`/carousel/${imageId}/toggle`);
      toast.success("Status updated successfully");
      await Promise.all([fetchCarouselImages(), fetchStats()]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = async (imageId: string) => {
    try {
      await api.delete(`/carousel/${imageId}`);
      toast.success("Carousel image deleted successfully");
      await Promise.all([fetchCarouselImages(), fetchStats()]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete image");
    }
  };

  const openEditModal = (image: CarouselImage) => {
    setEditingImage(image);
    setFormData({
      title: image.title,
      description: image.description || "",
      order: image.order.toString(),
    });

    // Clear selected files but keep existing image info for display
    setSelectedFiles({
      desktop: null,
      tablet: null,
      mobile: null,
    });
    setFilePreviews({
      desktop: null,
      tablet: null,
      mobile: null,
    });

    setIsCreateModalOpen(true);
  };

  const closeModal = () => {
    cleanupPreviews();
    setIsCreateModalOpen(false);
    setEditingImage(null);
    setFormData({ title: "", description: "", order: "" });
    setSelectedFiles({
      desktop: null,
      tablet: null,
      mobile: null,
    });
    setFilePreviews({
      desktop: null,
      tablet: null,
      mobile: null,
    });
  };

  const handleDragStart = (e: React.DragEvent, image: CarouselImage) => {
    setDraggedItem(image);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetImage: CarouselImage) => {
    e.preventDefault();

    if (!draggedItem || draggedItem._id === targetImage._id) {
      setDraggedItem(null);
      return;
    }

    const updatedImages = [...carouselImages];
    const draggedIndex = updatedImages.findIndex(
      (img) => img._id === draggedItem._id
    );
    const targetIndex = updatedImages.findIndex(
      (img) => img._id === targetImage._id
    );

    const [removed] = updatedImages.splice(draggedIndex, 1);
    updatedImages.splice(targetIndex, 0, removed);

    const reorderedImages = updatedImages.map((img, index) => ({
      id: img._id,
      order: index + 1,
    }));

    try {
      await api.put("/carousel/reorder", { images: reorderedImages });
      toast.success("Order updated successfully");
      await fetchCarouselImages();
    } catch (error: any) {
      toast.error("Failed to update order");
    }

    setDraggedItem(null);
  };

  const handleMigrateToResponsive = async () => {
    setMigrating(true);
    try {
      const response = await api.post("/carousel/migrate-responsive");
      toast.success(response.data.message);
      await Promise.all([fetchCarouselImages(), fetchStats()]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Migration failed");
    } finally {
      setMigrating(false);
    }
  };

  const getDeviceIcon = (device: string) => {
    switch (device) {
      case "desktop":
        return <Monitor className="h-4 w-4" />;
      case "tablet":
        return <Tablet className="h-4 w-4" />;
      case "mobile":
        return <Smartphone className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  const getPreviewImage = (
    image: CarouselImage,
    device: "desktop" | "tablet" | "mobile"
  ) => {
    if (image.responsiveImages) {
      switch (device) {
        case "desktop":
          return image.responsiveImages.desktop || image.imageUrl;
        case "tablet":
          return (
            image.responsiveImages.tablet ||
            image.responsiveImages.desktop ||
            image.imageUrl
          );
        case "mobile":
          return image.responsiveImages.mobile || image.imageUrl;
        default:
          return image.imageUrl;
      }
    }
    return image.imageUrl;
  };

  // Cleanup previews on unmount
  useEffect(() => {
    return () => {
      cleanupPreviews();
    };
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto px-4 space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Responsive Carousel Management
          </h1>
          <p className="text-muted-foreground">
            Manage device-specific carousel images for optimal performance
          </p>
        </div>

        <div className="flex gap-2">
          {stats.total > stats.withResponsiveImages && (
            <Button
              variant="outline"
              onClick={handleMigrateToResponsive}
              disabled={migrating}
            >
              {migrating ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Migrate to Responsive
            </Button>
          )}

          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Responsive Image
              </Button>
            </DialogTrigger>

            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingImage
                    ? "Edit Carousel Image"
                    : "Add Responsive Carousel Image"}
                </DialogTitle>
                <p className="text-sm text-muted-foreground">
                  Upload optimized images for different device sizes to ensure
                  the best user experience across all platforms
                </p>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      placeholder="Enter image title"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      placeholder="Enter image description (optional)"
                      rows={3}
                    />
                  </div>

                  <div>
                    <Label htmlFor="order">Display Order</Label>
                    <Input
                      id="order"
                      type="number"
                      value={formData.order}
                      onChange={(e) =>
                        setFormData({ ...formData, order: e.target.value })
                      }
                      placeholder="Display order (optional)"
                      min="1"
                    />
                  </div>
                </div>

                {/* Responsive Images Upload */}
                <div className="space-y-6">
                  <div className="flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-500" />
                    <h3 className="text-lg font-semibold">
                      Device-Specific Images
                    </h3>
                  </div>

                  <Tabs defaultValue="desktop" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger
                        value="desktop"
                        className="flex items-center gap-2"
                      >
                        <Monitor className="h-4 w-4" />
                        Desktop
                        {!editingImage && (
                          <span className="text-red-500">*</span>
                        )}
                      </TabsTrigger>
                      <TabsTrigger
                        value="tablet"
                        className="flex items-center gap-2"
                      >
                        <Tablet className="h-4 w-4" />
                        Tablet
                      </TabsTrigger>
                      <TabsTrigger
                        value="mobile"
                        className="flex items-center gap-2"
                      >
                        <Smartphone className="h-4 w-4" />
                        Mobile
                        {!editingImage && (
                          <span className="text-red-500">*</span>
                        )}
                      </TabsTrigger>
                    </TabsList>

                    {Object.entries(imageRequirements).map(([device, req]) => (
                      <TabsContent
                        key={device}
                        value={device}
                        className="space-y-4"
                      >
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                {getDeviceIcon(device)}
                                <CardTitle className="text-base capitalize">
                                  {device} Image
                                  {((device !== "tablet" && !editingImage) ||
                                    (device === "mobile" && !editingImage)) && (
                                    <span className="text-red-500 ml-1">*</span>
                                  )}
                                </CardTitle>
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {req.recommended}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {req.description}
                            </p>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Show existing image if editing */}
                            {editingImage && editingImage.responsiveImages && (
                              <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                  Current Image
                                </Label>
                                <div className="relative inline-block">
                                  <img
                                    src={getPreviewImage(
                                      editingImage,
                                      device as any
                                    )}
                                    alt={`Current ${device} image`}
                                    className="w-32 h-20 object-cover rounded border"
                                  />
                                  <Badge className="absolute -top-2 -right-2 text-xs">
                                    Current
                                  </Badge>
                                </div>
                              </div>
                            )}

                            <div className="space-y-2">
                              <Label htmlFor={`${device}-image`}>
                                {editingImage
                                  ? `Replace ${device} image`
                                  : `Upload ${device} image`}
                              </Label>
                              <Input
                                id={`${device}-image`}
                                type="file"
                                accept="image/jpeg,image/jpg,image/png,image/webp"
                                onChange={(e) =>
                                  handleFileChange(
                                    device as keyof FormFiles,
                                    e.target.files?.[0] || null
                                  )
                                }
                                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold"
                              />

                              {selectedFiles[device as keyof FormFiles] && (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm text-green-600">
                                      <CheckCircle className="h-4 w-4" />
                                      New file selected:{" "}
                                      {
                                        selectedFiles[device as keyof FormFiles]
                                          ?.name
                                      }
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        removeFile(device as keyof FormFiles)
                                      }
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>

                                  {/* Show preview of selected file */}
                                  {filePreviews[device as keyof FormFiles] && (
                                    <div className="relative inline-block">
                                      <img
                                        src={
                                          filePreviews[
                                            device as keyof FormFiles
                                          ] as string
                                        }
                                        alt={`${device} preview`}
                                        className="w-32 h-20 object-cover rounded border"
                                      />
                                      <Badge className="absolute -top-2 -right-2 text-xs bg-green-500">
                                        New
                                      </Badge>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="bg-gray-50 p-3 rounded-lg space-y-1 text-xs">
                              <div>
                                <strong>Recommended:</strong> {req.recommended}
                              </div>
                              <div>
                                <strong>Max Size:</strong> {req.maxSize}
                              </div>
                              <div>
                                <strong>Formats:</strong> JPEG, PNG, WebP
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-2 pt-4 border-t">
                  <Button type="submit" disabled={submitting}>
                    {submitting
                      ? "Saving..."
                      : editingImage
                      ? "Update Carousel"
                      : "Create Carousel"}
                  </Button>
                  <Button type="button" variant="outline" onClick={closeModal}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Enhanced Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Images</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Images</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.active}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Inactive Images
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-500">
              {stats.inactive}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Responsive Images
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {stats.withResponsiveImages}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Responsive %</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {stats.responsivePercentage}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Device Preview Toggle */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Preview Mode</CardTitle>
            <Tabs
              value={previewDevice}
              onValueChange={(value) => setPreviewDevice(value as any)}
            >
              <TabsList>
                <TabsTrigger
                  value="desktop"
                  className="flex items-center gap-1"
                >
                  <Monitor className="h-3 w-3" />
                  Desktop
                </TabsTrigger>
                <TabsTrigger value="tablet" className="flex items-center gap-1">
                  <Tablet className="h-3 w-3" />
                  Tablet
                </TabsTrigger>
                <TabsTrigger value="mobile" className="flex items-center gap-1">
                  <Smartphone className="h-3 w-3" />
                  Mobile
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
      </Card>

      {/* Carousel Images List */}
      <Card>
        <CardHeader>
          <CardTitle>Carousel Images</CardTitle>
          <p className="text-sm text-muted-foreground">
            Viewing {previewDevice} version. Drag and drop to reorder images.
          </p>
        </CardHeader>
        <CardContent>
          {carouselImages.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No carousel images
              </h3>
              <p className="text-gray-500 mb-4">
                Get started by adding your first responsive carousel image.
              </p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Image
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {carouselImages.map((image) => (
                <div
                  key={image._id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, image)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, image)}
                  className="flex items-center gap-4 p-4 border rounded-lg hover:shadow-md transition-shadow cursor-move"
                >
                  <GripVertical className="h-5 w-5 text-gray-400 flex-shrink-0" />

                  {/* Image Preview */}
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <img
                        src={getPreviewImage(image, previewDevice)}
                        alt={image.title}
                        className={`object-cover rounded border ${
                          previewDevice === "mobile"
                            ? "w-16 h-20"
                            : previewDevice === "tablet"
                            ? "w-24 h-16"
                            : "w-32 h-16"
                        }`}
                      />
                      <div className="absolute -top-1 -right-1 bg-white rounded-full p-1">
                        {getDeviceIcon(previewDevice)}
                      </div>
                    </div>

                    {/* Device Availability Indicators */}
                    <div className="flex gap-1 mt-1">
                      {image.responsiveImages?.desktop && (
                        <Badge variant="outline" className="text-xs px-1 py-0">
                          <Monitor className="h-2 w-2" />
                        </Badge>
                      )}
                      {image.responsiveImages?.tablet && (
                        <Badge variant="outline" className="text-xs px-1 py-0">
                          <Tablet className="h-2 w-2" />
                        </Badge>
                      )}
                      {image.responsiveImages?.mobile && (
                        <Badge variant="outline" className="text-xs px-1 py-0">
                          <Smartphone className="h-2 w-2" />
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Image Info */}
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h4 className="font-medium truncate">{image.title}</h4>
                      <Badge variant={image.isActive ? "default" : "secondary"}>
                        {image.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="outline">Order: {image.order}</Badge>
                      {image.responsiveImages && (
                        <Badge
                          variant="outline"
                          className="bg-green-50 text-green-700"
                        >
                          Responsive
                        </Badge>
                      )}
                    </div>
                    {image.description && (
                      <p className="text-sm text-gray-600 mb-1 line-clamp-2">
                        {image.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      Added by {image.createdBy.name} •{" "}
                      {new Date(image.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Toggle Status */}
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={image.isActive}
                        onCheckedChange={() => handleToggleStatus(image._id)}
                      />
                      <span className="text-sm text-gray-500">
                        {image.isActive ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                      </span>
                    </div>

                    {/* Edit Button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(image)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>

                    {/* Delete Button */}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete Carousel Image
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{image.title}"?
                            This will remove all device versions of this image
                            permanently.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(image._id)}
                            className="bg-red-500 hover:bg-red-600"
                          >
                            Delete All Versions
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Usage Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Responsive Images Guide</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 text-sm">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-medium">
                  <Monitor className="h-4 w-4" />
                  Desktop Images
                </div>
                <ul className="space-y-1 text-xs text-gray-600 ml-6">
                  <li>• Recommended: 1920x800px</li>
                  <li>• High resolution for clarity</li>
                  <li>• Landscape orientation works best</li>
                  <li>• Max file size: 10MB</li>
                  <li>• Required for new items</li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 font-medium">
                  <Tablet className="h-4 w-4" />
                  Tablet Images
                </div>
                <ul className="space-y-1 text-xs text-gray-600 ml-6">
                  <li>• Recommended: 1024x600px</li>
                  <li>• Optional (falls back to desktop)</li>
                  <li>• Balanced for medium screens</li>
                  <li>• Max file size: 5MB</li>
                  <li>• Improves tablet experience</li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 font-medium">
                  <Smartphone className="h-4 w-4" />
                  Mobile Images
                </div>
                <ul className="space-y-1 text-xs text-gray-600 ml-6">
                  <li>• Recommended: 750x600px</li>
                  <li>• Required for new items</li>
                  <li>• Portrait or square works well</li>
                  <li>• Max file size: 3MB</li>
                  <li>• Critical for mobile users</li>
                </ul>
              </div>
            </div>

            <div className="border-t pt-4 space-y-2">
              <h4 className="font-medium">Best Practices:</h4>
              <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside">
                <li>Use WebP format when possible for better compression</li>
                <li>Ensure important content is visible on mobile versions</li>
                <li>Test text readability on all device sizes</li>
                <li>Keep file sizes optimized for faster loading</li>
                <li>
                  Use consistent aspect ratios within each device category
                </li>
                <li>
                  Consider different viewing contexts (portrait vs landscape)
                </li>
              </ul>
            </div>

            {stats.total > stats.withResponsiveImages && (
              <div className="border-t pt-4">
                <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-yellow-800">
                      Migration Available
                    </h4>
                    <p className="text-sm text-yellow-700 mb-2">
                      {stats.total - stats.withResponsiveImages} images can be
                      migrated to the responsive format.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleMigrateToResponsive}
                      disabled={migrating}
                    >
                      {migrating ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Migrating...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Migrate Now
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
