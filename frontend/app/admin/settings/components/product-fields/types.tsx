// app/admin/settings/components/product-fields/types.ts
export interface FieldOption {
  _id: string;
  value: string;
  label: string;
  colorValue?: string;
  isActive: boolean;
  order: number;
}

export interface ProductField {
  _id: string;
  fieldKey: string;
  fieldName: string;
  fieldType: string;
  isRequired: boolean;
  isEnabled: boolean;
  allowMultiple?: boolean;
  options?: FieldOption[];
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

export interface FieldCategory {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  bgColor: string;
  fields: string[];
}
