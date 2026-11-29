import Link from "next/link";
import { Search } from "lucide-react";

import { FirearmCard } from "@/components/firearms/firearm-card";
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
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-16 lg:px-10">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <div className="mt-16 flex flex-col justify-between gap-6 border-b border-[var(--line)] pb-10 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">The collection</p>
          <h1 className="editorial-serif mt-4 text-6xl">The archive</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[var(--muted)]">
            Search reviewed entries across historical and modern firearm records.
          </p>
        </div>
        <p className="text-xs tracking-[.15em] text-[var(--muted)]">
          {firearms === null ? "API UNAVAILABLE" : `${firearms.length} PUBLISHED RECORDS`}
        </p>
      </div>

      <form action="/firearms" className="my-8 grid gap-3 border border-[var(--line)] p-4 md:grid-cols-[1fr_150px_130px_160px_auto]">
        <label className="flex items-center gap-3 border-b border-[var(--line)] px-2 py-2 md:border-b-0">
          <Search size={17} className="shrink-0 text-[var(--muted)]" />
          <input name="q" defaultValue={filters.q} placeholder="Search firearm, history or model..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#696d66]" />
        </label>
        <input name="category" defaultValue={filters.category} placeholder="Category slug" className="border-b border-[var(--line)] bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#696d66] md:border-b-0 md:border-l" />
        <input name="country" defaultValue={filters.country} placeholder="Country code" className="border-b border-[var(--line)] bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#696d66] md:border-b-0 md:border-l" />
        <input name="manufacturer" defaultValue={filters.manufacturer} placeholder="Manufacturer slug" className="border-b border-[var(--line)] bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#696d66] md:border-b-0 md:border-l" />
        <button type="submit" className="bg-[var(--accent)] px-5 py-3 text-xs font-semibold tracking-widest text-[#111] transition hover:brightness-110">SEARCH ARCHIVE</button>
      </form>

      {firearms === null ? (
        <div className="border border-[var(--line)] p-8">
          <h2 className="editorial-serif text-2xl">The archive could not be reached.</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Check that the FastAPI service is running at 127.0.0.1:8000, then refresh this page.</p>
        </div>
      ) : firearms.length === 0 ? (
        <div className="border border-[var(--line)] p-8">
          <p className="eyebrow">{hasFilters ? "No matching records" : "Collection in progress"}</p>
          <h2 className="editorial-serif mt-4 text-3xl">{hasFilters ? "Nothing matched this search." : "The first entries are being researched."}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            Only researched and reviewed profiles appear in the public archive. Draft records stay private until their historical claims and references have been checked.
          </p>
          {hasFilters ? <Link href="/firearms" className="mt-6 inline-block text-xs tracking-widest text-[var(--accent)]">CLEAR FILTERS →</Link> : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {firearms.map((firearm) => <FirearmCard key={firearm.id} firearm={firearm} />)}
        </div>
      )}
    </main>
  );
}
