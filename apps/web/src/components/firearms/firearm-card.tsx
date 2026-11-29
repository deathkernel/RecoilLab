import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { FirearmSummary } from "@/lib/api/firearms";

export function FirearmCard({ firearm }: { firearm: FirearmSummary }) {
  return (
    <Link
      href={`/firearms/${firearm.slug}`}
      className="group flex h-full flex-col border border-[var(--line)] p-6 transition hover:border-[var(--accent)] hover:bg-[var(--surface)]"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="eyebrow">{firearm.category?.name ?? "Firearm record"}</p>
        <ArrowUpRight className="shrink-0 text-[var(--muted)] transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--accent)]" size={18} />
      </div>
      <h2 className="editorial-serif mt-9 text-2xl leading-tight">{firearm.name}</h2>
      <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-[var(--muted)]">
        {firearm.summary || "A reviewed archive entry. Open the record for its historical background and references."}
      </p>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--line)] pt-5 text-[.68rem] tracking-wide text-[var(--muted)]">
        {firearm.introduction_year ? <span>{firearm.introduction_year}</span> : null}
        {firearm.manufacturer ? <span>{firearm.manufacturer.name}</span> : null}
        {firearm.country ? <span>{firearm.country.name}</span> : null}
      </div>
    </Link>
  );
}
