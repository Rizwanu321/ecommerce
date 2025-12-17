// frontend/app/admin/analytics/stock/components/QuickVariantStockEditor.tsx
"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Edit3,
  Save,
  Package,
  AlertCircle,
  TrendingUp,
  X,
  Sparkles,
  Layers,
  Check,
  Undo2,
  Plus,
  Minus,
  Calculator,
  History,
  ArrowUp,
  ArrowDown,
  BarChart3,
  Zap,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface QuickVariantStockEditorProps {
  product: any;
  onSuccess?: () => void;
}

interface VariantUpdate {
  variantId: string;
  originalStock: number;
  newStock: number;
  adjustmentType: "absolute" | "relative";
  adjustmentValue: number;
}

type UpdateMode = "individual" | "bulk";
type AdjustmentType = "absolute" | "relative";

export function QuickVariantStockEditor({
  product,
  onSuccess,
}: QuickVariantStockEditorProps) {
  const [open, setOpen] = useState(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [originalVariants, setOriginalVariants] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [updateMode, setUpdateMode] = useState<UpdateMode>("individual");
  const [bulkAdjustmentType, setBulkAdjustmentType] =
    useState<AdjustmentType>("relative");
  const [bulkValue, setBulkValue] = useState("");
  const [individualAdjustments, setIndividualAdjustments] = useState<
    Map<string, AdjustmentType>
  >(new Map());
  const [selectedVariants, setSelectedVariants] = useState<Set<string>>(
    new Set()
  );

  // Initialize variants when dialog opens
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen && product?.variantDetails) {
      const variantData = product.variantDetails.map((v: any) => ({
        ...v,
        stock: v.stock || 0,
        adjustmentValue: "",
        adjustmentType: "relative" as AdjustmentType,
      }));
      setVariants(variantData);
      setOriginalVariants(JSON.parse(JSON.stringify(variantData)));

      // Initialize adjustment types for all variants
      const adjustmentMap = new Map();
      variantData.forEach((v: any) => {
        adjustmentMap.set(v.variantId, "relative");
      });
      setIndividualAdjustments(adjustmentMap);
    } else {
      // Reset state when closing
      setUpdateMode("individual");
      setBulkAdjustmentType("relative");
      setBulkValue("");
      setSelectedVariants(new Set());
    }
  };

  // Calculate changes with proper adjustment handling
  const changes = useMemo(() => {
    const updates: VariantUpdate[] = [];

    variants.forEach((variant, index) => {
      const original = originalVariants[index];
      if (!original) return;

      let newStock = original.stock;
      const adjustmentType =
        individualAdjustments.get(variant.variantId) || "relative";

      if (
        updateMode === "bulk" &&
        selectedVariants.has(variant.variantId) &&
        bulkValue
      ) {
        const value = parseInt(bulkValue) || 0;
        if (bulkAdjustmentType === "absolute") {
          newStock = value;
        } else {
          newStock = original.stock + value;
        }
      } else if (variant.adjustmentValue) {
        const value = parseInt(variant.adjustmentValue) || 0;
        if (adjustmentType === "absolute") {
          newStock = value;
        } else {
          newStock = original.stock + value;
        }
      }

      newStock = Math.max(0, newStock);

      if (newStock !== original.stock) {
        updates.push({
          variantId: variant.variantId,
          originalStock: original.stock,
          newStock,
          adjustmentType:
            updateMode === "bulk" ? bulkAdjustmentType : adjustmentType,
          adjustmentValue:
            updateMode === "bulk"
              ? parseInt(bulkValue) || 0
              : parseInt(variant.adjustmentValue) || 0,
        });
      }
    });

    return updates;
  }, [
    variants,
    originalVariants,
    updateMode,
    bulkValue,
    bulkAdjustmentType,
    selectedVariants,
    individualAdjustments,
  ]);

  const hasChanges = changes.length > 0;

  // Update individual variant adjustment
  const updateVariantAdjustment = (index: number, value: string) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], adjustmentValue: value };
    setVariants(updated);
  };

  // Toggle variant selection for bulk operations
  const toggleVariantSelection = (variantId: string) => {
    const newSelection = new Set(selectedVariants);
    if (newSelection.has(variantId)) {
      newSelection.delete(variantId);
    } else {
      newSelection.add(variantId);
    }
    setSelectedVariants(newSelection);
  };

  // Select/Deselect all active variants
  const toggleAllVariants = () => {
    if (selectedVariants.size === variants.filter((v) => v.isActive).length) {
      setSelectedVariants(new Set());
    } else {
      const allActive = new Set(
        variants.filter((v) => v.isActive).map((v) => v.variantId)
      );
      setSelectedVariants(allActive);
    }
  };

  // Reset all changes
  const resetChanges = () => {
    setVariants(JSON.parse(JSON.stringify(originalVariants)));
    setBulkValue("");
    setSelectedVariants(new Set());
  };

  // Save changes
  const handleSave = async () => {
    if (!hasChanges) return;

    setIsSaving(true);
    try {
      // Include reason and notes in the request
      await api.put(`/products/${product._id}/variants/bulk-stock`, {
        updates: changes.map((c) => ({
          variantId: c.variantId,
          stock: c.newStock,
        })),
        reason: "Stock adjustment via quick editor",
        notes: `Bulk update: ${changes.length} variants updated`,
      });

      toast.success(
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4" />
          <div>
            <p className="font-medium">Stock Updated Successfully</p>
            <p className="text-sm text-muted-foreground">
              Updated {changes.length} variant(s) with history tracking
            </p>
          </div>
        </div>
      );

      setOpen(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update stock");
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate summary statistics
  const stats = useMemo(() => {
    const currentTotal = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
    const newTotal = variants.reduce((sum, v) => {
      const change = changes.find((c) => c.variantId === v.variantId);
      return sum + (change ? change.newStock : v.stock || 0);
    }, 0);

    const lowStock = variants.filter((v) => {
      const change = changes.find((c) => c.variantId === v.variantId);
      const stock = change ? change.newStock : v.stock;
      return v.isActive && stock > 0 && stock <= 10;
    }).length;

    const outOfStock = variants.filter((v) => {
      const change = changes.find((c) => c.variantId === v.variantId);
      const stock = change ? change.newStock : v.stock;
      return v.isActive && stock === 0;
    }).length;

    const inStock = variants.filter((v) => {
      const change = changes.find((c) => c.variantId === v.variantId);
      const stock = change ? change.newStock : v.stock;
      return v.isActive && stock > 10;
    }).length;

    return {
      currentTotal,
      newTotal,
      difference: newTotal - currentTotal,
      lowStock,
      outOfStock,
      inStock,
    };
  }, [variants, changes]);

  // Get stock status styling
  const getStockStatus = (stock: number, isActive: boolean) => {
    if (!isActive)
      return {
        variant: "outline" as const,
        label: "Inactive",
        color: "text-gray-500",
      };
    if (stock === 0)
      return {
        variant: "destructive" as const,
        label: "Out of Stock",
        color: "text-red-600",
      };
    if (stock <= 10)
      return {
        variant: "secondary" as const,
        label: "Low Stock",
        color: "text-yellow-600",
      };
    return {
      variant: "default" as const,
      label: "In Stock",
      color: "text-green-600",
    };
  };

  // Calculate new stock value for display
  const getNewStockValue = (variant: any, index: number) => {
    const change = changes.find((c) => c.variantId === variant.variantId);
    return change ? change.newStock : variant.stock;
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 hover:bg-purple-50 dark:hover:bg-purple-950 transition-colors"
              >
                <Edit3 className="h-4 w-4" />
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>Quick edit variant stock</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Fixed DialogContent with proper overflow handling */}
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0 overflow-hidden">
        {/* Header - Fixed height */}
        <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4 border-b bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950/20 dark:via-purple-950/20 dark:to-pink-950/20">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl shadow-lg">
              <Layers className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-2xl font-bold">
                Professional Stock Management
              </DialogTitle>
              <DialogDescription className="text-sm mt-1">
                Update stock levels for product variants with advanced controls
              </DialogDescription>
              <div className="flex items-center gap-2 mt-3">
                <Badge variant="outline" className="text-xs">
                  <Package className="h-3 w-3 mr-1" />
                  {product?.name || "Product"}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {variants.length} variants
                </Badge>
                {hasChanges && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-1"
                  >
                    <Badge className="text-xs bg-orange-500">
                      <Sparkles className="h-3 w-3 mr-1" />
                      {changes.length} pending changes
                    </Badge>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {/* Summary Stats with Change Preview */}
          <div className="px-6 py-4 border-b bg-muted/30">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {/* Current Total Stock */}
              <Card className="border-2 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 dark:bg-blue-950 rounded-lg">
                      <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">
                        Current Total
                      </p>
                      <p className="text-xl font-bold text-blue-600">
                        {stats.currentTotal}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Arrow Indicator */}
              {hasChanges && (
                <div className="hidden md:flex items-center justify-center">
                  <motion.div
                    initial={{ x: -10, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.5,
                      repeatType: "reverse",
                    }}
                  >
                    <ArrowRight className="h-8 w-8 text-muted-foreground" />
                  </motion.div>
                </div>
              )}

              {/* New Total Stock */}
              <Card
                className={cn(
                  "border-2 shadow-sm",
                  hasChanges &&
                    "border-orange-500 bg-orange-50/50 dark:bg-orange-950/10"
                )}
              >
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-orange-100 dark:bg-orange-950 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">New Total</p>
                      <div className="flex items-center gap-2">
                        <p className="text-xl font-bold text-orange-600">
                          {stats.newTotal}
                        </p>
                        {stats.difference !== 0 && (
                          <Badge
                            variant={
                              stats.difference > 0 ? "default" : "secondary"
                            }
                            className="text-xs"
                          >
                            {stats.difference > 0 ? "+" : ""}
                            {stats.difference}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Stock Status Cards */}
              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="text-xs text-muted-foreground">In Stock</p>
                      <p className="text-lg font-bold text-green-600">
                        {stats.inStock}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <div>
                      <p className="text-xs text-muted-foreground">Low Stock</p>
                      <p className="text-lg font-bold text-yellow-600">
                        {stats.lowStock}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Out of Stock
                      </p>
                      <p className="text-lg font-bold text-red-600">
                        {stats.outOfStock}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Update Mode Tabs */}
          <Tabs
            value={updateMode}
            onValueChange={(v) => setUpdateMode(v as UpdateMode)}
            className="flex flex-col h-full"
          >
            <div className="px-6 py-3 border-b flex-shrink-0">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="individual" className="gap-2">
                  <Edit3 className="h-4 w-4" />
                  Individual Update
                </TabsTrigger>
                <TabsTrigger value="bulk" className="gap-2">
                  <Zap className="h-4 w-4" />
                  Bulk Update
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Individual Update Tab */}
            <TabsContent
              value="individual"
              className="flex-1 overflow-hidden m-0"
            >
              <div className="h-full p-6 overflow-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-background z-10">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-semibold">Variant</TableHead>
                      <TableHead className="font-semibold w-32">
                        Current Stock
                      </TableHead>
                      <TableHead className="font-semibold w-40">
                        Adjustment Type
                      </TableHead>
                      <TableHead className="font-semibold w-40">
                        Adjustment
                      </TableHead>
                      <TableHead className="font-semibold w-32">
                        New Stock
                      </TableHead>
                      <TableHead className="font-semibold w-28">
                        Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variants.map((variant: any, index: number) => {
                      const newStock = getNewStockValue(variant, index);
                      const stockStatus = getStockStatus(
                        newStock,
                        variant.isActive
                      );
                      const hasChange = changes.some(
                        (c) => c.variantId === variant.variantId
                      );
                      const adjustmentType =
                        individualAdjustments.get(variant.variantId) ||
                        "relative";

                      return (
                        <TableRow
                          key={variant.variantId}
                          className={cn(
                            "transition-all",
                            hasChange && "bg-blue-50/50 dark:bg-blue-950/10",
                            !variant.isActive && "opacity-60"
                          )}
                        >
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              {Object.entries(variant.attributes || {}).map(
                                ([key, value]: [string, any]) => (
                                  <Badge
                                    key={key}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    <span className="font-medium">{key}:</span>
                                    <span className="ml-1">{value}</span>
                                  </Badge>
                                )
                              )}
                              {!variant.isActive && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs ml-1"
                                >
                                  Inactive
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className="font-mono font-semibold"
                              >
                                {variant.stock}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={adjustmentType}
                              onValueChange={(value: AdjustmentType) => {
                                const newMap = new Map(individualAdjustments);
                                newMap.set(variant.variantId, value);
                                setIndividualAdjustments(newMap);
                              }}
                              disabled={!variant.isActive}
                            >
                              <SelectTrigger className="w-full h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="relative">
                                  <div className="flex items-center gap-2">
                                    <Plus className="h-3 w-3" />
                                    Add/Subtract
                                  </div>
                                </SelectItem>
                                <SelectItem value="absolute">
                                  <div className="flex items-center gap-2">
                                    <Calculator className="h-3 w-3" />
                                    Set to
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {adjustmentType === "relative" && (
                                <span className="text-sm text-muted-foreground">
                                  ±
                                </span>
                              )}
                              <Input
                                type="number"
                                value={variant.adjustmentValue || ""}
                                onChange={(e) =>
                                  updateVariantAdjustment(index, e.target.value)
                                }
                                placeholder={
                                  adjustmentType === "relative" ? "±0" : "0"
                                }
                                className={cn(
                                  "w-full h-8",
                                  hasChange && "border-blue-500 border-2"
                                )}
                                disabled={!variant.isActive}
                              />
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {hasChange && (
                                <motion.div
                                  initial={{ scale: 0.8 }}
                                  animate={{ scale: 1 }}
                                  className="flex items-center gap-1"
                                >
                                  <ArrowDown
                                    className={cn(
                                      "h-3 w-3",
                                      newStock > variant.stock
                                        ? "text-green-600 rotate-180"
                                        : "text-red-600"
                                    )}
                                  />
                                </motion.div>
                              )}
                              <Badge
                                variant={stockStatus.variant}
                                className="font-mono font-semibold"
                              >
                                {newStock}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div
                              className={cn(
                                "text-xs font-medium",
                                stockStatus.color
                              )}
                            >
                              {stockStatus.label}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* Bulk Update Tab */}
            <TabsContent value="bulk" className="flex-1 overflow-hidden m-0">
              <div className="h-full px-6 py-4 space-y-4 overflow-auto">
                {/* Bulk Controls */}
                <Card className="border-2">
                  <CardContent className="p-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold flex items-center gap-2">
                          <Zap className="h-4 w-4 text-orange-500" />
                          Bulk Stock Adjustment
                        </h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={toggleAllVariants}
                          className="text-xs"
                        >
                          {selectedVariants.size ===
                          variants.filter((v) => v.isActive).length
                            ? "Deselect All"
                            : "Select All Active"}
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">
                            Adjustment Type
                          </label>
                          <Select
                            value={bulkAdjustmentType}
                            onValueChange={(v) =>
                              setBulkAdjustmentType(v as AdjustmentType)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="relative">
                                <div className="flex items-center gap-2">
                                  <Plus className="h-3 w-3" />
                                  <span>Add/Subtract Stock</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="absolute">
                                <div className="flex items-center gap-2">
                                  <Calculator className="h-3 w-3" />
                                  <span>Set Stock To</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-medium">
                            {bulkAdjustmentType === "relative"
                              ? "Adjustment Value"
                              : "New Stock Value"}
                          </label>
                          <div className="flex items-center gap-2">
                            {bulkAdjustmentType === "relative" && (
                              <span className="text-lg text-muted-foreground">
                                ±
                              </span>
                            )}
                            <Input
                              type="number"
                              value={bulkValue}
                              onChange={(e) => setBulkValue(e.target.value)}
                              placeholder={
                                bulkAdjustmentType === "relative"
                                  ? "Enter adjustment (e.g., +10, -5)"
                                  : "Enter new stock value"
                              }
                              className="flex-1"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex flex-wrap gap-2 pt-2">
                        <span className="text-xs text-muted-foreground">
                          Quick actions:
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setBulkAdjustmentType("relative");
                            setBulkValue("10");
                          }}
                          className="h-7 text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add 10
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setBulkAdjustmentType("relative");
                            setBulkValue("-10");
                          }}
                          className="h-7 text-xs"
                        >
                          <Minus className="h-3 w-3 mr-1" />
                          Remove 10
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setBulkAdjustmentType("absolute");
                            setBulkValue("0");
                          }}
                          className="h-7 text-xs"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Set to 0
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setBulkAdjustmentType("absolute");
                            setBulkValue("100");
                          }}
                          className="h-7 text-xs"
                        >
                          <Package className="h-3 w-3 mr-1" />
                          Set to 100
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Variant Selection */}
                <div className="space-y-2">
                  {variants.map((variant: any) => {
                    const isSelected = selectedVariants.has(variant.variantId);
                    let previewStock = variant.stock;

                    if (isSelected && bulkValue) {
                      const value = parseInt(bulkValue) || 0;
                      if (bulkAdjustmentType === "absolute") {
                        previewStock = value;
                      } else {
                        previewStock = Math.max(0, variant.stock + value);
                      }
                    }

                    const stockStatus = getStockStatus(
                      previewStock,
                      variant.isActive
                    );

                    return (
                      <motion.div
                        key={variant.variantId}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={cn(
                          "flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer",
                          isSelected &&
                            "bg-blue-50 dark:bg-blue-950/20 border-blue-500",
                          !variant.isActive && "opacity-50 cursor-not-allowed"
                        )}
                        onClick={() =>
                          variant.isActive &&
                          toggleVariantSelection(variant.variantId)
                        }
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            disabled={!variant.isActive}
                            className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <div className="flex flex-wrap gap-1">
                            {Object.entries(variant.attributes || {}).map(
                              ([key, value]) => (
                                <Badge
                                  key={key}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {key}: {value as string}
                                </Badge>
                              )
                            )}
                            {!variant.isActive && (
                              <Badge variant="secondary" className="text-xs">
                                Inactive
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-sm text-muted-foreground">
                              Current
                            </div>
                            <div className="font-semibold">{variant.stock}</div>
                          </div>
                          {isSelected && bulkValue && (
                            <>
                              <ArrowRight className="h-4 w-4 text-muted-foreground" />
                              <div className="text-right">
                                <div className="text-sm text-muted-foreground">
                                  New
                                </div>
                                <div
                                  className={cn(
                                    "font-semibold",
                                    stockStatus.color
                                  )}
                                >
                                  {previewStock}
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Selection Summary */}
                {selectedVariants.size > 0 && (
                  <Card className="border-orange-200 bg-orange-50/50 dark:bg-orange-950/10">
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {selectedVariants.size} variant(s) selected
                        </span>
                        {bulkValue && (
                          <Badge variant="outline" className="text-xs">
                            {bulkAdjustmentType === "relative"
                              ? `${
                                  parseInt(bulkValue) > 0 ? "+" : ""
                                }${bulkValue} units`
                              : `Set to ${bulkValue} units`}
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer with Actions - Fixed height */}
        <DialogFooter className="flex-shrink-0 px-6 py-4 border-t bg-muted/30">
          <div className="flex items-center justify-between w-full gap-4">
            {/* Status Message */}
            <div className="text-sm text-muted-foreground">
              <AnimatePresence mode="wait">
                {hasChanges ? (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-medium"
                  >
                    <AlertCircle className="h-4 w-4" />
                    <span>
                      {changes.length} variant{changes.length !== 1 && "s"} will
                      be updated
                      {stats.difference !== 0 && (
                        <span className="ml-1">
                          (Total stock: {stats.currentTotal} → {stats.newTotal})
                        </span>
                      )}
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="flex items-center gap-2 text-green-600 dark:text-green-400"
                  >
                    <Check className="h-4 w-4" />
                    No changes made
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              {hasChanges && (
                <Button
                  variant="outline"
                  onClick={resetChanges}
                  className="gap-2"
                >
                  <Undo2 className="h-4 w-4" />
                  Reset
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  resetChanges();
                }}
                className="gap-2"
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className="gap-2 min-w-[140px] bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
