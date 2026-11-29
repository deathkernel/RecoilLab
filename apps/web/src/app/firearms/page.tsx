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

export const metadata = { title: "Armament Database" };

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
      <div className="pointer-events-none absolute inset-0 game-grid opacity-30"/>
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4 lg:px-10">
          <Link href="/" className="text-sm font-black tracking-[.2em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/" className="inline-flex items-center gap-2 text-[.62rem] font-extrabold tracking-[.15em] text-[var(--muted)] hover:text-[var(--accent)]"><ArrowLeft size={13}/> MAIN TERMINAL</Link>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1500px] px-5 py-12 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[var(--line)] pb-9">
          <div>
            <p className="eyebrow flex items-center gap-2"><Database size={13}/> RECOILLAB / DATABASE / INDEX</p>
            <h1 className="mt-5 text-5xl font-black uppercase tracking-[-.06em] sm:text-7xl">Armament<br/><span className="text-[var(--accent)]">Codex.</span></h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)]">Browse historical and modern firearm records. Each entry opens a research dossier with model-specific documentation, dimensions, variants and cited sources.</p>
          </div>
          <div className="hud-panel min-w-40 p-5">
            <p className="hud-label">DATABASE RECORDS</p>
            <p className="mt-3 font-mono text-4xl font-black text-[var(--accent)]">{firearms === null ? "—" : String(firearms.length).padStart(2,"0")}</p>
            <p className="mt-2 text-[.58rem] font-bold tracking-[.15em] text-[var(--muted)]">PUBLISHED ENTRIES</p>
          </div>
        </div>

        <form action="/firearms" className="my-8 flex max-w-3xl items-center border border-[var(--line)] bg-[#0c1510] p-2 focus-within:border-[var(--accent)]">
          <Search size={17} className="mx-3 shrink-0 text-[var(--accent)]"/>
          <input name="q" defaultValue={filters.q} placeholder="SEARCH MODEL / MAKER / HISTORICAL CONTEXT…" className="min-w-0 flex-1 bg-transparent py-3 text-xs font-bold tracking-wide text-[var(--foreground)] outline-none placeholder:text-[#647368]"/>
          {filters.category ? <input type="hidden" name="category" value={filters.category}/> : null}
          {filters.country ? <input type="hidden" name="country" value={filters.country}/> : null}
          {filters.manufacturer ? <input type="hidden" name="manufacturer" value={filters.manufacturer}/> : null}
          <button type="submit" className="bg-[var(--accent)] px-5 py-3 text-[.62rem] font-black tracking-[.15em] text-[#0a100c] transition hover:brightness-110">SEARCH <ArrowUpRight size={13} className="ml-1 inline"/></button>
        </form>

        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="hud-label">AVAILABLE DOSSIERS</p>
          <p className="font-mono text-[.6rem] tracking-widest text-[var(--muted)]">{hasFilters ? "FILTER ACTIVE" : "ALL PUBLIC RECORDS"}</p>
        </div>

        {firearms === null ? (
          <div className="hud-empty">
            <h2 className="text-lg font-black uppercase">Database offline</h2>
            <p className="mt-3 text-sm leading-7">The archive API could not be reached. Check that the FastAPI service is running at 127.0.0.1:8000, then refresh.</p>
          </div>
        ) : firearms.length === 0 ? (
          <div className="hud-empty">
            <p className="hud-label">{hasFilters ? "NO MATCHING DOSSIERS" : "ARCHIVE INITIALIZING"}</p>
            <h2 className="mt-3 text-2xl font-black uppercase">{hasFilters ? "No record matched this search." : "The collection is being assembled."}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7">Only reviewed records are public. Historical claims and research references are checked before an entry is added to the database.</p>
            {hasFilters ? <Link href="/firearms" className="mt-5 inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[var(--accent)]">RESET FILTERS <ArrowUpRight size={13}/></Link> : null}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm}/>)}
          </div>
        )}

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-[.6rem] font-bold tracking-[.14em] text-[var(--muted)]">
          <span>RECOILLAB / RESEARCH DATABASE</span>
          <span>NO SALES · NO UNSOURCED DATA</span>
        </footer>
      </div>
    </main>
  );
}
