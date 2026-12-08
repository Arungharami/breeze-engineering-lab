import type { Metadata } from "next";
import { Board } from "@/components/views/Board";

export const metadata: Metadata = { title: "Tasks, roadmap and gates" };

export default function Page() {
  return <Board />;
}
