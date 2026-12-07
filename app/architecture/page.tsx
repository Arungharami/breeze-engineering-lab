import type { Metadata } from "next";
import { Architecture } from "@/components/views/Architecture";

export const metadata: Metadata = { title: "System architecture" };

export default function Page() {
  return <Architecture />;
}
