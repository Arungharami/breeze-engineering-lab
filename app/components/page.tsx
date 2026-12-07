import type { Metadata } from "next";
import { Components } from "@/components/views/Components";

export const metadata: Metadata = { title: "Component list" };

export default function Page() {
  return <Components />;
}
