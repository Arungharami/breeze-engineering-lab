import type { Metadata } from "next";
import { Gallery } from "@/components/views/Gallery";

export const metadata: Metadata = { title: "Render gallery" };

export default function Page() {
  return <Gallery />;
}
