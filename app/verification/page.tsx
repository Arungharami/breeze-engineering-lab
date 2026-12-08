import type { Metadata } from "next";
import { Verification } from "@/components/views/Verification";

export const metadata: Metadata = { title: "Verification and traceability" };

export default function Page() {
  return <Verification />;
}
