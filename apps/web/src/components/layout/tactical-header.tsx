import Link from "next/link";
import { Command, Crosshair, Search } from "lucide-react";

const categories = [
  ["Handguns", "handguns"],
  ["Rifles", "rifles"],
  ["Shotguns", "shotguns"],
  ["SMGs", "smgs"],
  ["Historic", "early-firearms"],
] as const;

export function TacticalHeader() {
  return (
    <>
      <div className="educational-strip">
        <span className="educational-strip__dot" />
        EDUCATIONAL & HISTORICAL REFERENCE ONLY — BALLISTICS & MECHANICAL ARCHIVE
      </div>
      <header className="tactical-header">
        <div className="tactical-header__main">
          <Link href="/" className="brand-mark" aria-label="RecoilLab home">
            <span className="brand-mark__icon"><Crosshair size={19} strokeWidth={1.7} /></span>
            <span>RECOIL<span>LAB</span><i>.</i></span>
          </Link>
          <form action="/search" className="command-search">
            <Search size={16} className="shrink-0 text-[var(--muted)]" />
            <input name="q" aria-label="Search the archive" placeholder="Search records, makers, periods…" />
            <kbd><Command size={11} /> K</kbd>
            <button type="submit" aria-label="Search"><span className="sr-only">Search</span><Search size={15}/></button>
          </form>
          <div className="rank-display">
            <span className="rank-display__glyph">R</span>
            <span><small>ARCHIVE RANK</small><strong>RESEARCHER <b>· LV. 01</b></strong></span>
            <span className="rank-display__xp">0 XP</span>
          </div>
        </div>
        <nav className="tactical-nav" aria-label="Primary navigation">
          <div className="tactical-nav__links">
            <Link href="/firearms">ALL RECORDS</Link>
            {categories.map(([label, slug]) => (
              <Link key={slug} href={`/firearms?category=${slug}`}>{label.toUpperCase()}</Link>
            ))}
            <Link href="/timeline">TIMELINE</Link>
            <Link href="/compare">VS / COMPARE</Link>
          </div>
          <span className="tactical-nav__status"><span /> ARCHIVE SYSTEM ONLINE</span>
        </nav>
      </header>
    </>
  );
}
