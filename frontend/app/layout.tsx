// app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { StoreSettingsProvider } from "@/contexts/store-settings-context";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "E-Commerce Store",
  description: "Your one-stop shop for all your needs",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning data-theme="light">
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          <StoreSettingsProvider>{children}</StoreSettingsProvider>
        </Providers>
      </body>
    </html>
  );
}
