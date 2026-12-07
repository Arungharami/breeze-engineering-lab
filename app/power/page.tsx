import type { Metadata } from "next";
import { Power } from "@/components/views/Power";

export const metadata: Metadata = { title: "Electrical lab" };

export default function Page() {
  return <Power />;
}
