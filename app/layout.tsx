import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BREEZE Engineering Lab", template: "%s · BREEZE Engineering Lab" },
  description:
    "Arun Kumar Gharami's independent engineering workspace for a cooling jacket for people working in extreme heat. Not affiliated with ThermaLabs.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0b1b33", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <WorkspaceProvider>
          <Shell>{children}</Shell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
