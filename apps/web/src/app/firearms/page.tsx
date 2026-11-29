import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Database, Search } from "lucide-react";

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
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="text-sm font-semibold tracking-[.18em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/" className="inline-flex items-center gap-2 text-xs text-[var(--muted)] transition hover:text-[var(--accent)]"><ArrowLeft size={13}/> Back to home</Link>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1500px] px-6 py-12 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--line)] pb-8">
          <div>
            <p className="eyebrow flex items-center gap-2"><Database size={13}/> RecoilLab / Archive</p>
            <h1 className="mt-5 text-5xl font-semibold tracking-[-.055em] sm:text-6xl">Firearms archive</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">Historical and modern firearm records, with model-specific documentation, technical data and references.</p>
          </div>
          <div className="pb-1">
            <p className="font-mono text-3xl text-[var(--accent)]">{firearms === null ? "—" : String(firearms.length).padStart(2,"0")}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">Published records</p>
          </div>
        </div>

        <form action="/firearms" className="my-8 flex max-w-3xl items-center border border-[var(--line)] bg-[var(--surface)] p-2 focus-within:border-[var(--accent)]">
          <Search size={17} className="mx-3 shrink-0 text-[var(--muted)]"/>
          <input name="q" defaultValue={filters.q} placeholder="Search model, manufacturer or historical context…" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[#69766c]"/>
          {filters.category ? <input type="hidden" name="category" value={filters.category}/> : null}
          {filters.country ? <input type="hidden" name="country" value={filters.country}/> : null}
          {filters.manufacturer ? <input type="hidden" name="manufacturer" value={filters.manufacturer}/> : null}
          <button type="submit" className="px-4 py-3 text-xs font-semibold text-[var(--accent)] transition hover:text-white">Search <ArrowUpRight size={13} className="ml-1 inline"/></button>
        </form>

        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm font-medium">Archive entries</p>
          <p className="text-xs text-[var(--muted)]">{hasFilters ? "Filtered results" : "All public records"}</p>
        </div>

        {firearms === null ? (
          <div className="hud-empty">
            <h2 className="text-lg font-semibold">Archive unavailable</h2>
            <p className="mt-3 text-sm leading-7">The archive API could not be reached. Check that the FastAPI service is running at 127.0.0.1:8000, then refresh.</p>
          </div>
        ) : firearms.length === 0 ? (
          <div className="hud-empty">
            <p className="text-xs text-[var(--muted)]">{hasFilters ? "No matching records" : "Research in progress"}</p>
            <h2 className="mt-3 text-xl font-semibold">{hasFilters ? "No entry matched this search." : "The collection is being assembled."}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7">Only reviewed records are public. Historical claims and research references are checked before an entry is added to the archive.</p>
            {hasFilters ? <Link href="/firearms" className="mt-5 inline-flex items-center gap-2 text-sm text-[var(--accent)]">Clear filters <ArrowUpRight size={13}/></Link> : null}
          </div>
        ) : (
          <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
            {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm}/>)}
          </div>
        )}

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)]">
          <span>RecoilLab / Research archive</span>
          <span>No sales · Source-led information</span>
        </footer>
      </div>
    </main>
  );
}
