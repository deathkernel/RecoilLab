import type { Metadata } from "next";
import "./globals.css";
import { TacticalHeader } from "@/components/layout/tactical-header";
import { TacticalFooter } from "@/components/layout/tactical-footer";
import { CommandPalette } from "@/components/layout/command-palette";

export const metadata: Metadata = {
  title: { default: "RecoilLab — Armament Codex", template: "%s | RecoilLab" },
  description: "An educational and historical reference archive documenting firearm design, mechanisms, technical records and sources.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <TacticalHeader />
        <CommandPalette />
        {children}
        <TacticalFooter />
      </body>
    </html>
  );
}
