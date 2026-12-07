import type { Metadata } from "next";
import { Control } from "@/components/views/Control";

export const metadata: Metadata = { title: "Control system simulator" };

export default function Page() {
  return <Control />;
}
