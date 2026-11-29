import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Database,
  Fingerprint,
  History,
  Search,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const collections = [
  { number: "01", title: "Handguns", detail: "Pistols and revolvers", href: "/firearms?category=pistols", icon: Fingerprint },
  { number: "02", title: "Rifles", detail: "Long-gun history and records", href: "/firearms?category=rifles", icon: Database },
  { number: "03", title: "Shotguns", detail: "Sporting and historical models", href: "/firearms?category=shotguns", icon: ShieldCheck },
  { number: "04", title: "Early firearms", detail: "From matchlock to percussion", href: "/firearms?category=early-firearms", icon: History },
];

export default function HomePage() {
  return (
    <main className="game-shell min-h-screen">
      <div className="pointer-events-none absolute inset-0 game-grid opacity-40"/>
      <div className="pointer-events-none absolute inset-0 hud-scanline opacity-25"/>
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-4 lg:px-10">
          <Link href="/" className="hud-focus inline-flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center border border-[var(--accent)]/60 bg-[var(--accent)]/10 text-[var(--accent)]"><Terminal size={19}/></span>
            <span><span className="block text-sm font-black tracking-[.2em]">RECOILLAB<span className="text-[var(--accent)]">.</span></span><span className="mt-1 block text-[.52rem] font-bold tracking-[.2em] text-[var(--muted)]">HISTORICAL COMBAT ARMS CODEX</span></span>
          </Link>
          <nav className="hidden items-center gap-8 text-[.62rem] font-extrabold tracking-[.16em] text-[#90a195] md:flex">
            <Link href="/firearms" className="hover:text-[var(--accent)]">DATABASE</Link>
            <Link href="/timeline" className="hover:text-[var(--accent)]">CHRONOLOGY</Link>
            <Link href="/manufacturers" className="hover:text-[var(--accent)]">MANUFACTURERS</Link>
            <Link href="/about" className="hover:text-[var(--accent)]">ABOUT</Link>
          </nav>
          <Link href="/search" aria-label="Search archive" className="hud-focus border border-[var(--line)] p-2.5 text-[var(--accent)] hover:border-[var(--accent)]"><Search size={17}/></Link>
        </div>
      </header>

      <section className="relative z-10 overflow-hidden border-b border-[var(--line)]">
        <div className="mx-auto grid min-h-[580px] max-w-[1600px] items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:py-24">
          <div className="relative z-10">
            <div className="mb-7 flex flex-wrap items-center gap-2">
              <span className="hud-chip hud-chip--accent"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]"/> DATABASE ONLINE</span>
              <span className="hud-chip">RESEARCH-FIRST ARCHIVE</span>
            </div>
            <p className="eyebrow">RECOILLAB / ACCESS TERMINAL</p>
            <h1 className="mt-5 max-w-4xl text-6xl font-black uppercase leading-[.9] tracking-[-.075em] sm:text-7xl lg:text-[6.5rem]">Explore the<br/><span className="hud-glow text-[var(--accent)]">armament</span><br/>codex.</h1>
            <p className="mt-7 max-w-xl border-l-2 border-[var(--accent)]/70 pl-4 text-sm leading-7 text-[#a8b7ab]">A documentary database of firearm history, design, variants and technical records. Enter a model dossier, follow its timeline and trace its sources.</p>
            <form action="/search" className="mt-10 flex max-w-xl items-center border border-[var(--line)] bg-[#0c1510] p-2 focus-within:border-[var(--accent)]">
              <Search size={17} className="mx-3 shrink-0 text-[var(--accent)]"/>
              <input name="q" placeholder="SEARCH MODEL / MANUFACTURER / ERA…" className="min-w-0 flex-1 bg-transparent py-3 text-xs font-bold tracking-wide text-[var(--foreground)] outline-none placeholder:text-[#647368]"/>
              <button className="bg-[var(--accent)] px-4 py-3 text-[.6rem] font-black tracking-[.15em] text-[#0a100c] transition hover:brightness-110" type="submit">SEARCH <ArrowRight size={13} className="ml-1 inline"/></button>
            </form>
            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-[.6rem] font-extrabold tracking-[.15em] text-[var(--muted)]">
              <span className="inline-flex items-center gap-2"><ShieldCheck size={13} className="text-[var(--accent)]"/> SOURCE-LED RECORDS</span>
              <span className="inline-flex items-center gap-2"><BookOpen size={13} className="text-[var(--accent)]"/> HISTORICAL CONTEXT</span>
              <span className="inline-flex items-center gap-2"><Database size={13} className="text-[var(--accent)]"/> MODEL-SPECIFIC DATA</span>
            </div>
          </div>

          <div className="hud-panel relative p-3 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="hud-label inline-flex items-center gap-2"><Terminal size={13} className="text-[var(--accent)]"/> ARCHIVE INTERFACE</span>
              <span className="font-mono text-[.56rem] tracking-widest text-[var(--muted)]">RL / 001</span>
            </div>
            <div className="game-grid relative flex min-h-[320px] flex-col justify-between overflow-hidden border border-[var(--line)] bg-[#0a120d] p-6 sm:min-h-[390px] sm:p-8">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(184,243,107,.09),transparent_65%)]"/>
              <div className="relative flex items-center justify-between">
                <span className="hud-chip hud-chip--accent">CODEX ACCESS</span>
                <span className="font-mono text-[.58rem] tracking-widest text-[#728578]">EST. 2026</span>
              </div>
              <div className="relative py-8 text-center">
                <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/[.04] shadow-[0_0_70px_rgba(184,243,107,.07)]">
                  <div className="flex h-28 w-28 items-center justify-center rounded-full border border-dashed border-[var(--accent)]/35">
                    <Database size={54} strokeWidth={1} className="text-[var(--accent)]"/>
                  </div>
                </div>
                <p className="mt-7 text-2xl font-black uppercase tracking-[.16em]">Field Archive</p>
                <p className="mt-2 text-[.62rem] font-bold tracking-[.22em] text-[var(--muted)]">HISTORY / DESIGN / EVIDENCE</p>
              </div>
              <div className="relative flex items-center justify-between border-t border-[var(--line)] pt-4">
                <span className="text-[.58rem] font-bold tracking-[.16em] text-[var(--muted)]">INDEPENDENT RESEARCH DATABASE</span>
                <span className="font-mono text-[.58rem] text-[var(--accent)]">ACCESS GRANTED <ArrowUpRight size={12} className="ml-1 inline"/></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-[1600px] px-5 py-16 lg:px-10 lg:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><p className="eyebrow">SELECT A DATABASE CATEGORY</p><h2 className="mt-3 text-3xl font-black uppercase tracking-[-.05em] sm:text-4xl">Choose your archive.</h2></div>
          <Link href="/firearms" className="inline-flex items-center gap-2 text-[.62rem] font-extrabold tracking-[.15em] text-[var(--accent)] hover:text-white">OPEN FULL DATABASE <ArrowUpRight size={14}/></Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {collections.map((item)=> {
            const Icon=item.icon;
            return (
              <Link key={item.number} href={item.href} className="hud-panel hud-focus group p-5 transition duration-200 hover:-translate-y-1 hover:border-[var(--accent)] sm:p-6">
                <div className="flex items-center justify-between"><span className="hud-number">CATEGORY / {item.number}</span><ArrowUpRight size={17} className="text-[var(--muted)] transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--accent)]"/></div>
                <div className="mt-10 flex h-12 w-12 items-center justify-center border border-[var(--accent)]/30 bg-[var(--accent)]/[.06] text-[var(--accent)]"><Icon size={23} strokeWidth={1.4}/></div>
                <h3 className="mt-6 text-xl font-black uppercase tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm text-[var(--muted)]">{item.detail}</p>
                <div className="mt-7 border-t border-[var(--line)] pt-4 text-[.6rem] font-extrabold tracking-[.15em] text-[var(--accent)]">BROWSE RECORDS <ArrowRight size={13} className="ml-1 inline"/></div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="relative z-10 border-y border-[var(--line)] bg-[#09100c]">
        <div className="mx-auto grid max-w-[1600px] gap-8 px-5 py-14 md:grid-cols-[.75fr_1.25fr] lg:px-10 lg:py-16">
          <div><p className="eyebrow">THE ARCHIVE RULESET</p><h2 className="mt-3 text-3xl font-black uppercase tracking-[-.05em]">Evidence over assumptions.</h2></div>
          <div className="grid gap-5 sm:grid-cols-3">
            <div><ShieldCheck size={20} className="text-[var(--accent)]"/><h3 className="mt-4 text-xs font-extrabold uppercase tracking-wider">Source first</h3><p className="mt-2 text-xs leading-6 text-[var(--muted)]">Claims are connected to recorded publications and references.</p></div>
            <div><Database size={20} className="text-[var(--accent)]"/><h3 className="mt-4 text-xs font-extrabold uppercase tracking-wider">Model specific</h3><p className="mt-2 text-xs leading-6 text-[var(--muted)]">Technical data belongs to its own model and variant.</p></div>
            <div><BookOpen size={20} className="text-[var(--accent)]"/><h3 className="mt-4 text-xs font-extrabold uppercase tracking-wider">Historical context</h3><p className="mt-2 text-xs leading-6 text-[var(--muted)]">Explore design history, makers, timelines and archive images.</p></div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 hud-footer">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-5 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <span className="font-black tracking-[.2em] text-[var(--foreground)]">RECOILLAB<span className="text-[var(--accent)]">.</span></span>
          <span>Independent firearm history & research database.</span>
          <span className="font-mono text-[.58rem] tracking-widest">CODEX TERMINAL / V1</span>
        </div>
      </footer>
    </main>
  );
}
