import type { Metadata } from "next";
import { Requirements } from "@/components/views/Requirements";

export const metadata: Metadata = { title: "Requirements" };

export default function Page() {
  return <Requirements />;
}
