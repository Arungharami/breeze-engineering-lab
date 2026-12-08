import type { Metadata } from "next";
import { Twin } from "@/components/views/Twin";

export const metadata: Metadata = { title: "Conceptual digital twin" };

export default function Page() {
  return <Twin />;
}
