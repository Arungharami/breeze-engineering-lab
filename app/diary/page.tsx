import type { Metadata } from "next";
import { Diary } from "@/components/views/Diary";

export const metadata: Metadata = { title: "Design diary" };

export default function Page() {
  return <Diary />;
}
