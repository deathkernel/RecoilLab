import Link from "next/link";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-20">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <p className="eyebrow mt-16">Search the archive</p>
      <h1 className="editorial-serif mt-4 text-6xl">Find a record.</h1>
      <form action="/search" className="mt-10 flex border-b border-[var(--line)] py-4">
        <input name="q" defaultValue={q ?? ""} placeholder="Model, manufacturer, country or era..." className="w-full bg-transparent text-lg outline-none placeholder:text-[#696d66]" />
        <button className="text-xs tracking-widest text-[var(--accent)]" type="submit">SEARCH</button>
      </form>
      {q ? <p className="mt-8 text-sm text-[var(--muted)]">Search indexing is not connected yet. Query: “{q}”.</p> : null}
    </main>
  );
}
