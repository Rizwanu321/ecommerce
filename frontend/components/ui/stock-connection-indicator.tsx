import { useCartStockUpdates } from "@/hooks/useCartStockUpdates";
import { Wifi, WifiOff } from "lucide-react";

export function StockConnectionIndicator() {
  const { isConnected } = useCartStockUpdates();

  if (isConnected) {
    return (
      <div className="flex items-center gap-1 text-xs text-green-600">
        <Wifi className="h-3 w-3" />
        <span>Live updates</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 text-xs text-gray-500">
      <WifiOff className="h-3 w-3" />
      <span>Offline</span>
    </div>
  );
}
