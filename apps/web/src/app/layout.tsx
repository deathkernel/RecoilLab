import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "RecoilLab — The Encyclopedia of Firearms",
    template: "%s | RecoilLab",
  },
  description:
    "A research-first encyclopedia documenting the history, development and context of historical and modern firearms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
