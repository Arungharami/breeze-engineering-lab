// Navigation structure shared by the shell and the command palette.
export const NAV_GROUPS: { title: string; items: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    items: [
      { href: "/", label: "Product overview" },
      { href: "/anatomy", label: "Product anatomy" },
      { href: "/studio", label: "3D design studio" },
      { href: "/gallery", label: "Render gallery" },
      { href: "/specifications", label: "Specifications" },
      { href: "/presentation", label: "Presentation" },
    ],
  },
  {
    title: "Programme",
    items: [
      { href: "/mission", label: "Mission control" },
      { href: "/competition", label: "Competition" },
      { href: "/board", label: "Tasks & roadmap" },
      { href: "/requirements", label: "Requirements" },
    ],
  },
  {
    title: "Research & design",
    items: [
      { href: "/research", label: "Research centre" },
      { href: "/concepts", label: "Concept studio" },
      { href: "/architecture", label: "Architecture" },
    ],
  },
  {
    title: "Engineering labs",
    items: [
      { href: "/thermal", label: "Thermal lab" },
      { href: "/power", label: "Electrical lab" },
      { href: "/control", label: "Control simulator" },
      { href: "/twin", label: "Digital twin" },
    ],
  },
  {
    title: "Build & verify",
    items: [
      { href: "/library", label: "Component library" },
      { href: "/components", label: "Bill of materials" },
      { href: "/risk", label: "Risk & FMEA" },
      { href: "/verification", label: "Verification" },
    ],
  },
  {
    title: "Record & submit",
    items: [
      { href: "/diary", label: "Design diary" },
      { href: "/submission", label: "Submission centre" },
      { href: "/report", label: "Report" },
      { href: "/data", label: "Data & privacy" },
    ],
  },
];
export const NAV = NAV_GROUPS.flatMap((g) => g.items);
