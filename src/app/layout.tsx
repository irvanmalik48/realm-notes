import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";
import { CustomCursor } from "@/components/custom-cursor";
import { HistoryTransition } from "@/components/history-transition";
import { OverlayScrollbar } from "@/components/overlay-scrollbar";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SteadyTransition } from "@/components/steady-transition";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: { default: "Realm Notes", template: "%s | Realm Notes" },
  description: "Your private notes, with formulas and pictures.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  initialScale: 1,
  width: "device-width",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A page built in advance could not carry the script nonce of its request
  await connection();
  return (
    <html
      lang="en"
      className={cn("scheme-dark dark", inter.variable, geistMono.variable)}
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <SmoothScroll />
        <OverlayScrollbar />
        <HistoryTransition />
        <SteadyTransition />
        {children}
        <CustomCursor />
      </body>
    </html>
  );
}
