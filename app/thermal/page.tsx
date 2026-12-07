import type { Metadata } from "next";
import { Thermal } from "@/components/views/Thermal";

export const metadata: Metadata = { title: "Thermal feasibility" };

export default function Page() {
  return <Thermal />;
}
