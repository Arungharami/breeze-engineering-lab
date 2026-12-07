import type { Metadata } from "next";
import { Power } from "@/components/views/Power";

export const metadata: Metadata = { title: "Electrical budget" };

export default function Page() {
  return <Power />;
}
