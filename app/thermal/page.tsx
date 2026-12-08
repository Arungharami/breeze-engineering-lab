import type { Metadata } from "next";
import { Thermal } from "@/components/views/Thermal";

import { Screening } from "@/components/views/Screening";

export const metadata: Metadata = { title: "Thermal feasibility" };

export default function Page() {
  return <><Thermal /><Screening /></>;
}
