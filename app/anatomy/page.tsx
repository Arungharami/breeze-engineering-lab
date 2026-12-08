import type { Metadata } from "next";
import { Anatomy } from "@/components/views/Anatomy";

export const metadata: Metadata = { title: "Product anatomy" };

export default function Page() {
  return <Anatomy />;
}
