import Link from "next/link";
import { ArrowDownRight, ArrowRight, Search } from "lucide-react";

const collections = [
  { number: "01", title: "Handguns", detail: "Pistols and revolvers", href: "/firearms?category=handguns" },
  { number: "02", title: "Rifles", detail: "A history of long guns", href: "/firearms?category=rifles" },
  { number: "03", title: "Shotguns", detail: "Sporting and historical models", href: "/firearms?category=shotguns" },
  { number: "04", title: "Early firearms", detail: "From matchlock to percussion", href: "/firearms?category=early-firearms" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="text-lg font-semibold tracking-[0.18em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <nav className="hidden items-center gap-8 text-xs tracking-[0.12em] text-[var(--muted)] md:flex">
            <Link className="transition hover:text-white" href="/firearms">THE ARCHIVE</Link>
            <Link className="transition hover:text-white" href="/timeline">TIMELINE</Link>
            <Link className="transition hover:text-white" href="/manufacturers">MAKERS</Link>
            <Link className="transition hover:text-white" href="/about">ABOUT</Link>
          </nav>
          <Link href="/search" aria-label="Search the archive" className="rounded-full border border-[var(--line)] p-2.5 transition hover:border-[var(--accent)]">
            <Search size={17} />
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "linear-gradient(rgba(181,154,106,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(181,154,106,.18) 1px, transparent 1px)", backgroundSize: "72px 72px" }} />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-6 py-24 lg:grid-cols-[1.15fr_.85fr] lg:px-10 lg:py-36">
          <div className="flex flex-col justify-center">
            <p className="eyebrow mb-7">A living archive · Est. 2026</p>
            <h1 className="editorial-serif max-w-3xl text-6xl leading-[0.98] tracking-[-0.045em] sm:text-7xl lg:text-[6.5rem]">
              Every design<br />has a <span className="text-[var(--accent)] italic">history.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-8 text-[var(--muted)]">
              An independent encyclopedia documenting the people, ideas and history behind firearms — from early mechanisms to modern designs.
            </p>
            <form action="/search" className="mt-10 flex max-w-xl items-center border-b border-[var(--line)] py-3 focus-within:border-[var(--accent)]">
              <Search className="mr-3 shrink-0 text-[var(--muted)]" size={19} />
              <input name="q" placeholder="Search a model, maker or era..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#696d66]" />
              <button className="flex items-center gap-2 text-xs tracking-widest text-[var(--accent)]" type="submit">EXPLORE <ArrowRight size={15} /></button>
            </form>
            <div className="mt-8 flex items-center gap-3 text-[0.65rem] tracking-[0.16em] text-[var(--muted)]">
              <span className="h-px w-8 bg-[var(--accent)]" /> HISTORY · DESIGN · CONTEXT
            </div>
          </div>

          <div className="relative flex min-h-[360px] items-center justify-center border border-[var(--line)] bg-[radial-gradient(ellipse_at_center,_#252820_0%,_#171918_48%,_#101111_78%)] p-8">
            <div className="absolute left-5 top-5 eyebrow">Archive / 0001</div>
            <div className="absolute right-5 top-5 text-[0.6rem] tracking-widest text-[var(--muted)]">REFERENCE COLLECTION</div>
            <div className="max-w-xs text-center">
              <div className="editorial-serif text-8xl text-[var(--accent)]/70">R</div>
              <p className="mt-4 text-xs tracking-[0.22em] text-[var(--muted)]">THE RECORD OF FIREARMS</p>
              <div className="mx-auto mt-6 h-px w-16 bg-[var(--accent)]/60" />
              <p className="mt-5 text-[0.65rem] leading-6 tracking-wider text-[var(--muted)]">A DOCUMENTARY ARCHIVE<br />OF MECHANICAL HISTORY</p>
            </div>
            <div className="absolute bottom-5 left-5 text-[0.6rem] tracking-widest text-[var(--muted)]">VOL. I — THE ARCHIVE</div>
            <ArrowDownRight className="absolute bottom-5 right-5 text-[var(--accent)]" size={19} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="eyebrow mb-3">Browse the collection</p>
            <h2 className="editorial-serif text-4xl tracking-tight sm:text-5xl">Explore by category</h2>
          </div>
          <Link href="/firearms" className="hidden items-center gap-2 pb-1 text-xs tracking-widest text-[var(--accent)] sm:flex">VIEW ARCHIVE <ArrowRight size={15} /></Link>
        </div>
        <div className="grid border-l border-t border-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
          {collections.map((item) => (
            <Link key={item.number} href={item.href} className="group min-h-52 border-b border-r border-[var(--line)] p-6 transition hover:bg-[var(--surface)] sm:p-8">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--accent)]">{item.number}</span>
                <ArrowUpRightIcon />
              </div>
              <h3 className="editorial-serif mt-12 text-2xl">{item.title}</h3>
              <p className="mt-2 text-sm text-[var(--muted)]">{item.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-16 md:grid-cols-[1fr_2fr] lg:px-10">
          <p className="eyebrow">Our editorial standard</p>
          <div>
            <h2 className="editorial-serif max-w-3xl text-3xl leading-tight sm:text-4xl">History deserves evidence. Every record deserves a source.</h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)]">RecoilLab is built around traceable research. Historical claims, dates and published specifications will be linked to references, with uncertainty and conflicting accounts clearly identified.</p>
            <Link href="/about" className="mt-7 inline-flex items-center gap-2 text-xs tracking-widest text-[var(--accent)]">OUR APPROACH <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between lg:px-10">
        <span className="font-semibold tracking-[0.18em] text-[var(--foreground)]">RECOILLAB.</span>
        <span>Independent firearm history and research archive.</span>
        <span>© 2026 RecoilLab</span>
      </footer>
    </main>
  );
}

function ArrowUpRightIcon() {
  return <ArrowRight className="text-[var(--muted)] transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--accent)]" size={17} />;
}
