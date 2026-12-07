import type { Metadata } from "next";
import { Concepts } from "@/components/views/Concepts";

export const metadata: Metadata = { title: "Concept studio" };

export default function Page() {
  return <Concepts />;
}
