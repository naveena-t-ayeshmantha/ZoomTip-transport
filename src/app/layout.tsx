import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "ZoomTIP - Pay first. Board without waiting.", template: "%s | ZoomTIP" },
  description:
    "Track buses live, pick your seat and book online. Show your QR code or OTP to the conductor and board without waiting.",
};

export const viewport: Viewport = {
  themeColor: "#f8f8fc",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="flex min-h-full flex-col overflow-x-clip">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
