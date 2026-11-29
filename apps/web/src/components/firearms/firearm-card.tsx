import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { FirearmSummary } from "@/lib/api/firearms";

export function FirearmCard({ firearm }: { firearm: FirearmSummary }) {
  return (
    <Link
      href={`/firearms/${firearm.slug}`}
      className="group flex h-full flex-col border-b border-[var(--line)] px-1 py-6 transition hover:bg-white/[.02] sm:px-3"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs text-[var(--muted)]">{firearm.category?.name ?? "Archive record"}</span>
        <ArrowUpRight size={16} className="shrink-0 text-[var(--muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"/>
      </div>

      <h2 className="mt-5 text-xl font-semibold tracking-tight text-[var(--foreground)] transition group-hover:text-[var(--accent)]">{firearm.name}</h2>
      <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-[var(--muted)]">
        {firearm.summary || "A reviewed archive entry. Open the record for its historical context and research references."}
      </p>

      <div className="mt-auto grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-4">
        <div>
          <p className="text-[.62rem] uppercase tracking-[.1em] text-[var(--muted)]">Introduced</p>
          <p className="mt-1 text-sm text-[var(--foreground)]">{firearm.introduction_year ?? "Not recorded"}</p>
        </div>
        <div>
          <p className="text-[.62rem] uppercase tracking-[.1em] text-[var(--muted)]">Manufacturer</p>
          <p className="mt-1 truncate text-sm text-[var(--foreground)]">{firearm.manufacturer?.name ?? "Not recorded"}</p>
        </div>
      </div>
    </Link>
  );
}
