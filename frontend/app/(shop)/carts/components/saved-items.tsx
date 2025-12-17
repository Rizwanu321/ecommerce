// app/(shop)/cart/components/saved-items.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { PriceDisplay } from "@/components/ui/price-display";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  Trash2,
  Heart,
  Clock,
  AlertTriangle,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

interface SavedItemsProps {
  items: any[];
}

export function SavedItems({ items }: SavedItemsProps) {
  const { moveToCart, removeFromCart } = useCartStore();
  const { formatPrice, settings } = useStoreSettings();
  const [movingItems, setMovingItems] = useState<string[]>([]);

  const handleMoveToCart = async (itemId: string) => {
    setMovingItems([...movingItems, itemId]);
    await moveToCart(itemId);
    toast.success("Moved to cart");
    setMovingItems(movingItems.filter((id) => id !== itemId));
  };

  const handleRemove = async (itemId: string) => {
    await removeFromCart(itemId);
    toast.success("Item removed");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border overflow-hidden"
    >
      <div className="p-4 md:p-6 border-b bg-gradient-to-r from-pink-50 to-red-50 dark:from-pink-900/20 dark:to-red-900/20">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-500" />
          Saved for Later
          <Badge variant="secondary" className="text-xs ml-2">
            {items.length}
          </Badge>
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Items you've saved to purchase later
        </p>
      </div>

      <div className="divide-y dark:divide-gray-800">
        <AnimatePresence mode="popLayout">
          {items.map((item, index) => (
            <motion.div
              key={item._id}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                "p-4 md:p-6 transition-all hover:bg-gray-50 dark:hover:bg-gray-800/50",
                movingItems.includes(item._id) && "opacity-50"
              )}
            >
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Product Image */}
                <Link
                  href={`/products/${item.product._id}`}
                  className="flex-shrink-0 mx-auto sm:mx-0"
                >
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 group">
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.name}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    {item.product.stock <= 5 && item.product.stock > 0 && (
                      <div className="absolute top-2 left-2">
                        <Badge
                          variant="secondary"
                          className="text-xs bg-orange-500/90 text-white backdrop-blur-sm"
                        >
                          <Clock className="w-3 h-3 mr-1" />
                          Low Stock
                        </Badge>
                      </div>
                    )}
                  </div>
                </Link>

                {/* Product Details */}
                <div className="flex-1 space-y-2">
                  <Link href={`/products/${item.product._id}`}>
                    <h3 className="font-medium text-sm sm:text-base hover:text-primary transition-colors line-clamp-2">
                      {item.product.name}
                    </h3>
                  </Link>

                  {/* Price and Stock */}
                  <div className="flex items-start justify-between flex-wrap gap-2">
                    <div>
                      <PriceDisplay
                        price={item.product.price}
                        comparePrice={item.product.comparePrice}
                        size="lg"
                        showTax={settings?.tax?.displayTaxSeparately}
                        className="font-bold"
                      />
                      {item.product.comparePrice && (
                        <Badge
                          variant="secondary"
                          className="mt-1 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        >
                          <Sparkles className="h-3 w-3 mr-1" />
                          Save{" "}
                          {formatPrice(
                            item.product.comparePrice - item.product.price
                          )}
                        </Badge>
                      )}
                    </div>

                    {item.product.stock === 0 && (
                      <Badge variant="destructive" className="text-xs">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Out of Stock
                      </Badge>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant={
                        item.product.stock === 0 ? "secondary" : "default"
                      }
                      size="sm"
                      onClick={() => handleMoveToCart(item._id)}
                      disabled={
                        item.product.stock === 0 ||
                        movingItems.includes(item._id)
                      }
                      className="flex-1 sm:flex-none gap-1.5"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {item.product.stock === 0
                        ? "Out of Stock"
                        : "Move to Cart"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemove(item._id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:mr-1.5" />
                      <span className="hidden sm:inline">Remove</span>
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* View All Products CTA */}
      {items.length > 0 && (
        <div className="p-4 border-t bg-gray-50 dark:bg-gray-800/50">
          <Link href="/products">
            <Button variant="ghost" className="w-full group" size="sm">
              Continue Shopping
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      )}
    </motion.div>
  );
}
