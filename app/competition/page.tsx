import type { Metadata } from "next";
import { Competition } from "@/components/views/Competition";

export const metadata: Metadata = { title: "Competition management" };

export default function Page() {
  return <Competition />;
}
