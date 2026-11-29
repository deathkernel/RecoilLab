import Link from "next/link";

export const metadata = { title: "The Archive" };

export default function FirearmsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-20">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <p className="eyebrow mt-16">The collection</p>
      <h1 className="editorial-serif mt-4 text-6xl">The archive</h1>
      <p className="mt-6 max-w-2xl leading-8 text-[var(--muted)]">Browse historical and modern firearm records. The collection will expand as sourced entries complete editorial review.</p>
      <div className="mt-12 border-y border-[var(--line)] py-8">
        <p className="text-sm text-[var(--muted)]">No published entries yet.</p>
        <p className="mt-2 text-xs text-[var(--muted)]">The research and content-management foundation is being built.</p>
      </div>
    </main>
  );
}
