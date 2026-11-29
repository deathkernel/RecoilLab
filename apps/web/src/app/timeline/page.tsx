import Link from "next/link";

export const metadata = { title: "Timeline" };

export default function TimelinePage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-20">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <p className="eyebrow mt-16">Chronology</p>
      <h1 className="editorial-serif mt-4 text-6xl">Through time.</h1>
      <p className="mt-6 max-w-xl text-sm leading-7 text-[var(--muted)]">A sourced chronology of firearm history will appear here as dated events are researched and reviewed.</p>
    </main>
  );
}
