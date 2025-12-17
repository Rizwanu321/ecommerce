"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Users,
  BarChart3,
  Settings,
  Store,
  Package2,
  Image,
  Sparkles,
  TrendingUp,
  FileText,
  History,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const navItems = [
  {
    title: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    color: "blue",
  },
  {
    title: "Products",
    href: "/admin/products",
    icon: Package,
    color: "purple",
  },
  {
    title: "Categories",
    href: "/admin/categories",
    icon: Tags,
    color: "green",
  },
  {
    title: "Orders",
    href: "/admin/orders",
    icon: ShoppingCart,
    color: "orange",
    badge: 3,
  },
  {
    title: "Users",
    href: "/admin/users",
    icon: Users,
    color: "cyan",
  },
  {
    title: "Stock Analytics",
    href: "/admin/analytics/stock",
    icon: BarChart3,
    color: "violet",
    subItems: [
      {
        title: "Overview",
        href: "/admin/analytics/stock",
        icon: TrendingUp,
      },
      {
        title: "Stock History",
        href: "/admin/analytics/stock/history",
        icon: History,
      },
      {
        title: "Reports",
        href: "/admin/analytics/stock/reports",
        icon: FileText,
      },
    ],
  },
  {
    title: "Carousel",
    href: "/admin/carousel",
    icon: Image,
    color: "pink",
  },
  {
    title: "Settings",
    href: "/admin/settings",
    icon: Settings,
    color: "gray",
  },
];

const colorMap: Record<
  string,
  { gradient: string; light: string; glow: string }
> = {
  blue: {
    gradient: "from-blue-500 to-indigo-500",
    light: "bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400",
    glow: "shadow-blue-500/20",
  },
  purple: {
    gradient: "from-purple-500 to-pink-500",
    light:
      "bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400",
    glow: "shadow-purple-500/20",
  },
  green: {
    gradient: "from-green-500 to-emerald-500",
    light:
      "bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400",
    glow: "shadow-green-500/20",
  },
  orange: {
    gradient: "from-orange-500 to-red-500",
    light:
      "bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400",
    glow: "shadow-orange-500/20",
  },
  cyan: {
    gradient: "from-cyan-500 to-blue-500",
    light: "bg-cyan-50 dark:bg-cyan-950/20 text-cyan-600 dark:text-cyan-400",
    glow: "shadow-cyan-500/20",
  },
  violet: {
    gradient: "from-violet-500 to-purple-500",
    light:
      "bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400",
    glow: "shadow-violet-500/20",
  },
  pink: {
    gradient: "from-pink-500 to-rose-500",
    light: "bg-pink-50 dark:bg-pink-950/20 text-pink-600 dark:text-pink-400",
    glow: "shadow-pink-500/20",
  },
  gray: {
    gradient: "from-gray-500 to-slate-500",
    light: "bg-gray-50 dark:bg-gray-950/20 text-gray-600 dark:text-gray-400",
    glow: "shadow-gray-500/20",
  },
};

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({ isOpen = true, onClose }: AdminSidebarProps) {
  const pathname = usePathname();

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Gradient Header */}
      <div className="relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600" />
        <div className="relative p-5">
          <Link href="/admin" className="flex items-center gap-2.5 group">
            <div className="p-2.5 bg-white/20 backdrop-blur-sm rounded-xl group-hover:scale-110 transition-all duration-300 shadow-lg">
              <Store className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Admin Panel</h2>
              <p className="text-xs text-blue-100">Manage your store</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Navigation - No scroll, all items visible */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(item.href));

          const colors = colorMap[item.color];

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-white dark:bg-gray-800 shadow-lg"
                  : "hover:bg-white/80 dark:hover:bg-gray-800/80 hover:shadow-md"
              )}
            >
              {/* Active Indicator */}
              {isActive && (
                <div
                  className={cn(
                    "absolute left-0 top-1/2 -translate-y-1/2 w-1 h-10 rounded-r-full bg-gradient-to-b",
                    colors.gradient
                  )}
                />
              )}

              {/* Icon */}
              <div
                className={cn(
                  "p-2 rounded-lg transition-all duration-300 flex-shrink-0",
                  isActive
                    ? `bg-gradient-to-br ${colors.gradient} text-white shadow-lg ${colors.glow}`
                    : colors.light
                )}
              >
                <Icon className="h-4.5 w-4.5" />
              </div>

              {/* Text */}
              <span
                className={cn(
                  "flex-1 transition-colors font-medium",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              >
                {item.title}
              </span>

              {/* Badge */}
              {item.badge && (
                <Badge className="bg-gradient-to-r from-red-500 to-pink-500 text-white border-0 shadow-md">
                  {item.badge}
                </Badge>
              )}

              {/* Trending Indicator for Active */}
              {isActive && (
                <TrendingUp className="h-4 w-4 text-muted-foreground/50" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="flex-shrink-0 p-3 border-t bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3 text-blue-500" />
          <span className="font-medium">v1.0.0</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar - Fixed position */}
      <aside className="hidden lg:block fixed left-0 top-16 bottom-0 w-72 border-r bg-gradient-to-b from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar - Overlay */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 bg-gradient-to-b from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 border-r transition-transform duration-300 ease-in-out lg:hidden shadow-2xl",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Spacer for fixed sidebar (desktop only) */}
      <div className="hidden lg:block w-72 flex-shrink-0" />
    </>
  );
}
