// schemas/category.schema.ts
import { z } from "zod";

// Define the recursive subcategory schema
const subcategorySchema: z.ZodType<{
  _id?: string;
  name: string;
  description?: string;
  image?: string;
  children?: any[];
  isActive?: boolean;
  isDeleted?: boolean;
  deletedAt?: Date | string | null;
  level?: number;
  path?: string[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
}> = z.lazy(() =>
  z.object({
    _id: z.string().optional(),
    name: z.string().min(1, "Subcategory name is required"),
    description: z.string().optional(),
    image: z.string().optional(),
    children: z.array(subcategorySchema).optional().default([]),
    isActive: z.boolean().optional().default(true),
    isDeleted: z.boolean().optional().default(false),
    // Handle dates as strings, Date objects, or null
    deletedAt: z
      .union([
        z.string().datetime().optional(),
        z.date().optional(),
        z.null().optional(),
      ])
      .optional(),
    level: z.number().optional().default(1),
    path: z.array(z.string()).optional().default([]),
    // Handle dates as strings or Date objects
    createdAt: z
      .union([z.string().datetime().optional(), z.date().optional()])
      .optional(),
    updatedAt: z
      .union([z.string().datetime().optional(), z.date().optional()])
      .optional(),
  })
);

// Main category schema
export const categorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  description: z.string().optional(),
  image: z.string().optional(),
  subcategories: z.array(subcategorySchema).optional().default([]),
});

export type CategoryFormSchema = z.infer<typeof categorySchema>;

// Export the subcategory type for use in components
export type SubcategoryFormSchema = z.infer<typeof subcategorySchema>;
