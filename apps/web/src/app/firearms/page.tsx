import Link from "next/link";
import { ArrowLeft, ArrowRight, Filter, Search } from "lucide-react";
import { FirearmCard } from "@/components/firearms/firearm-card";
import { HudPanel } from "@/components/ui/hud-panel";
import { getFirearms } from "@/lib/api/firearms";

type SearchParams = { q?: string; category?: string; country?: string; manufacturer?: string; page?: string };
const PAGE_SIZE = 24;
export const metadata = { title: "Firearms Archive" };

export default async function FirearmsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = await searchParams;
  const requestedPage = Number.parseInt(filters.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.category) query.set("category", filters.category);
  if (filters.country) query.set("country", filters.country);
  if (filters.manufacturer) query.set("manufacturer", filters.manufacturer);
  query.set("offset", String((page - 1) * PAGE_SIZE));
  query.set("limit", String(PAGE_SIZE + 1));
  const result = await getFirearms(query);
  const hasMore = result !== null && result.length > PAGE_SIZE;
  const firearms = result?.slice(0, PAGE_SIZE) ?? null;
  const hasFilters = Boolean(filters.q || filters.category || filters.country || filters.manufacturer);
  const pageHref = (nextPage: number) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.category) params.set("category", filters.category);
    if (filters.country) params.set("country", filters.country);
    if (filters.manufacturer) params.set("manufacturer", filters.manufacturer);
    params.set("page", String(nextPage));
    return `/firearms?${params.toString()}`;
  };
  const categories = [
    ["All records", ""], ["Handguns", "handguns"], ["Rifles", "rifles"],
    ["Shotguns", "shotguns"], ["SMGs", "smgs"], ["Historic", "early-firearms"],
  ];

  return (
    <main className="game-shell min-h-screen">
      <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:py-14">
        <div className="archive-heading">
          <div><p className="hud-label">DATABASE / RECORDS / {String(page).padStart(3,"0")}</p><h1>Firearms <span>archive</span></h1><p>Historical and modern records, model-specific documentation, and source-linked technical references.</p></div>
          <HudPanel className="archive-counter" eyebrow="QUERY RESULT" code="LIVE"><strong>{firearms === null ? "—" : String(firearms.length).padStart(3,"0")}</strong><span>VISIBLE RECORDS</span><small>{hasFilters ? "FILTERED VIEW" : "CURRENT PAGE"}</small></HudPanel>
        </div>
        <HudPanel className="archive-filter-panel" eyebrow="QUERY BUILDER" title="Filter records" code="FILTER / 01">
          <form action="/firearms" className="archive-filter-form">
            <label className="archive-search"><Search size={16}/><input name="q" defaultValue={filters.q} placeholder="Search designation, maker or context…"/></label>
            <label className="archive-filter-select"><Filter size={14}/><select name="category" defaultValue={filters.category ?? ""}>{categories.map(([label,value])=><option key={value} value={value}>{label}</option>)}</select></label>
            {filters.country ? <input type="hidden" name="country" value={filters.country}/> : null}
            {filters.manufacturer ? <input type="hidden" name="manufacturer" value={filters.manufacturer}/> : null}
            <button type="submit">RUN QUERY <ArrowRight size={14}/></button>
          </form>
          <div className="active-filters">{filters.category ? <span>CLASS / {filters.category.toUpperCase()}</span> : <span>CLASS / ALL</span>}{filters.q ? <span>QUERY / {filters.q}</span> : null}</div>
        </HudPanel>

        <div className="archive-grid-heading"><div><p className="hud-label">CATALOGUE OUTPUT</p><h2>Published records</h2></div><span className="telemetry">{firearms === null ? "CONNECTION / OFFLINE" : "CONNECTION / NOMINAL"}</span></div>
        {firearms === null ? <div className="hud-empty">The archive is unavailable. Check that the API is running and refresh.</div> :
          firearms.length === 0 ? <div className="hud-empty"><h2>{hasFilters ? "No matching records" : "The collection is being assembled"}</h2><p>Only reviewed records are published. Try another query or return to the complete archive.</p>{hasFilters || page > 1 ? <Link href="/firearms" className="text-link mt-4">CLEAR FILTERS <ArrowRight size={14}/></Link> : null}</div> :
          <div className="firearm-card-grid">{firearms.map((firearm,index)=><FirearmCard key={firearm.id} firearm={firearm} index={(page - 1) * PAGE_SIZE + index}/>)}</div>
        }
        <nav aria-label="Archive pagination" className="archive-pagination">
          <Link aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : 0} href={page > 1 ? pageHref(page - 1) : "#"}> <ArrowLeft size={14}/> PREVIOUS</Link>
          <span>PAGE {String(page).padStart(3,"0")}</span>
          <Link aria-disabled={!hasMore} tabIndex={!hasMore ? -1 : 0} href={hasMore ? pageHref(page + 1) : "#"}>NEXT <ArrowRight size={14}/></Link>
        </nav>
      </div>
    </main>
  );
}
