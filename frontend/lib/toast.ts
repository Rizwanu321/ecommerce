// lib/toast.ts
import toast from "react-hot-toast";

export const toastWarning = (message: string, options?: any) => {
  return toast(message, {
    icon: "⚠️",
    style: {
      background: "#FEF3C7",
      color: "#92400E",
    },
    iconTheme: {
      primary: "#F59E0B",
      secondary: "#FEF3C7",
    },
    ...options,
  });
};

export const toastInfo = (message: string, options?: any) => {
  return toast(message, {
    icon: "ℹ️",
    style: {
      background: "#DBEAFE",
      color: "#1E3A8A",
    },
    iconTheme: {
      primary: "#3B82F6",
      secondary: "#DBEAFE",
    },
    ...options,
  });
};

// Export other toast methods for consistency
export { toast };
export const toastSuccess = toast.success;
export const toastError = toast.error;
