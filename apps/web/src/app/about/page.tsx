import Link from "next/link";
import { ArrowLeft, BookOpen, Database, ShieldCheck, Terminal } from "lucide-react";

export const metadata = { title: "About the Codex" };

export default function AboutPage() {
  const principles = [
    { icon: ShieldCheck, title: "Evidence before certainty", text: "Material claims should be traceable to reliable references. Entries distinguish established facts from estimates, disputed accounts and unknown details." },
    { icon: Database, title: "Model-specific records", text: "Technical information belongs to the exact model and variant it describes. Missing values remain unrecorded rather than being inferred from another entry." },
    { icon: BookOpen, title: "Historical context", text: "The archive documents origins, designers, manufacturers, development, service history, recognized variants and published specifications." },
  ];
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
        <p className="eyebrow flex items-center gap-2"><Terminal size={13}/> RECOILLAB / CODEX PROTOCOL</p>
        <h1 className="mt-5 text-5xl font-black uppercase tracking-[-.06em] sm:text-7xl">A record,<br/><span className="text-[var(--accent)]">not a myth.</span></h1>
        <p className="mt-7 max-w-2xl border-l-2 border-[var(--accent)]/70 pl-4 text-sm leading-8 text-[#a8b7ab]">RecoilLab is an independent, research-first encyclopedia of historical and modern firearms. The interface takes inspiration from game codex menus; the information standard stays documentary and evidence-led.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {principles.map((item,index)=>{
            const Icon=item.icon;
            return <div key={item.title} className="hud-panel p-6"><span className="hud-number">PROTOCOL / {String(index+1).padStart(2,"0")}</span><Icon size={24} className="mt-7 text-[var(--accent)]"/><h2 className="mt-5 text-base font-black uppercase">{item.title}</h2><p className="mt-3 text-sm leading-7 text-[var(--muted)]">{item.text}</p></div>;
          })}
        </div>
        <div className="mt-8 hud-empty text-sm leading-7">The project is descriptive and historical. It does not provide construction, conversion, modification or operational instructions.</div>
      </div>
    </main>
  );
}
