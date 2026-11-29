import Link from "next/link";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-20">
      <Link href="/" className="text-xs tracking-widest text-[var(--accent)]">← RECOILLAB</Link>
      <p className="eyebrow mt-16">Purpose and method</p>
      <h1 className="editorial-serif mt-4 text-6xl">A record, not a myth.</h1>
      <div className="mt-10 max-w-2xl space-y-6 text-sm leading-8 text-[var(--muted)]">
        <p>RecoilLab is an independent, research-first encyclopedia of historical and modern firearms. It documents origins, designers, manufacturers, development, service history, recognized variants and published specifications.</p>
        <p>Material claims should be traceable to reliable references. Entries will distinguish established facts from estimates, disputed accounts and unknown details.</p>
        <p>The project is descriptive and historical. It does not provide construction, conversion, modification or operational instructions.</p>
      </div>
    </main>
  );
}
