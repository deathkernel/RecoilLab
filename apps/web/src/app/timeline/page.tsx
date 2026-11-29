import Link from "next/link";
import { ArrowLeft, Clock3, Terminal } from "lucide-react";

export const metadata = { title: "Chronology Database" };

export default function TimelinePage() {
  return (
    <main className="game-shell min-h-screen">
      <div className="pointer-events-none absolute inset-0 game-grid opacity-30"/>
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <Link href="/" className="text-sm font-black tracking-[.2em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/" className="inline-flex items-center gap-2 text-[.62rem] font-extrabold tracking-[.15em] text-[var(--muted)] hover:text-[var(--accent)]"><ArrowLeft size={13}/> MAIN TERMINAL</Link>
        </div>
      </header>
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 py-16 lg:px-10 lg:py-24">
        <p className="eyebrow flex items-center gap-2"><Terminal size={13}/> RECOILLAB / CHRONOLOGY DATABASE</p>
        <h1 className="mt-5 text-5xl font-black uppercase tracking-[-.06em] sm:text-7xl">History<br/><span className="text-[var(--accent)]">through time.</span></h1>
        <div className="mt-10 hud-panel max-w-3xl p-7 sm:p-9">
          <Clock3 size={28} className="text-[var(--accent)]"/>
          <p className="mt-5 hud-label">CHRONOLOGY MODULE</p>
          <h2 className="mt-3 text-xl font-black uppercase">Historical event log initializing</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">A sourced chronology of firearm history will appear here as dated events are researched, linked to model records and reviewed.</p>
        </div>
      </div>
    </main>
  );
}
