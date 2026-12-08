import type { Metadata } from "next";
import { Risk } from "@/components/views/Risk";

export const metadata: Metadata = { title: "Risk register and FMEA" };

export default function Page() {
  return <Risk />;
}
