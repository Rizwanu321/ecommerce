// app/(shop)/checkout/components/shipping-form.tsx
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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  MapPin,
  Truck,
  Clock,
  Zap,
  Package,
  CreditCard,
  Check,
  Plus,
  Home,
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

interface ShippingFormProps {
  onComplete: (data: ShippingFormData) => void;
}

export function ShippingForm({ onComplete }: ShippingFormProps) {
  const { user } = useAuthStore();
  const { settings, formatPrice } = useStoreSettings();
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [showAddressForm, setShowAddressForm] = useState(false);

  // Fetch user addresses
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
    defaultValues: {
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

  // Auto-fill form when an address is selected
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

  // Auto-select default address on load
  useEffect(() => {
    if (userData?.addresses && !selectedAddressId) {
      const defaultAddress = userData.addresses.find(
        (addr: any) => addr.isDefault
      );
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress._id);
      } else if (userData.addresses.length === 1) {
        setSelectedAddressId(userData.addresses[0]._id);
      }
    }
  }, [userData, selectedAddressId]);

  const onSubmit = (data: ShippingFormData) => {
    onComplete(data);
  };

  const shippingMethods = [
    {
      id: "standard",
      name: "Standard Shipping",
      description: "5-7 business days",
      price: settings?.shipping?.isEnabled
        ? formatPrice(settings.shipping.defaultShippingCost || 0)
        : "Free",
      icon: Package,
      color: "text-gray-600",
    },
    {
      id: "express",
      name: "Express Shipping",
      description: "2-3 business days",
      price: formatPrice(15),
      icon: Truck,
      color: "text-blue-600",
    },
    {
      id: "overnight",
      name: "Overnight Shipping",
      description: "Next business day",
      price: formatPrice(35),
      icon: Zap,
      color: "text-purple-600",
    },
  ];

  const hasAddresses = userData?.addresses && userData.addresses.length > 0;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Saved Addresses Section - Enhanced */}
        {hasAddresses && !showAddressForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-2 shadow-lg overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-b-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg shadow-sm">
                      <Home className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-xl">Delivery Address</span>
                  </CardTitle>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowAddressForm(true);
                      setSelectedAddressId(null);
                      form.reset();
                    }}
                    className="gap-2 border-2 hover:bg-blue-50 dark:hover:bg-blue-950/20 hover:border-blue-300 transition-all shadow-sm hover:shadow-md"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">Add New</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <RadioGroup
                  value={selectedAddressId || ""}
                  onValueChange={setSelectedAddressId}
                >
                  <div className="space-y-3">
                    {userData.addresses.map((address: any, idx: number) => (
                      <motion.div
                        key={address._id}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        whileHover={{ scale: 1.01, x: 4 }}
                        whileTap={{ scale: 0.99 }}
                      >
                        <Label
                          htmlFor={address._id}
                          className={cn(
                            "flex items-start gap-4 p-5 rounded-xl border-2 cursor-pointer transition-all duration-200",
                            selectedAddressId === address._id
                              ? "border-primary bg-gradient-to-r from-primary/10 to-blue-500/10 shadow-lg ring-2 ring-primary/30"
                              : "border-gray-200 dark:border-gray-800 hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800/50 shadow-sm hover:shadow-md"
                          )}
                        >
                          <RadioGroupItem
                            value={address._id}
                            id={address._id}
                            className="mt-1.5"
                          />
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-base text-gray-900 dark:text-gray-100">
                                {address.fullName}
                              </p>
                              {address.isDefault && (
                                <Badge className="text-xs bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0">
                                  <Check className="h-3 w-3 mr-1" />
                                  Default
                                </Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                              <p className="font-medium">{address.street}</p>
                              <p>{address.city}, {address.state} {address.zipCode}</p>
                              <div className="flex items-center gap-2 pt-1">
                                <div className="p-1 bg-blue-100 dark:bg-blue-900/30 rounded">
                                  <svg className="h-3 w-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                                  </svg>
                                </div>
                                <span className="font-mono text-gray-600 dark:text-gray-400">{address.phone}</span>
                              </div>
                            </div>
                          </div>
                          {selectedAddressId === address._id && (
                            <div className="flex-shrink-0">
                              <div className="p-1.5 bg-primary rounded-full">
                                <Check className="h-4 w-4 text-white" />
                              </div>
                            </div>
                          )}
                        </Label>
                      </motion.div>
                    ))}
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Address Form */}
        <AnimatePresence>
          {(!hasAddresses || showAddressForm) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-6"
            >
              {/* Contact Information - Enhanced */}
              <Card className="border-2 shadow-lg overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border-b-2">
                  <CardTitle className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg shadow-sm">
                      <User className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-xl">Contact Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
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

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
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
                  </div>
                </CardContent>
              </Card>

              {/* Shipping Address - Enhanced */}
              <Card className="border-2 shadow-lg overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-b-2">
                  <CardTitle className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg shadow-sm">
                      <MapPin className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-xl">Delivery Address</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Street Address</FormLabel>
                        <FormControl>
                          <Input placeholder="123 Main St" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                          <FormLabel>State/Province</FormLabel>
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
                          <FormLabel>ZIP/Postal Code</FormLabel>
                          <FormControl>
                            <Input placeholder="10001" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="country"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="US">United States</SelectItem>
                            <SelectItem value="CA">Canada</SelectItem>
                            <SelectItem value="UK">United Kingdom</SelectItem>
                            <SelectItem value="AU">Australia</SelectItem>
                            <SelectItem value="IN">India</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {hasAddresses && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowAddressForm(false);
                        const defaultAddr = userData.addresses.find(
                          (a: any) => a.isDefault
                        );
                        if (defaultAddr) {
                          setSelectedAddressId(defaultAddr._id);
                        }
                      }}
                      className="w-full"
                    >
                      <Home className="h-4 w-4 mr-2" />
                      Use Saved Address
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Shipping Method - Enhanced Amazon/Flipkart Style */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="border-2 shadow-lg overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30 border-b-2">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg shadow-sm">
                  <Truck className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl">Shipping Method</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <FormField
                control={form.control}
                name="shippingMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="space-y-3"
                      >
                        {shippingMethods.map((method, idx) => (
                          <motion.div
                            key={method.id}
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: 0.3 + (idx * 0.1) }}
                            whileHover={{ scale: 1.01, x: 4 }}
                            whileTap={{ scale: 0.99 }}
                          >
                            <Label
                              htmlFor={method.id}
                              className={cn(
                                "flex items-center justify-between p-5 rounded-xl border-2 cursor-pointer transition-all duration-200",
                                field.value === method.id
                                  ? "border-primary bg-gradient-to-r from-primary/10 to-blue-500/10 shadow-lg ring-2 ring-primary/30"
                                  : "border-gray-200 dark:border-gray-800 hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800/50 shadow-sm hover:shadow-md"
                              )}
                            >
                              <div className="flex items-center space-x-4">
                                <RadioGroupItem
                                  value={method.id}
                                  id={method.id}
                                />
                                <div className={cn(
                                  "p-3 rounded-xl transition-all",
                                  field.value === method.id 
                                    ? "bg-gradient-to-br from-primary/20 to-blue-500/20" 
                                    : "bg-gray-100 dark:bg-gray-800"
                                )}>
                                  <method.icon
                                    className={cn(
                                      "h-6 w-6",
                                      field.value === method.id ? "text-primary" : method.color
                                    )}
                                  />
                                </div>
                                <div>
                                  <p className="font-bold text-base text-gray-900 dark:text-gray-100">
                                    {method.name}
                                  </p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <Clock className="h-3 w-3 text-muted-foreground" />
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      {method.description}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-lg text-gray-900 dark:text-gray-100">
                                  {method.price}
                                </p>
                                {method.id === "standard" && (
                                  <Badge variant="secondary" className="text-xs mt-1">
                                    Most Popular
                                  </Badge>
                                )}
                              </div>
                            </Label>
                          </motion.div>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Button 
            type="submit" 
            size="lg" 
            className="w-full h-14 text-base font-bold shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90"
          >
            <span>Continue to Payment</span>
            <CreditCard className="ml-2 h-5 w-5" />
            <motion.span
              className="ml-1"
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              →
            </motion.span>
          </Button>
        </motion.div>
      </form>
    </Form>
  );
}
