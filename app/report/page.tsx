import type { Metadata } from "next";
import { Report } from "@/components/views/Report";

export const metadata: Metadata = { title: "Report" };

export default function Page() {
  return <Report />;
}
