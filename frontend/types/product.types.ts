// frontend/types/product.types.ts
export interface IFieldOption {
  _id?: string;
  value: string;
  label: string;
  colorValue?: string;
  isActive: boolean;
  order: number;
}

export interface ICustomField {
  fieldKey: string;
  fieldName: string;
  value: any;
  fieldType: string;
}

export interface ProductFieldSettings {
  _id: string;
  fieldKey: string;
  fieldName: string;
  fieldType:
    | "text"
    | "number"
    | "select"
    | "multiselect"
    | "textarea"
    | "date"
    | "boolean"
    | "color"
    | "images";
  isRequired: boolean;
  isEnabled: boolean;
  allowMultiple: boolean;
  options?: IFieldOption[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    maxLength?: number;
  };
  placeholder?: string;
  helpText?: string;
  order: number;
}

export interface AvailableField {
  fieldKey: string;
  fieldName: string;
  fieldType: string;
  isRequired: boolean;
}

export interface Product {
  _id: string;
  category: {
    _id: string;
    name: string;
  };
  customFields: ICustomField[];
  availableFieldsAtCreation?: AvailableField[];
  hasVariants?: boolean;
  variantAttributes?: string[];
  variants?: ProductVariant[];
  requiresStock: boolean;
  requiresSKU: boolean;
  isActive: boolean;
  isDeleted: boolean;
  ratings: number;
  numOfReviews: number;
  reviews: string[];
  createdBy: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface ProductVariant {
  variantId?: string;
  attributes: Record<string, string>;
  sku: string;
  stock: number;
  price?: number;
  images?: string[];
  isActive: boolean;
}

export interface ProductFormData {
  category: string;
  fields: Record<string, any>;
  images?: File[];
  hasVariants?: boolean;
  variantAttributes?: string[];
  variants?: ProductVariant[];
}

export interface ProductStats {
  active: number;
  inactive: number;
  outOfStock: number;
  lowStock: number;
  total: number;
  deleted?: number;
  productsWithStock?: number;
  productsWithoutStock?: number;
  stockNotApplicable?: number;
}

export interface ProductsResponse {
  success: boolean;
  products: Product[];
  currentPage: number;
  totalPages: number;
  totalProducts: number;
  resultsPerPage: number;
}
