"use client";

import {
  Edit,
  Trash2,
  RotateCcw,
  Loader2,
  ChevronDown,
  ChevronRight,
  Plus,
  MoreHorizontal,
  Eye,
  EyeOff,
  Calendar,
  Layers,
  AlertTriangle,
} from "lucide-react";
import React, { useState } from "react";
import Image from "next/image";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Category, Subcategory } from "@/types/category.types";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface CategoriesTableProps {
  categories: Category[];
  isLoading: boolean;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onRestore: (category: Category) => void;
  onAddSubcategory?: (category: Category, parentPath?: string[]) => void;
  onEditSubcategory?: (
    category: Category,
    subcategory: Subcategory,
    path: string[]
  ) => void;
  onDeleteSubcategory?: (
    category: Category,
    subcategory: Subcategory,
    path: string[]
  ) => void;
  onRestoreSubcategory?: (category: Category, path: string[]) => void;
  isRestoring?: boolean;
}

interface SubcategoryRowProps {
  category: Category;
  subcategory: Subcategory;
  level: number;
  path: string[];
  onAddSubcategory?: (category: Category, parentPath: string[]) => void;
  onEditSubcategory?: (
    category: Category,
    subcategory: Subcategory,
    path: string[]
  ) => void;
  onDeleteSubcategory?: (
    category: Category,
    subcategory: Subcategory,
    path: string[]
  ) => void;
  onRestoreSubcategory?: (category: Category, path: string[]) => void;
}

