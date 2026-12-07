import type { Metadata } from "next";
import { Verification } from "@/components/views/Verification";

export const metadata: Metadata = { title: "Verification and deliverables" };

export default function Page() {
  return <Verification />;
}
