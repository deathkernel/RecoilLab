import Link from "next/link";
import { ArrowUpRight, Database, FileText } from "lucide-react";
import type { FirearmSummary } from "@/lib/api/firearms";

export function FirearmCard({ firearm }: { firearm: FirearmSummary }) {
  return (
    <Link
      href={`/firearms/${firearm.slug}`}
      className="group hud-panel hud-focus flex h-full flex-col p-5 transition duration-200 hover:-translate-y-1 hover:border-[var(--accent)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="hud-chip hud-chip--accent">{firearm.category?.name ?? "Archive record"}</span>
        <ArrowUpRight className="shrink-0 text-[var(--muted)] transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--accent)]" size={18}/>
      </div>

      <div className="relative mt-8 flex h-28 items-center justify-center overflow-hidden border border-[var(--line)] bg-[#0a110d]">
        <div className="game-grid absolute inset-0 opacity-60"/>
        <Database size={30} strokeWidth={1.1} className="absolute left-4 top-4 text-[#526757]"/>
        <span className="relative z-10 max-w-full truncate px-4 text-4xl font-black uppercase tracking-[-.07em] text-[var(--accent)]/80">{firearm.name.slice(0,1)}</span>
        <span className="absolute bottom-2 right-3 font-mono text-[.55rem] tracking-widest text-[#65796a]">RL-{String(firearm.id).padStart(5,"0")}</span>
      </div>

      <div className="mt-5 flex items-center gap-2 text-[.58rem] font-bold uppercase tracking-[.16em] text-[var(--muted)]">
        <FileText size={12} className="text-[var(--accent)]"/> DATABASE ENTRY
      </div>
      <h2 className="mt-2 text-xl font-black uppercase leading-tight tracking-tight text-[var(--foreground)] transition group-hover:text-[var(--accent)]">{firearm.name}</h2>
      <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-[var(--muted)]">
        {firearm.summary || "A reviewed archive entry. Open the dossier for historical context and research references."}
      </p>

      <div className="mt-auto grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-5">
        <div>
          <p className="hud-label">INTRODUCED</p>
          <p className="mt-1 text-xs font-bold text-[var(--foreground)]">{firearm.introduction_year ?? "NOT RECORDED"}</p>
        </div>
        <div>
          <p className="hud-label">MANUFACTURER</p>
          <p className="mt-1 truncate text-xs font-bold text-[var(--foreground)]">{firearm.manufacturer?.name ?? "NOT RECORDED"}</p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between text-[.6rem] font-extrabold tracking-[.14em] text-[var(--accent)]">
        <span>OPEN DOSSIER</span><span className="font-mono text-[var(--muted)]">{firearm.country?.name ?? "ORIGIN UNKNOWN"}</span>
      </div>
    </Link>
  );
}
