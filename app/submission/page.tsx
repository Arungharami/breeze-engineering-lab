import type { Metadata } from "next";
import { Submission } from "@/components/views/Submission";

export const metadata: Metadata = { title: "Submission centre" };

export default function Page() {
  return <Submission />;
}