function SubcategoryRow({
  category,
  subcategory,
  level,
  path,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
  onRestoreSubcategory,
}: SubcategoryRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasChildren = subcategory.children && subcategory.children.length > 0;
  const indent = level * 20; // 20px per level

  return (
    <>
      <TableRow
        className={cn(
          "group hover:bg-muted/50 transition-colors",
          level === 0 && "bg-slate-50/50 dark:bg-slate-900/20",
          level === 1 && "bg-blue-50/30 dark:bg-blue-900/10",
          level === 2 && "bg-purple-50/30 dark:bg-purple-900/10",
          subcategory.isDeleted && "opacity-60"
        )}
      >
        <TableCell style={{ paddingLeft: `${16 + indent}px` }} className="py-3">
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 hover:bg-background/80"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
              </Button>
            ) : (
              <div className="w-6" />
            )}
            {level > 0 && (
              <div className="flex items-center">
                <div className="w-4 h-px bg-border mr-2" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40" />
              </div>
            )}
          </div>
        </TableCell>

        <TableCell className="py-3">
          <div className="relative">
            {subcategory.image ? (
              <div className="relative">
                <Image
                  src={subcategory.image}
                  alt={subcategory.name}
                  width={40}
                  height={40}
                  className="rounded-lg object-cover border shadow-sm"
                />
                {(!subcategory.isActive || subcategory.isDeleted) && (
                  <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                    <EyeOff className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
            ) : (
              <div className="w-10 h-10 bg-gradient-to-br from-muted to-muted-foreground/20 rounded-lg flex items-center justify-center border">
                <Layers className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>
        </TableCell>

        <TableCell className="py-3">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-medium text-sm",
                    (!subcategory.isActive || subcategory.isDeleted) &&
                      "text-muted-foreground line-through"
                  )}
                >
                  {subcategory.name}
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs px-2 py-0.5",
                    level === 0 &&
                      "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300",
                    level === 1 &&
                      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300",
                    level === 2 &&
                      "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300"
                  )}
                >
                  L{level + 1}
                </Badge>
              </div>
              {subcategory.description && (
                <p className="text-xs text-muted-foreground mt-1 truncate max-w-[200px]">
                  {subcategory.description}
                </p>
              )}
            </div>
          </div>
        </TableCell>

        <TableCell className="hidden sm:table-cell py-3">
          <div className="flex items-center gap-2">
            <Badge
              variant={
                subcategory.isDeleted
                  ? "destructive"
                  : subcategory.isActive
                  ? "default"
                  : "secondary"
              }
              className="text-xs font-medium"
            >
              {subcategory.isDeleted
                ? "Archived"
                : subcategory.isActive
                ? "Active"
                : "Inactive"}
            </Badge>
            {hasChildren && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant="outline" className="text-xs">
                      {subcategory.children?.length} children
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Has {subcategory.children?.length} child categories</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </TableCell>

        <TableCell className="hidden md:table-cell py-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {subcategory.createdAt
              ? format(new Date(subcategory.createdAt), "MMM dd, yyyy")
              : "-"}
          </div>
        </TableCell>

        <TableCell className="py-3">
          <div className="flex items-center justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreHorizontal className="h-4 w-4" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[160px]">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {/* Actions for non-deleted subcategories */}
                {!subcategory.isDeleted && (
                  <>
                    <DropdownMenuItem
                      onClick={() =>
                        onEditSubcategory?.(category, subcategory, path)
                      }
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </DropdownMenuItem>
                    {level < 2 && (
                      <DropdownMenuItem
                        onClick={() => onAddSubcategory?.(category, path)}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Child
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() =>
                        onDeleteSubcategory?.(category, subcategory, path)
                      }
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}

                {/* FIXED: Actions for deleted subcategories - Show BOTH restore and permanent delete */}
                {subcategory.isDeleted && (
                  <>
                    <DropdownMenuItem
                      onClick={() => onRestoreSubcategory?.(category, path)}
                    >
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Restore
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() =>
                        onDeleteSubcategory?.(category, subcategory, path)
                      }
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Forever
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </TableCell>
      </TableRow>

      {/* Render nested children */}
      {isExpanded &&
        hasChildren &&
        subcategory.children.map((child, index) => (
          <SubcategoryRow
            key={`${subcategory._id}-${index}`}
            category={category}
            subcategory={child}
            level={level + 1}
            path={[...path, child._id]}
            onAddSubcategory={onAddSubcategory}
            onEditSubcategory={onEditSubcategory}
            onDeleteSubcategory={onDeleteSubcategory}
            onRestoreSubcategory={onRestoreSubcategory}
          />
        ))}
    </>
  );
}

export function CategoriesTable({
  categories,
  isLoading,
  onEdit,
  onDelete,
  onRestore,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
  onRestoreSubcategory,
  isRestoring,
}: CategoriesTableProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );

  const toggleExpanded = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  // Count total subcategories recursively
  const countTotalSubcategories = (subcategories: Subcategory[]): number => {
    let count = subcategories.length;
    subcategories.forEach((sub) => {
      if (sub.children && sub.children.length > 0) {
        count += countTotalSubcategories(sub.children);
      }
    });
    return count;
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-12">
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="relative">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <div className="absolute inset-0 rounded-full border-2 border-muted-foreground/20" />
            </div>
            <div className="text-center space-y-2">
              <p className="font-medium text-foreground">Loading Categories</p>
              <p className="text-sm text-muted-foreground">
                Fetching category data and subcategories...
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-sm overflow-hidden">
      <CardHeader className="bg-muted/30 border-b">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Layers className="h-5 w-5" />
          Categories & Subcategories
          <Badge variant="secondary" className="ml-auto">
            {categories.length} total
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20">
                <TableHead className="w-[60px] font-semibold">
                  <span className="sr-only">Expand</span>
                </TableHead>
                <TableHead className="w-[80px] font-semibold">Image</TableHead>
                <TableHead className="w-[300px] font-semibold">
                  Name & Details
                </TableHead>
                <TableHead className="hidden sm:table-cell font-semibold">
                  Status
                </TableHead>
                <TableHead className="hidden md:table-cell font-semibold">
                  Created
                </TableHead>
                <TableHead className="text-right font-semibold w-[100px]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center space-y-4">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
                        <Layers className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <div className="text-center space-y-2">
                        <p className="font-medium text-foreground">
                          No categories found
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Create your first category to get started
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                categories.map((category) => {
                  const isExpanded = expandedCategories.has(category._id);
                  const hasSubcategories =
                    category.subcategories && category.subcategories.length > 0;
                  const totalSubcategories = countTotalSubcategories(
                    category.subcategories || []
                  );

                  return (
                    <React.Fragment key={category._id}>
                      {/* Main Category Row */}
                      <TableRow
                        className={cn(
                          "group hover:bg-muted/30 transition-colors border-b-2 border-muted/20",
                          category.isDeleted && "opacity-60"
                        )}
                      >
                        <TableCell className="py-4">
                          {hasSubcategories && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-background/80"
                              onClick={() => toggleExpanded(category._id)}
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </TableCell>

                        <TableCell className="py-4">
                          <div className="relative">
                            {category.image ? (
                              <div className="relative">
                                <Image
                                  src={category.image}
                                  alt={category.name}
                                  width={48}
                                  height={48}
                                  className="rounded-xl object-cover border-2 border-background shadow-lg"
                                />
                                {(!category.isActive || category.isDeleted) && (
                                  <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
                                    <EyeOff className="h-5 w-5 text-white" />
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-primary/40 rounded-xl flex items-center justify-center border-2 border-background shadow-lg">
                                <Layers className="h-6 w-6 text-primary" />
                              </div>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-4">
                          <div className="flex flex-col space-y-2">
                            <div className="flex items-center gap-3">
                              <span
                                className={cn(
                                  "font-semibold text-base",
                                  (!category.isActive || category.isDeleted) &&
                                    "text-muted-foreground line-through"
                                )}
                              >
                                {category.name}
                              </span>
                              <Badge
                                variant="default"
                                className="text-xs font-medium bg-primary/10 text-primary border-primary/20"
                              >
                                Parent Category
                              </Badge>
                              {category.isDeleted && (
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  Archived
                                </Badge>
                              )}
                            </div>
                            {category.description && (
                              <p className="text-sm text-muted-foreground max-w-[400px] line-clamp-2">
                                {category.description}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="hidden sm:table-cell py-4">
                          <div className="flex flex-col gap-2">
                            <Badge
                              variant={
                                category.isDeleted
                                  ? "destructive"
                                  : category.isActive
                                  ? "default"
                                  : "secondary"
                              }
                              className="text-xs font-medium w-fit"
                            >
                              {category.isDeleted
                                ? "Archived"
                                : category.isActive
                                ? "Active"
                                : "Inactive"}
                            </Badge>
                            {hasSubcategories && (
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {category.subcategories?.length || 0} direct
                                </Badge>
                                {totalSubcategories >
                                  (category.subcategories?.length || 0) && (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge
                                          variant="secondary"
                                          className="text-xs"
                                        >
                                          +
                                          {totalSubcategories -
                                            (category.subcategories?.length ||
                                              0)}{" "}
                                          nested
                                        </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>
                                          Total subcategories including nested:{" "}
                                          {totalSubcategories}
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                )}
                              </div>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="hidden md:table-cell py-4">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {format(
                              new Date(category.createdAt),
                              "MMM dd, yyyy"
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-4">
                          <div className="flex items-center justify-end gap-2">
                            {!category.isDeleted ? (
                              <>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => onEdit(category)}
                                        className="h-9 w-9 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      Edit category
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>

                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() =>
                                          onAddSubcategory?.(category)
                                        }
                                        className="h-9 w-9 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                        <Plus className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      Add subcategory
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>

                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => onDelete(category)}
                                        className="h-9 w-9 p-0 text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      Delete category
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </>
                            ) : (
                              <>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => onRestore(category)}
                                        disabled={isRestoring}
                                        className="h-9 w-9 p-0"
                                      >
                                        <RotateCcw className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      Restore category
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>

                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => onDelete(category)}
                                        className="h-9 w-9 p-0"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      Delete category
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Subcategories */}
                      {isExpanded &&
                        hasSubcategories &&
                        category.subcategories.map((subcategory, index) => (
                          <SubcategoryRow
                            key={`${category._id}-sub-${index}`}
                            category={category}
                            subcategory={subcategory}
                            level={0}
                            path={[subcategory._id]}
                            onAddSubcategory={onAddSubcategory}
                            onEditSubcategory={onEditSubcategory}
                            onDeleteSubcategory={onDeleteSubcategory}
                            onRestoreSubcategory={onRestoreSubcategory}
                          />
                        ))}
                    </React.Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
