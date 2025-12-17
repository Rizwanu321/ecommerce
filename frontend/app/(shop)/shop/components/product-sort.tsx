import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProductSortProps {
  sort: string;
  onSortChange: (sort: string) => void;
}

export function ProductSort({ sort, onSortChange }: ProductSortProps) {
  return (
    <Select value={sort} onValueChange={onSortChange}>
      <SelectTrigger className="w-48">
        <SelectValue placeholder="Sort by" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="-createdAt">Newest</SelectItem>
        <SelectItem value="price">Price: Low to High</SelectItem>
        <SelectItem value="-price">Price: High to Low</SelectItem>
        <SelectItem value="-ratings">Highest Rated</SelectItem>
        <SelectItem value="name">Name: A to Z</SelectItem>
        <SelectItem value="-name">Name: Z to A</SelectItem>
      </SelectContent>
    </Select>
  );
}
