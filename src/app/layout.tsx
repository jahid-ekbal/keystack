import type { Metadata } from "next";
import ThemeProvider from "@/components/Providers/ThemeProvider";
import { CipherBootLoader } from "@/components/ui/CipherBootLoader";
import { ScrollTelemetryHUD } from "@/components/ui/ScrollTelemetryHUD";
import { TacticalCursor } from "@/components/ui/TacticalCursor";
import { ibmMono, jakartaSans, urbanistHeading } from "@/lib/fonts";
import { LayoutProps } from "@/lib/types";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "KeyStack | Self-Hosted Software Licensing & Auth",
  description:
    "Open-source, zero-fee software licensing, Ed25519 signing, HWID locking, and client telemetry platform.",
  manifest: "/assets/favicon/site.webmanifest",
  icons: {
    icon: [
      { url: "/assets/favicon/favicon.svg", type: "image/svg+xml" },
      { url: "/assets/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/assets/favicon/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "KeyStack | Software Licensing & Auth Engine",
    description:
      "Self-hosted software licensing, Ed25519 signatures, offline .lic files, and real-time client telemetry.",
    images: [{ url: "/assets/images/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "KeyStack | Software Licensing & Auth Engine",
    images: ["/assets/images/og-image.png"],
  },
};

const RootLayout = ({ children }: LayoutProps) => {
  return (
    <html
      lang="en"
      className={cn(
        "antialiased",
        jakartaSans.variable,
        ibmMono.variable,
        urbanistHeading.variable,
      )}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <ScrollTelemetryHUD />
          <CipherBootLoader />
          <TacticalCursor />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
};

export default RootLayout;
