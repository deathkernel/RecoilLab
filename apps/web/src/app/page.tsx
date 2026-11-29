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
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="hud-focus text-sm font-bold tracking-[.18em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <nav className="hidden items-center gap-8 text-xs tracking-wide text-[var(--muted)] md:flex">
            <Link href="/firearms" className="transition hover:text-[var(--foreground)]">Archive</Link>
            <Link href="/timeline" className="transition hover:text-[var(--foreground)]">Timeline</Link>
            <Link href="/manufacturers" className="transition hover:text-[var(--foreground)]">Manufacturers</Link>
            <Link href="/about" className="transition hover:text-[var(--foreground)]">About</Link>
          </nav>
          <Link href="/search" aria-label="Search archive" className="hud-focus border border-[var(--line)] p-2.5 text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"><Search size={17}/></Link>
        </div>
      </header>

      <section className="relative z-10 border-b border-[var(--line)]">
        <div className="mx-auto grid min-h-[500px] max-w-[1500px] items-center gap-12 px-6 py-16 lg:grid-cols-[1.3fr_.7fr] lg:px-10 lg:py-24">
          <div>
            <p className="eyebrow">INDEPENDENT FIREARM ENCYCLOPEDIA</p>
            <h1 className="mt-6 max-w-4xl text-6xl font-semibold leading-[.98] tracking-[-.065em] sm:text-7xl lg:text-[6rem]">
              Firearms,<br/><span className="text-[var(--accent)]">documented.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[var(--muted)]">
              Explore the history, design, technical records and documented variants of firearms from across eras.
            </p>
            <form action="/search" className="mt-9 flex max-w-xl items-center border border-[var(--line)] bg-[var(--surface)] p-2 focus-within:border-[var(--accent)]">
              <Search size={17} className="mx-3 shrink-0 text-[var(--muted)]"/>
              <input name="q" placeholder="Search models, makers or history…" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[#69766c]"/>
              <button className="px-4 py-3 text-xs font-semibold text-[var(--accent)] transition hover:text-white" type="submit">Search <ArrowRight size={13} className="ml-1 inline"/></button>
            </form>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-2"><ShieldCheck size={14} className="text-[var(--accent)]"/> Source-led records</span>
              <span className="inline-flex items-center gap-2"><BookOpen size={14} className="text-[var(--accent)]"/> Historical context</span>
              <span className="inline-flex items-center gap-2"><Database size={14} className="text-[var(--accent)]"/> Model-specific data</span>
            </div>
          </div>

          <div className="hidden border-l border-[var(--line)] pl-10 lg:block">
            <p className="hud-label">THE RECOILLAB CODEX</p>
            <p className="mt-6 text-8xl font-light leading-none tracking-[-.09em] text-[#39443b]">01</p>
            <div className="mt-8 space-y-4 border-t border-[var(--line)] pt-5">
              <div className="flex justify-between gap-4"><span className="text-sm text-[var(--muted)]">Collection</span><span className="text-sm">Firearms</span></div>
              <div className="flex justify-between gap-4"><span className="text-sm text-[var(--muted)]">Focus</span><span className="text-sm">History & design</span></div>
              <div className="flex justify-between gap-4"><span className="text-sm text-[var(--muted)]">Method</span><span className="text-sm">Cited research</span></div>
            </div>
            <p className="mt-7 max-w-xs text-xs leading-6 text-[var(--muted)]">A game-codex inspired archive, built around real records rather than fictional stats.</p>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-[1500px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow">BROWSE THE COLLECTION</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Explore categories</h2>
          </div>
          <Link href="/firearms" className="inline-flex items-center gap-2 text-sm text-[var(--accent)] hover:text-white">Full archive <ArrowUpRight size={14}/></Link>
        </div>

        <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {collections.map((item)=> {
            const Icon=item.icon;
            return (
              <Link key={item.number} href={item.href} className="group flex items-center gap-5 py-6 transition hover:bg-white/[.02] sm:gap-7">
                <span className="font-mono text-xs text-[var(--muted)]">{item.number}</span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[var(--muted)] transition group-hover:text-[var(--accent)]"><Icon size={21} strokeWidth={1.5}/></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-medium transition group-hover:text-[var(--accent)]">{item.title}</span>
                  <span className="mt-1 block text-sm text-[var(--muted)]">{item.detail}</span>
                </span>
                <ArrowUpRight size={18} className="text-[var(--muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"/>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="relative z-10 border-y border-[var(--line)] bg-[#101511]">
        <div className="mx-auto grid max-w-[1500px] gap-8 px-6 py-14 md:grid-cols-[.8fr_1.2fr] lg:px-10 lg:py-16">
          <div><p className="eyebrow">EDITORIAL STANDARD</p><h2 className="mt-3 text-3xl font-semibold tracking-[-.04em]">Evidence over assumptions.</h2></div>
          <div className="grid gap-6 sm:grid-cols-3">
            <div><ShieldCheck size={19} className="text-[var(--accent)]"/><h3 className="mt-4 text-sm font-semibold">Source first</h3><p className="mt-2 text-xs leading-6 text-[var(--muted)]">Claims are connected to recorded publications and references.</p></div>
            <div><Database size={19} className="text-[var(--accent)]"/><h3 className="mt-4 text-sm font-semibold">Model specific</h3><p className="mt-2 text-xs leading-6 text-[var(--muted)]">Technical data belongs to its own model and variant.</p></div>
            <div><BookOpen size={19} className="text-[var(--accent)]"/><h3 className="mt-4 text-sm font-semibold">Historical context</h3><p className="mt-2 text-xs leading-6 text-[var(--muted)]">Explore design history, makers, timelines and archive images.</p></div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 hud-footer">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-3 px-6 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <span className="font-semibold tracking-[.18em] text-[var(--foreground)]">RECOILLAB<span className="text-[var(--accent)]">.</span></span>
          <span>Independent firearm history & research database.</span>
          <span>History · Design · Evidence</span>
        </div>
      </footer>
    </main>
  );
}
