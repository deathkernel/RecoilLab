import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Search } from "lucide-react";

import { FirearmCard } from "@/components/firearms/firearm-card";
import { getFirearms } from "@/lib/api/firearms";

type SearchParams = {
  q?: string;
  category?: string;
  country?: string;
  manufacturer?: string;
};

export const metadata = { title: "Firearms Archive" };

export default async function FirearmsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = await searchParams;
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.category) query.set("category", filters.category);
  if (filters.country) query.set("country", filters.country);
  if (filters.manufacturer) query.set("manufacturer", filters.manufacturer);

  const firearms = await getFirearms(query);
  const hasFilters = query.size > 0;

  return (
    <main className="game-shell min-h-screen">
      <header className="hud-topbar">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-sm font-semibold tracking-[.16em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <div className="flex items-center gap-5"><Link href="/compare" className="text-sm text-[var(--accent)] transition hover:text-[var(--foreground)]">Compare models</Link><Link href="/" className="text-sm text-[var(--muted)] transition hover:text-[var(--foreground)]"><ArrowLeft size={13} className="mr-1 inline"/> Home</Link></div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="text-sm text-[var(--muted)]">RecoilLab / Archive</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-5 border-b border-[var(--line)] pb-7">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-.05em] sm:text-5xl">Firearms archive</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">Historical and modern firearm records, with model-specific documentation, technical data and references.</p>
          </div>
          <p className="font-mono text-sm text-[var(--muted)]">{firearms === null ? "—" : `${firearms.length} records`}</p>
        </div>

        <form action="/firearms" className="my-8 flex max-w-2xl items-center border-b border-[var(--line)] py-3 focus-within:border-[var(--accent)]">
          <Search size={16} className="mr-3 shrink-0 text-[var(--muted)]"/>
          <input name="q" defaultValue={filters.q} placeholder="Search model, manufacturer or historical context…" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[var(--foreground)] outline-none placeholder:text-[#69766c]"/>
          {filters.category ? <input type="hidden" name="category" value={filters.category}/> : null}
          {filters.country ? <input type="hidden" name="country" value={filters.country}/> : null}
          {filters.manufacturer ? <input type="hidden" name="manufacturer" value={filters.manufacturer}/> : null}
          <button type="submit" className="px-2 py-2 text-sm text-[var(--accent)] hover:text-white">Search <ArrowUpRight size={13} className="ml-1 inline"/></button>
        </form>

        {firearms === null ? (
          <p className="py-8 text-sm text-[var(--muted)]">The archive is unavailable. Check that the API is running and refresh.</p>
        ) : firearms.length === 0 ? (
          <div className="border-t border-[var(--line)] py-8">
            <h2 className="text-lg font-medium">{hasFilters ? "No matching records" : "The collection is being assembled"}</h2>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">Only reviewed records are published. Try another search or return to the full archive.</p>
            {hasFilters ? <Link href="/firearms" className="mt-4 inline-block text-sm text-[var(--accent)]">Clear search</Link> : null}
          </div>
        ) : (
          <div className="border-t border-[var(--line)]">
            {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm}/>)}
          </div>
        )}

        <footer className="mt-16 border-t border-[var(--line)] pt-5 text-xs text-[var(--muted)]">
          RecoilLab · Independent firearm history and research archive
        </footer>
      </div>
    </main>
  );
}
