import type { Metadata } from "next";
import { Overview } from "@/components/views/Overview";

export const metadata: Metadata = { title: "Mission control" };

export default function Page() {
  return <Overview />;
}
