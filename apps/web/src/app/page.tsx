import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";

const collections = [
  { number: "01", title: "Handguns", description: "Pistols and revolvers", href: "/firearms?category=pistols" },
  { number: "02", title: "Rifles", description: "Military, sporting and historical rifles", href: "/firearms?category=rifles" },
  { number: "03", title: "Shotguns", description: "Sporting and historical shotguns", href: "/firearms?category=shotguns" },
  { number: "04", title: "Early firearms", description: "Matchlock, flintlock and percussion-era arms", href: "/firearms?category=early-firearms" },
];

export default function HomePage() {
  return (
    <main className="game-shell min-h-screen">
      <header className="hud-topbar">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-sm font-semibold tracking-[.16em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <nav className="flex items-center gap-5 text-sm text-[var(--muted)] sm:gap-7">
            <Link href="/firearms" className="hover:text-[var(--foreground)]">Archive</Link>
            <Link href="/timeline" className="hidden hover:text-[var(--foreground)] sm:inline">Timeline</Link>
            <Link href="/manufacturers" className="hidden hover:text-[var(--foreground)] sm:inline">Manufacturers</Link>
            <Link href="/about" className="hidden hover:text-[var(--foreground)] sm:inline">About</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-24 sm:px-8 sm:pb-28 sm:pt-36">
        <p className="text-sm text-[var(--muted)]">An independent firearm encyclopedia</p>
        <h1 className="mt-6 max-w-4xl text-6xl font-semibold leading-[.98] tracking-[-.065em] sm:text-7xl lg:text-8xl">
          Firearms,<br/><span className="text-[var(--accent)]">documented.</span>
        </h1>
        <p className="mt-7 max-w-xl text-base leading-8 text-[var(--muted)]">
          A quiet place to explore firearm history, design, technical records and documented variants.
        </p>
        <form action="/search" className="mt-10 flex max-w-xl items-center border-b border-[var(--line)] py-3 focus-within:border-[var(--accent)]">
          <Search size={17} className="mr-3 shrink-0 text-[var(--muted)]"/>
          <input name="q" placeholder="Search models, manufacturers or history…" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[var(--foreground)] outline-none placeholder:text-[#69766c]"/>
          <button type="submit" className="px-2 py-2 text-sm text-[var(--accent)] hover:text-white">Search <ArrowUpRight size={13} className="ml-1 inline"/></button>
        </form>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8 sm:pb-32">
        <div className="flex items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
          <h2 className="text-xl font-medium">Browse the archive</h2>
          <Link href="/firearms" className="text-sm text-[var(--muted)] transition hover:text-[var(--accent)]">All records <ArrowUpRight size={13} className="ml-1 inline"/></Link>
        </div>
        <div className="divide-y divide-[var(--line)]">
          {collections.map((item)=>(
            <Link key={item.number} href={item.href} className="group grid gap-2 py-6 transition sm:grid-cols-[64px_1fr_auto] sm:items-center sm:gap-6">
              <span className="font-mono text-xs text-[var(--muted)]">{item.number}</span>
              <span>
                <span className="block text-lg font-medium transition group-hover:text-[var(--accent)]">{item.title}</span>
                <span className="mt-1 block text-sm text-[var(--muted)]">{item.description}</span>
              </span>
              <ArrowUpRight size={17} className="hidden text-[var(--muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)] sm:block"/>
            </Link>
          ))}
        </div>
      </section>

      <footer className="hud-footer">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-semibold tracking-[.16em] text-[var(--foreground)]">RECOILLAB<span className="text-[var(--accent)]">.</span></span>
          <span>History · Design · Evidence</span>
        </div>
      </footer>
    </main>
  );
}
