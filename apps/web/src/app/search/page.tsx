import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Search, Terminal } from "lucide-react";

import { FirearmCard } from "@/components/firearms/firearm-card";
import { getFirearms } from "@/lib/api/firearms";

export const metadata = { title: "Search Database" };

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
    <main className="game-shell min-h-screen">
      <div className="pointer-events-none absolute inset-0 game-grid opacity-30"/>
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4 lg:px-10">
          <Link href="/" className="text-sm font-black tracking-[.2em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/" className="inline-flex items-center gap-2 text-[.62rem] font-extrabold tracking-[.15em] text-[var(--muted)] hover:text-[var(--accent)]"><ArrowLeft size={13}/> MAIN TERMINAL</Link>
        </div>
      </header>
      <div className="relative z-10 mx-auto min-h-[75vh] max-w-[1400px] px-5 py-14 lg:px-10 lg:py-20">
        <p className="eyebrow flex items-center gap-2"><Terminal size={13}/> RECOILLAB / QUERY TERMINAL</p>
        <h1 className="mt-5 text-5xl font-black uppercase tracking-[-.06em] sm:text-7xl">Search the<br/><span className="text-[var(--accent)]">database.</span></h1>
        <form action="/search" className="mt-10 flex max-w-3xl items-center border border-[var(--line)] bg-[#0c1510] p-2 focus-within:border-[var(--accent)]">
          <Search size={18} className="mx-3 shrink-0 text-[var(--accent)]"/>
          <input name="q" defaultValue={q} placeholder="MODEL / MANUFACTURER / COUNTRY / HISTORICAL CONTEXT…" className="min-w-0 flex-1 bg-transparent py-3 text-xs font-bold tracking-wide outline-none placeholder:text-[#647368]"/>
          <button className="bg-[var(--accent)] px-5 py-3 text-[.62rem] font-black tracking-[.15em] text-[#0a100c]" type="submit">QUERY <ArrowUpRight size={13} className="ml-1 inline"/></button>
        </form>

        {q.trim() ? (
          <section className="mt-12">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="hud-label">QUERY RESULTS // {q.trim()}</p>
              <span className="font-mono text-[.6rem] tracking-widest text-[var(--muted)]">{firearms === null ? "API UNAVAILABLE" : `${firearms.length} MATCHES`}</span>
            </div>
            {firearms === null ? (
              <div className="hud-empty text-sm">The database API is unavailable. Check that the backend is running on port 8000.</div>
            ) : firearms.length === 0 ? (
              <div className="hud-empty">
                <p className="hud-label">NO MATCHING RECORDS</p>
                <p className="mt-3 text-lg font-black uppercase">No dossier matched this query.</p>
                <p className="mt-2 text-sm leading-6">Try another model name, manufacturer or historical term.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm}/>)}
              </div>
            )}
          </section>
        ) : (
          <p className="mt-9 text-xs font-bold tracking-wider text-[var(--muted)]">ENTER A SEARCH TERM TO QUERY THE PUBLIC ARCHIVE.</p>
        )}
      </div>
    </main>
  );
}
