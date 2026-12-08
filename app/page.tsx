import type { Metadata } from "next";
import { Landing } from "@/components/views/Landing";

export const metadata: Metadata = {
  title: { absolute: "BREEZE Adaptive Cooling System · Conceptual design" },
  description: "Conceptual wearable cooling system for people working in extreme heat. Independent engineering research project, not affiliated with ThermaLabs.",
};

export default function Page() {
  return <Landing />;
}
