import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BREEZE Engineering Lab", template: "%s · BREEZE Engineering Lab" },
  applicationName: "BREEZE Engineering Lab",
  description:
    "BREEZE Adaptive Cooling System: wearable thermal management and engineering research platform. Arun Kumar Gharami's independent project; not affiliated with ThermaLabs.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0b1220", width: "device-width", initialScale: 1 };

const THEME_SCRIPT = `try{var t=localStorage.getItem("breeze-lab:theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved or system theme before paint to avoid a flash. Static string, no user data. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <WorkspaceProvider>
          <Shell>{children}</Shell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
