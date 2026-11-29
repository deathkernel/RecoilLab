import Link from "next/link";
import { Search } from "lucide-react";

import { FirearmCard } from "@/components/firearms/firearm-card";
import { getFirearms } from "@/lib/api/firearms";

export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  const firearms = await getFirearms(params);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-16 lg:px-10">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <p className="eyebrow mt-16">Search the archive</p>
      <h1 className="editorial-serif mt-4 text-6xl">Find a record.</h1>
      <form action="/search" className="mt-10 flex max-w-3xl items-center border-b border-[var(--line)] py-4 focus-within:border-[var(--accent)]">
        <Search className="mr-3 shrink-0 text-[var(--muted)]" size={19} />
        <input name="q" defaultValue={q} placeholder="Model, manufacturer, country or era..." className="w-full bg-transparent text-lg outline-none placeholder:text-[#696d66]" />
        <button className="ml-4 text-xs tracking-widest text-[var(--accent)]" type="submit">SEARCH</button>
      </form>

      {q.trim() ? (
        <div className="mt-12">
          <p className="mb-6 text-xs tracking-widest text-[var(--muted)]">RESULTS FOR “{q.trim()}”</p>
          {firearms === null ? (
            <p className="border border-[var(--line)] p-6 text-sm text-[var(--muted)]">The archive API is unavailable. Check that the backend is running on port 8000.</p>
          ) : firearms.length === 0 ? (
            <p className="border border-[var(--line)] p-6 text-sm text-[var(--muted)]">No published records matched this search.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm} />)}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-12 text-sm text-[var(--muted)]">Search by a firearm name or words from its historical overview.</p>
      )}
    </main>
  );
}
