import type { Metadata, Viewport } from "next";
import { Figtree, Syne } from "next/font/google";
import { PushRegistrar } from "@/components/push-manager";
import { ViewportInsets } from "@/components/viewport-insets";
import "./globals.css";

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const figtree = Figtree({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ShareBetter — share it like you love them",
  description:
    "A private queue for the links spouses send each other, sorted by category and priority.",
  applicationName: "ShareBetter",
  appleWebApp: {
    capable: true,
    title: "ShareBetter",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/sb-logo.jpg",
    apple: "/sb-logo.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffe14a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${figtree.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">
        <PushRegistrar />
        <ViewportInsets />
        {children}
      </body>
    </html>
  );
}
