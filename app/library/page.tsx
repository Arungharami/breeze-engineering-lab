import type { Metadata } from "next";
import { Library } from "@/components/views/Library";

export const metadata: Metadata = { title: "Component library" };

export default function Page() {
  return <Library />;
}
