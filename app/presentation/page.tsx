import type { Metadata } from "next";
import { Presentation } from "@/components/views/Presentation";

export const metadata: Metadata = { title: "Presentation and concept brochure" };

export default function Page() {
  return <Presentation />;
}
