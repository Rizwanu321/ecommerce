"use client";

import { motion } from "framer-motion";
import { Wifi, WifiOff } from "lucide-react";

interface RealTimeIndicatorProps {
  isConnected: boolean;
  size?: "sm" | "md" | "lg";
}

export function RealTimeIndicator({
  isConnected,
  size = "sm",
}: RealTimeIndicatorProps) {
  const sizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center gap-1.5"
    >
      {isConnected ? (
        <>
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="relative"
          >
            <Wifi className={`${sizes[size]} text-green-500`} />
            <div className="absolute inset-0 bg-green-500 blur-sm opacity-50" />
          </motion.div>
          <span className="text-xs text-green-600 dark:text-green-400">
            Live updates active
          </span>
        </>
      ) : (
        <>
          <WifiOff className={`${sizes[size]} text-gray-400`} />
          <span className="text-xs text-gray-500">Updates paused</span>
        </>
      )}
    </motion.div>
  );
}
