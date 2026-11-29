import Link from "next/link";

export const metadata = { title: "Manufacturers" };

export default function ManufacturersPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-20">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <p className="eyebrow mt-16">People and organizations</p>
      <h1 className="editorial-serif mt-4 text-6xl">The makers.</h1>
      <p className="mt-6 max-w-xl text-sm leading-7 text-[var(--muted)]">Manufacturer profiles will connect company histories, designers, production eras and documented models.</p>
    </main>
  );
}
