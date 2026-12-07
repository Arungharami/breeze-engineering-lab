import type { Metadata } from "next";
import { Concepts } from "@/components/views/Concepts";

export const metadata: Metadata = { title: "Concept comparison" };

export default function Page() {
  return <Concepts />;
}
