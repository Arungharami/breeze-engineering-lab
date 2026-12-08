import type { Metadata } from "next";
import { Studio } from "@/components/views/Studio";

export const metadata: Metadata = { title: "3D engineering studio" };

export default function Page() {
  return <Studio />;
}
