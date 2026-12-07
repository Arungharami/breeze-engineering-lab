import type { Metadata } from "next";
import { Data } from "@/components/views/Data";

export const metadata: Metadata = { title: "Data and privacy" };

export default function Page() {
  return <Data />;
}
