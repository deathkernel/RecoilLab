import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

import { FirearmCard } from "@/components/firearms/firearm-card";
import { getFirearms } from "@/lib/api/firearms";

export const metadata = { title: "Search Archive" };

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
      <header className="hud-topbar">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-sm font-semibold tracking-[.16em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]"><ArrowLeft size={13} className="mr-1 inline"/> Home</Link>
        </div>
      </header>
      <div className="mx-auto min-h-[70vh] max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="text-sm text-[var(--muted)]">RecoilLab / Search</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">Search the archive</h1>
        <form action="/search" className="mt-8 flex max-w-2xl items-center border-b border-[var(--line)] py-3 focus-within:border-[var(--accent)]">
          <Search size={16} className="mr-3 shrink-0 text-[var(--muted)]"/>
          <input name="q" defaultValue={q} placeholder="Models, manufacturers, countries or history…" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#69766c]"/>
          <button className="px-2 py-2 text-sm text-[var(--accent)] hover:text-white" type="submit">Search</button>
        </form>

        {q.trim() ? (
          <section className="mt-12">
            <p className="mb-5 text-sm text-[var(--muted)]">{firearms === null ? "Archive unavailable" : `${firearms.length} results for “${q.trim()}”`}</p>
            {firearms === null ? (
              <p className="border-t border-[var(--line)] py-6 text-sm text-[var(--muted)]">The archive API is unavailable. Check that the backend is running.</p>
            ) : firearms.length === 0 ? (
              <p className="border-t border-[var(--line)] py-6 text-sm text-[var(--muted)]">No records matched this search. Try another term.</p>
            ) : (
              <div className="border-t border-[var(--line)]">
                {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm}/>)}
              </div>
            )}
          </section>
        ) : (
          <p className="mt-8 text-sm text-[var(--muted)]">Search by model, manufacturer, country or historical context.</p>
        )}
      </div>
    </main>
  );
}
