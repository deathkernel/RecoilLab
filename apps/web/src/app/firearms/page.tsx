import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";

import { getFirearms } from "@/lib/api/firearms";

type SearchParams = {
  q?: string;
  category?: string;
  country?: string;
  manufacturer?: string;
};

export const metadata = { title: "The Archive" };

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
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-12 lg:px-10">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <header className="mt-16 grid gap-8 border-b border-[var(--line)] pb-10 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="eyebrow">Documentary index</p>
          <h1 className="editorial-serif mt-4 text-6xl sm:text-7xl">The archive.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)]">An alphabetical and historical index of documented firearm models, manufacturers and design eras. Each entry is a research record, not a product listing.</p>
        </div>
        <div className="md:text-right">
          <p className="editorial-serif text-4xl">{firearms === null ? "—" : firearms.length}</p>
          <p className="mt-1 text-[.62rem] uppercase tracking-[.16em] text-[var(--muted)]">Published records</p>
        </div>
      </header>

      <form action="/firearms" className="my-8 flex max-w-3xl items-center border-b border-[var(--line)] py-4 focus-within:border-[var(--accent)]">
        <Search size={17} className="mr-3 shrink-0 text-[var(--muted)]" />
        <input name="q" defaultValue={filters.q} placeholder="Search by model, manufacturer or historical context…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#696d66]" />
        {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
        {filters.country ? <input type="hidden" name="country" value={filters.country} /> : null}
        {filters.manufacturer ? <input type="hidden" name="manufacturer" value={filters.manufacturer} /> : null}
        <button type="submit" className="ml-4 text-xs tracking-widest text-[var(--accent)] hover:text-white">SEARCH <ArrowUpRight size={13} className="inline" /></button>
      </form>

      {firearms === null ? (
        <div className="border-y border-[var(--line)] py-10">
          <h2 className="editorial-serif text-2xl">The archive is temporarily unavailable.</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Check that the FastAPI service is running at 127.0.0.1:8000, then refresh this page.</p>
        </div>
      ) : firearms.length === 0 ? (
        <div className="border-y border-[var(--line)] py-10">
          <p className="eyebrow">{hasFilters ? "No matching records" : "Research in progress"}</p>
          <h2 className="editorial-serif mt-4 text-3xl">{hasFilters ? "No entry matched this search." : "The collection is being assembled."}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">Only reviewed records are made public. Historical claims and source references are checked before an entry is added to the archive.</p>
          {hasFilters ? <Link href="/firearms" className="mt-6 inline-block text-xs tracking-widest text-[var(--accent)]">CLEAR SEARCH →</Link> : null}
        </div>
      ) : (
        <section aria-label="Published archive records">
          <div className="hidden grid-cols-[100px_minmax(0,1fr)_220px] gap-6 border-b border-[var(--line)] pb-3 text-[.62rem] uppercase tracking-[.16em] text-[var(--muted)] md:grid">
            <span>Date</span><span>Reference entry</span><span>Record details</span>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {firearms.map((firearm, index) => (
              <Link
                key={firearm.id}
                href={`/firearms/${firearm.slug}`}
                className="group grid gap-4 py-7 transition md:grid-cols-[100px_minmax(0,1fr)_220px] md:items-center md:gap-6"
              >
                <div className="flex items-center gap-3 md:block">
                  <span className="text-xs text-[var(--accent)]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-sm text-[var(--muted)]">{firearm.introduction_year ?? "—"}</span>
                </div>
                <div>
                  <p className="text-[.62rem] uppercase tracking-[.16em] text-[var(--muted)]">{firearm.category?.name ?? "Historical record"}</p>
                  <h2 className="editorial-serif mt-2 text-2xl transition group-hover:text-[var(--accent)] sm:text-3xl">{firearm.name}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{firearm.summary || "Open this record for its documented history and research references."}</p>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)] md:border-0 md:pt-0">
                  <div>
                    {firearm.manufacturer ? <p>{firearm.manufacturer.name}</p> : null}
                    {firearm.country ? <p className="mt-1">{firearm.country.name}</p> : null}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[var(--accent)]">READ ENTRY <ArrowUpRight size={14} /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className="mt-12 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)]">RecoilLab · Independent firearm history and research archive</footer>
    </main>
  );
}
