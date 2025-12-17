"use client";

import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Category, Subcategory } from "@/types/category.types";

interface SubcategorySelectProps {
  categories: Category[];
  selectedCategory: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function SubcategorySelect({
  categories,
  selectedCategory,
  value,
  onChange,
  placeholder = "Select a subcategory",
  disabled = false,
}: SubcategorySelectProps) {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);

  useEffect(() => {
    if (selectedCategory) {
      const category = categories.find((c) => c._id === selectedCategory);
      if (category && category.subcategories) {
        setSubcategories(category.subcategories.filter((sub) => sub.isActive));
      } else {
        setSubcategories([]);
      }
    } else {
      setSubcategories([]);
    }
  }, [selectedCategory, categories]);

  return (
    <Select
      value={value}
      onValueChange={onChange}
      disabled={disabled || !selectedCategory || subcategories.length === 0}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {subcategories.map((subcategory) => (
          <SelectItem key={subcategory._id} value={subcategory.name}>
            {subcategory.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
