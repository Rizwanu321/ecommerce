// components/client-only-cart-count.tsx
"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/store/cart.store";

export function ClientOnlyCartCount() {
  const [mounted, setMounted] = useState(false);
  const cartCount = useCartStore((state) => state.getCartCount());

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null; // Don't render on server
  }

  if (cartCount === 0) {
    return null;
  }

  return (
    <Badge
      variant="destructive"
      className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center"
    >
      {cartCount}
    </Badge>
  );
}
