"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Clock } from "lucide-react";
import { motion } from "framer-motion";

interface ExpirationWarningProps {
  itemsAboutToExpire: Array<{
    name: string;
    expiresIn: number;
  }>;
}

export function ExpirationWarning({
  itemsAboutToExpire,
}: ExpirationWarningProps) {
  if (itemsAboutToExpire.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="mb-4"
    >
      <Alert className="border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 animate-pulse" />
            <span className="font-medium">
              {itemsAboutToExpire.length} item
              {itemsAboutToExpire.length > 1 ? "s" : ""}
              {itemsAboutToExpire.length > 1 ? " are" : " is"} about to expire
            </span>
          </div>
          <ul className="mt-2 text-sm space-y-1">
            {itemsAboutToExpire.map((item, index) => (
              <li key={index}>
                {item.name} - expires in {Math.floor(item.expiresIn / 60)}m{" "}
                {item.expiresIn % 60}s
              </li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>
    </motion.div>
  );
}
