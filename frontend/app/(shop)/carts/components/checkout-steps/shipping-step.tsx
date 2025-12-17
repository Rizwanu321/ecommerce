// app/(shop)/cart/components/checkout-steps/shipping-step.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuthStore } from "@/store/auth.store";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { motion } from "framer-motion";
import {
  MapPin,
  Truck,
  Clock,
  Zap,
  ChevronRight,
  Plus,
  Check,
  Package,
  Home,
  Building,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/contexts/store-settings-context";

const shippingSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  zipCode: z.string().min(5, "ZIP code must be at least 5 digits"),
  country: z.string().min(1, "Country is required"),
  shippingMethod: z.enum(["standard", "express", "overnight"]),
});

type ShippingFormData = z.infer<typeof shippingSchema>;

interface ShippingStepProps {
  onNext: (data: ShippingFormData) => void;
  initialData?: ShippingFormData | null;
}

export function ShippingStep({ onNext, initialData }: ShippingStepProps) {
  const { user } = useAuthStore();
  const { settings, formatPrice } = useStoreSettings();
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [showNewAddress, setShowNewAddress] = useState(false);

  const { data: userData } = useQuery({
    queryKey: ["user-profile"],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await api.get("/users/profile");
      return data.user;
    },
    enabled: !!user,
  });

  const form = useForm<ShippingFormData>({
    resolver: zodResolver(shippingSchema),
    defaultValues: initialData || {
      fullName: "",
      email: user?.email || "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      country: "US",
      shippingMethod: "standard",
    },
  });

  useEffect(() => {
    if (selectedAddressId && userData?.addresses) {
      const selectedAddress = userData.addresses.find(
        (addr: any) => addr._id === selectedAddressId
      );
      if (selectedAddress) {
        form.setValue("fullName", selectedAddress.fullName);
        form.setValue("phone", selectedAddress.phone);
        form.setValue("address", selectedAddress.street);
        form.setValue("city", selectedAddress.city);
        form.setValue("state", selectedAddress.state);
        form.setValue("zipCode", selectedAddress.zipCode);
        form.setValue("country", selectedAddress.country);
      }
    }
  }, [selectedAddressId, userData, form]);

  const shippingMethods = [
    {
      id: "standard",
      name: "Standard Delivery",
      description: "5-7 business days",
      price: settings?.shipping?.defaultShippingCost || 0,
      icon: Package,
      badge: "Most Popular",
      color: "from-blue-500 to-blue-600",
    },
    {
      id: "express",
      name: "Express Delivery",
      description: "2-3 business days",
      price: 15,
      icon: Truck,
      badge: "Faster",
      color: "from-purple-500 to-purple-600",
    },
    {
      id: "overnight",
      name: "Overnight Delivery",
      description: "Next business day",
      price: 35,
      icon: Zap,
      badge: "Fastest",
      color: "from-orange-500 to-orange-600",
    },
  ];

  const addressTypes = [
    { id: "home", icon: Home, label: "Home" },
    { id: "office", icon: Building, label: "Office" },
    { id: "other", icon: MapPin, label: "Other" },
  ];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onNext)} className="space-y-6">
        {/* Saved Addresses */}
        {userData?.addresses &&
          userData.addresses.length > 0 &&
          !showNewAddress && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Select delivery address
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowNewAddress(true);
                    setSelectedAddressId(null);
                    form.reset();
                  }}
                  className="gap-1"
                >
                  <Plus className="h-3 w-3" />
                  Add New
                </Button>
              </div>

              <div className="grid gap-3">
                {userData.addresses.map((address: any) => (
                  <motion.div
                    key={address._id}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setSelectedAddressId(address._id)}
                    className={cn(
                      "relative p-4 rounded-xl border-2 cursor-pointer transition-all",
                      selectedAddressId === address._id
                        ? "border-primary bg-primary/5 shadow-md"
                        : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {address.fullName}
                          </span>
                          {address.isDefault && (
                            <Badge variant="secondary" className="text-xs">
                              Default
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {address.street}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {address.city}, {address.state} {address.zipCode}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {address.phone}
                        </p>
                      </div>
                      {selectedAddressId === address._id && (
                        <div className="absolute top-4 right-4">
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-6 h-6 bg-primary rounded-full flex items-center justify-center"
                          >
                            <Check className="h-4 w-4 text-white" />
                          </motion.div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

        {/* New Address Form */}
        {(!userData?.addresses ||
          userData.addresses.length === 0 ||
          showNewAddress) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {showNewAddress && (
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Add new address</h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowNewAddress(false);
                    if (userData?.addresses?.[0]) {
                      setSelectedAddressId(userData.addresses[0]._id);
                    }
                  }}
                >
                  Cancel
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Street Address</FormLabel>
                    <FormControl>
                      <Input placeholder="123 Main St" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input placeholder="New York" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>State</FormLabel>
                    <FormControl>
                      <Input placeholder="NY" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="zipCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ZIP Code</FormLabel>
                    <FormControl>
                      <Input placeholder="10001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="john@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </motion.div>
        )}

        {/* Shipping Methods */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          <h3 className="text-lg font-semibold">Choose delivery speed</h3>

          <FormField
            control={form.control}
            name="shippingMethod"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="grid gap-3"
                  >
                    {shippingMethods.map((method) => {
                      const Icon = method.icon;
                      return (
                        <motion.div
                          key={method.id}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                        >
                          <Label
                            htmlFor={method.id}
                            className={cn(
                              "relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all overflow-hidden group",
                              field.value === method.id
                                ? "border-primary bg-primary/5"
                                : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"
                            )}
                          >
                            <div className="flex items-center gap-4">
                              <RadioGroupItem
                                value={method.id}
                                id={method.id}
                                className="sr-only"
                              />
                              <div
                                className={cn(
                                  "w-12 h-12 rounded-lg bg-gradient-to-br flex items-center justify-center",
                                  method.color
                                )}
                              >
                                <Icon className="h-6 w-6 text-white" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium">{method.name}</p>
                                  {method.badge && (
                                    <Badge
                                      variant="secondary"
                                      className="text-xs"
                                    >
                                      {method.badge}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {method.description}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-lg">
                                {method.price === 0
                                  ? "FREE"
                                  : formatPrice(method.price)}
                              </p>
                              {method.id === "standard" &&
                                method.price === 0 && (
                                  <p className="text-xs text-green-600 dark:text-green-400">
                                    Save $
                                    {settings?.shipping?.defaultShippingCost ||
                                      0}
                                  </p>
                                )}
                            </div>

                            {field.value === method.id && (
                              <motion.div
                                layoutId="selected-shipping"
                                className="absolute inset-0 bg-primary/10 -z-10"
                              />
                            )}
                          </Label>
                        </motion.div>
                      );
                    })}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </motion.div>

        <Button type="submit" size="lg" className="w-full gap-2">
          Continue to Payment
          <ChevronRight className="h-5 w-5" />
        </Button>
      </form>
    </Form>
  );
}
