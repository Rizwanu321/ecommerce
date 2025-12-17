// types/category.types.ts
export interface Subcategory {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  children: Subcategory[]; // Recursive structure for nested subcategories
  isActive: boolean;
  isDeleted: boolean;
  deletedAt?: Date;
  level: number;
  path: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  subcategories: Subcategory[];
  isActive: boolean;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryStats {
  active: number;
  inactive: number;
  total: number;
  totalSubcategories: number;
}

export interface CategoryFormSchema {
  name: string;
  description?: string;
  subcategories?: Subcategory[];
}
