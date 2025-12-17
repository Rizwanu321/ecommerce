// frontend/app/(shop)/cart/components/empty-cart.tsx
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";

export function EmptyCart() {
  return (
    <Card className="max-w-md mx-auto text-center py-12">
      <CardHeader>
        <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <CardTitle>Your cart is empty</CardTitle>
        <CardDescription>Add some items to get started.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          <Link href="/shop">Start Shopping</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
