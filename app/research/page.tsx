import type { Metadata } from "next";
import { Research } from "@/components/views/Research";

export const metadata: Metadata = { title: "Research intelligence centre" };

export default function Page() {
  return <Research />;
}
