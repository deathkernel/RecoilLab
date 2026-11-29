import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { FirearmSummary } from "@/lib/api/firearms";

export function FirearmCard({ firearm }: { firearm: FirearmSummary }) {
  return (
    <Link
      href={`/firearms/${firearm.slug}`}
      className="group grid gap-3 border-b border-[var(--line)] py-6 transition hover:bg-white/[.015] sm:grid-cols-[88px_minmax(0,1fr)_180px] sm:items-center sm:gap-6"
    >
      <span className="font-mono text-sm text-[var(--muted)]">{firearm.introduction_year ?? "—"}</span>
      <span className="min-w-0">
        <span className="block text-base font-medium text-[var(--foreground)] transition group-hover:text-[var(--accent)]">{firearm.name}</span>
        {firearm.summary ? <span className="mt-2 block line-clamp-2 text-sm leading-6 text-[var(--muted)]">{firearm.summary}</span> : null}
      </span>
      <span className="flex items-center justify-between gap-3 text-sm text-[var(--muted)] sm:justify-end">
        <span className="truncate">{firearm.manufacturer?.name ?? firearm.category?.name ?? "Archive entry"}</span>
        <ArrowUpRight size={15} className="shrink-0 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"/>
      </span>
    </Link>
  );
}
