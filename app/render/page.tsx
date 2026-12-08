import type { Metadata } from "next";
import { RenderLab } from "@/components/RenderLab";

export const metadata: Metadata = { title: "Render target", robots: { index: false, follow: false } };

export default function Page() {
  return <RenderLab />;
}
