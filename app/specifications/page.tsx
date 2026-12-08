import type { Metadata } from "next";
import { Specifications } from "@/components/views/Specifications";

export const metadata: Metadata = { title: "Technical specifications" };

export default function Page() {
  return <Specifications />;
}
