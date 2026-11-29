import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RecoilLab — Armament Codex", template: "%s | RecoilLab" },
  description: "A research-first firearm history codex documenting model records, design, manufacturers, dimensions, variants and source references.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
