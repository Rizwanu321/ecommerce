"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReservationTimerProps {
  expiresAt: string | Date;
  onExpire?: () => void;
  className?: string;
}

export function ReservationTimer({
  expiresAt,
  onExpire,
  className,
}: ReservationTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isWarning, setIsWarning] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const expiryTime = new Date(expiresAt).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const remaining = Math.max(0, expiryTime - now);

      setTimeRemaining(remaining);
      setIsWarning(remaining > 0 && remaining < 3 * 60 * 1000); // Warning at 3 minutes

      if (remaining === 0 && !isExpired) {
        setIsExpired(true);
        onExpire?.();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, onExpire, isExpired]);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  if (isExpired) {
    return (
      <div
        className={cn(
          "flex items-center gap-1 text-xs text-red-600",
          className
        )}
      >
        <AlertTriangle className="h-3 w-3" />
        <span>Reservation expired</span>
      </div>
    );
  }

  return (
    <motion.div
      className={cn(
        "flex items-center gap-1 text-xs",
        isWarning ? "text-amber-600" : "text-gray-500",
        className
      )}
      animate={isWarning ? { scale: [1, 1.05, 1] } : {}}
      transition={{ duration: 1, repeat: isWarning ? Infinity : 0 }}
    >
      <Clock className="h-3 w-3" />
      <span>Reserved for {formatTime(timeRemaining)}</span>
    </motion.div>
  );
}
