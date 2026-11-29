import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Factory,
  MapPin,
  FileText,
} from "lucide-react";
import { notFound } from "next/navigation";

import { getFirearm } from "@/lib/api/firearms";
import { firearmTechnicalData } from "@/lib/technical-data";

type PageParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  const technical = firearmTechnicalData[slug as keyof typeof firearmTechnicalData];
  return {
    title: technical ? `${technical.model} ${technical.generation}` : firearm?.name ?? "Firearm profile",
    description: firearm?.summary ?? "Historical and technical reference entry from the RecoilLab archive.",
  };
}

function HistorySection({
  id,
  eyebrow,
  title,
  content,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  content?: string | null;
}) {
  if (!content) return null;

  return (
    <section id={id} className="scroll-mt-28 border-t border-[#d8d8d4] py-11">
      {eyebrow ? <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">{eyebrow}</p> : null}
      <h2 className="font-[Georgia,serif] text-3xl tracking-tight text-[#171918] sm:text-4xl">{title}</h2>
      <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-8 text-[#5c605d]">{content}</p>
    </section>
  );
}

function DimensionSketch() {
  return (
    <div className="relative overflow-hidden border border-[#d8d8d4] bg-[#f7f7f5] p-5 sm:p-8">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-[.62rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">Dimension reference</p>
        <span className="text-[.6rem] uppercase tracking-widest text-[#7b7f7b]">Illustrative · not to scale</span>
      </div>
      <svg viewBox="0 0 760 390" role="img" aria-label="Illustrative side-profile outline with overall length and height reference markers" className="h-auto w-full">
        <defs>
          <marker id="dim-arrow" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse">
            <path d="M0 0 L7 3.5 L0 7" fill="none" stroke="#b77d35" strokeWidth="1.2" />
          </marker>
        </defs>
        <g fill="#343836" stroke="#202321" strokeWidth="2" strokeLinejoin="round">
          <path d="M86 122 L540 122 L558 134 L652 134 L652 163 L593 171 L570 188 L530 193 L516 215 L541 319 L474 332 L433 237 L265 237 L253 216 L92 216 Q78 216 78 201 L78 137 Q78 122 86 122Z" />
          <path d="M104 133 L534 133 L534 178 L104 178Z" fill="#484d49" />
          <path d="M279 216 L410 216 L424 235 L273 235Z" fill="#252927" />
          <path d="M367 236 C362 259 351 271 333 276 L313 270 L326 237Z" fill="#f7f7f5" />
          <path d="M398 237 L420 237 L415 275 L394 282 L383 273Z" fill="#343836" />
          <rect x="100" y="180" width="112" height="16" rx="3" fill="#2b302d" />
          <path d="M84 201 L258 201 L267 216 L92 216Z" fill="#292e2b" />
        </g>
        <g stroke="#b77d35" strokeWidth="1.7" fill="none">
          <line x1="78" y1="82" x2="652" y2="82" markerStart="url(#dim-arrow)" markerEnd="url(#dim-arrow)" />
          <line x1="78" y1="91" x2="78" y2="116" />
          <line x1="652" y1="91" x2="652" y2="128" />
          <line x1="692" y1="134" x2="692" y2="332" markerStart="url(#dim-arrow)" markerEnd="url(#dim-arrow)" />
          <line x1="660" y1="134" x2="683" y2="134" />
          <line x1="548" y1="332" x2="683" y2="332" />
        </g>
        <g fill="#a36e30" fontSize="16" fontWeight="700" fontFamily="Arial, sans-serif">
          <text x="365" y="66" textAnchor="middle">01 · OVERALL LENGTH</text>
          <text x="711" y="230" transform="rotate(90 711 230)" textAnchor="middle">05 · HEIGHT</text>
        </g>
        <g stroke="#c6c7c2" strokeDasharray="4 5" strokeWidth="1">
          <line x1="78" y1="355" x2="652" y2="355" />
        </g>
        <text x="365" y="378" fill="#7b7f7b" fontSize="11" textAnchor="middle" letterSpacing="2">SCHEMATIC OUTLINE FOR REFERENCE ONLY</text>
      </svg>
      <p className="mt-3 text-xs leading-5 text-[#737873]">The outline is an editorial illustration, not a factory dimension drawing. Refer to the measurement table and original manufacturer source for recorded figures.</p>
    </div>
  );
}

export default async function FirearmProfilePage({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  if (!firearm) notFound();

  const technical = firearmTechnicalData[slug as keyof typeof firearmTechnicalData];
  const heroMedia = firearm.media_assets.find((media) => !/Gen\s*[345]/i.test(media.title)) ?? firearm.media_assets[0];
  const facts = [
    { label: "Introduction", value: firearm.introduction_year?.toString(), icon: CalendarDays },
    { label: "Manufacturer", value: firearm.manufacturer?.name, icon: Factory },
    { label: "Country of origin", value: firearm.country?.name, icon: MapPin },
    { label: "Category", value: firearm.category?.name, icon: BookOpen },
  ].filter((fact) => fact.value);

  const index: Array<{ id: string; label: string; visible?: boolean }> = [
    { id: "overview", label: "Overview" },
    { id: "history", label: "History", visible: !!firearm.historical_background },
    { id: "features", label: "Design features", visible: !!technical },
    { id: "technical-data", label: "Technical data", visible: !!technical },
    { id: "dimensions", label: "Dimensions", visible: !!technical },
    { id: "variants", label: "Variants", visible: firearm.variants.length > 0 },
    { id: "references", label: "References" },
    { id: "gallery", label: "Image archive", visible: firearm.media_assets.length > 0 },
  ].filter((item) => item.visible !== false);

  return (
    <main className="min-h-screen bg-white text-[#171918]">
      <header className="bg-[#292c2a] text-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-4 lg:px-10">
          <Link href="/" className="text-lg font-bold tracking-[.18em]">RECOILLAB<span className="text-[#dc984d]">.</span></Link>
          <nav className="hidden items-center gap-8 text-[.68rem] font-medium uppercase tracking-[.15em] text-white/65 md:flex">
            <Link href="/firearms" className="transition hover:text-white">The archive</Link>
            <Link href="/timeline" className="transition hover:text-white">Timeline</Link>
            <Link href="/manufacturers" className="transition hover:text-white">Manufacturers</Link>
            <Link href="/about" className="transition hover:text-white">About</Link>
          </nav>
          <span className="text-[.62rem] uppercase tracking-[.16em] text-white/55">Independent reference</span>
        </div>
      </header>

      <section className="bg-[#f0f0ee]">
        <div className="mx-auto grid min-h-[520px] max-w-[1500px] items-center gap-5 px-6 py-10 lg:grid-cols-[1fr_1.25fr] lg:px-10 lg:py-12">
          <div className="order-2 pb-2 lg:order-1 lg:pb-6">
            <p className="text-[.65rem] font-bold uppercase tracking-[.2em] text-[#a36e30]">Firearm record · {firearm.category?.name ?? "Archive entry"}</p>
            <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-1">
              <h1 className="text-7xl font-bold leading-none tracking-[-.06em] sm:text-8xl">{technical?.model ?? firearm.name}</h1>
              {technical?.generation ? <span className="pb-2 text-2xl font-semibold">{technical.generation}</span> : null}
            </div>
            <p className="mt-4 text-xl text-[#343936] sm:text-2xl">{technical?.classification ?? firearm.category?.name ?? "Historical model"}{technical?.caliber ? ` | ${technical.caliber}` : ""}</p>
            <p className="mt-6 max-w-xl text-sm leading-7 text-[#616662]">{firearm.summary}</p>
            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-xs text-[#565c57]">
              {facts.map((fact) => {
                const Icon = fact.icon;
                return <span key={fact.label} className="inline-flex items-center gap-2"><Icon size={14} className="text-[#a36e30]" />{fact.value}</span>;
              })}
            </div>
            {technical ? (
              <a href={technical.sourceUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 border-b border-[#a36e30] pb-2 text-[.68rem] font-semibold uppercase tracking-[.14em] text-[#7b5125] hover:text-black">
                Open original manufacturer record <ArrowUpRight size={14} />
              </a>
            ) : null}
          </div>

          <div className="order-1 flex min-h-[270px] items-center justify-center lg:order-2 lg:min-h-[400px]">
            {heroMedia ? (
              <figure className="w-full">
                <div className="flex h-[280px] items-center justify-center sm:h-[350px] lg:h-[410px]">
                  <img src={heroMedia.asset_url} alt={heroMedia.alt_text || heroMedia.title} className="max-h-full max-w-full object-contain mix-blend-multiply" />
                </div>
                <figcaption className="mx-auto mt-2 max-w-xl text-center text-[.62rem] uppercase tracking-[.12em] text-[#7b817c]">
                  Archive photograph · {heroMedia.title} · {heroMedia.creator || "Creator not recorded"}
                  <span className="mt-1 block normal-case tracking-normal">This reference image is not presented as a generation-specific product image.</span>
                </figcaption>
              </figure>
            ) : (
              <div className="flex h-[330px] w-full items-center justify-center border border-[#d6d7d3] bg-[#e8e9e6]">
                <div className="text-center">
                  <p className="text-8xl font-bold tracking-[-.08em] text-[#c5c8c2]">{technical?.model ?? "RL"}</p>
                  <p className="mt-3 text-[.62rem] uppercase tracking-[.2em] text-[#737873]">Photographic archive is being reviewed</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="border-b border-[#dedfdb] bg-[#e9eae7]">
        <div className="mx-auto max-w-[1500px] px-6 py-4 text-sm text-[#3c413e] lg:px-10">
          <Link href="/" className="hover:text-[#a36e30]">Home</Link><span className="mx-3 text-[#999e98]">›</span>
          <Link href="/firearms" className="hover:text-[#a36e30]">Archive</Link><span className="mx-3 text-[#999e98]">›</span>
          <span>{technical ? `${technical.model} ${technical.generation}` : firearm.name}</span>
        </div>
      </div>

      <nav aria-label="Record sections" className="sticky top-0 z-30 border-b border-[#383d39] bg-[#1d211e] text-white shadow-sm">
        <div className="mx-auto flex max-w-[1500px] gap-8 overflow-x-auto px-6 lg:px-10">
          {index.map((item) => (
            <a key={item.id} href={`#${item.id}`} className="shrink-0 border-b-2 border-transparent py-4 text-[.65rem] font-semibold uppercase tracking-[.13em] text-white/65 transition hover:border-[#dc984d] hover:text-white">{item.label}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
        <div className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_270px] lg:gap-16">
          <article className="min-w-0">
            <section id="overview" className="scroll-mt-28 pb-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">01 / Overview</p>
              <h2 className="font-[Georgia,serif] text-4xl text-[#171918]">Model overview</h2>
              <p className="mt-5 max-w-3xl text-sm leading-8 text-[#5c605d]">{technical ? "The G19 Gen6 is listed by its manufacturer as a compact model in the sixth generation of the GLOCK pistol family. The manufacturer’s current record identifies the model as chambered in 9 mm Luger and describes an updated ergonomic frame and optic-ready system." : firearm.technical_overview || firearm.summary}</p>
              {firearm.technical_overview && technical ? <p className="mt-4 max-w-3xl text-sm leading-8 text-[#5c605d]">{firearm.technical_overview}</p> : null}
            </section>

            <HistorySection id="history" eyebrow="02 / Historical context" title="Historical background" content={firearm.historical_background} />
            <HistorySection id="development" eyebrow="03 / Design evolution" title="Development history" content={firearm.development_history} />
            <HistorySection id="service" eyebrow="04 / Historical record" title="Service history" content={firearm.service_history} />
            <HistorySection id="production" eyebrow="05 / Manufacturing record" title="Production history" content={firearm.production_history} />

            {technical ? (
              <section id="features" className="scroll-mt-28 border-t border-[#d8d8d4] py-11">
                <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">06 / Design notes</p>
                <h2 className="font-[Georgia,serif] text-3xl text-[#171918] sm:text-4xl">Design features</h2>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-[#5c605d]">This section summarizes features described in the manufacturer's published Gen6 record. It is a descriptive reference, not operating guidance or an assessment of performance.</p>
                <div className="mt-7 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {technical.features.map((feature, index) => (
                    <div key={feature.title} className="grid gap-3 py-5 sm:grid-cols-[54px_220px_1fr] sm:gap-5">
                      <span className="text-sm text-[#a36e30]">{String(index + 1).padStart(2, "0")}</span>
                      <h3 className="text-sm font-semibold text-[#202522]">{feature.title}</h3>
                      <p className="text-sm leading-7 text-[#666c67]">{feature.description}</p>
                    </div>
                  ))}
                </div>
                <a href={technical.technologyUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8b5d2d] hover:text-black">Manufacturer technology reference <ArrowUpRight size={13} /></a>
              </section>
            ) : null}

            {technical ? (
              <section id="technical-data" className="scroll-mt-28 border-t border-[#d8d8d4] bg-[#f0f0ee] -mx-6 px-6 py-12 lg:-mx-10 lg:px-10">
                <p className="mb-3 text-center text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">07 / Manufacturer reference</p>
                <h2 className="text-center text-4xl font-bold tracking-tight text-[#171918] sm:text-5xl">Technical Data</h2>
                <div className="mx-auto mt-7 h-px max-w-5xl bg-[#c9cbc6]" />
                <div className="mx-auto mt-8 grid max-w-5xl gap-x-12 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                  {technical.technicalItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex min-h-[84px] items-center gap-5">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center text-[#8f9690]"><Icon size={35} strokeWidth={1.5} /></div>
                        <div>
                          <h3 className="text-base font-bold text-[#202522]">{item.label}</h3>
                          <p className="mt-1 text-sm leading-6 text-[#424843]">{item.value}</p>
                          {item.label === "Standard magazine capacity" ? <p className="mt-1 text-xs leading-5 text-[#737873]">Optional: {technical.optionalMagazines}</p> : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mx-auto mt-8 max-w-5xl border-t border-[#c9cbc6] pt-4">
                  {technical.technicalNotes.map((note) => <p key={note} className="mt-2 text-xs leading-5 text-[#6c726d]">* {note}</p>)}
                  <p className="mt-4 text-xs text-[#6c726d]">Source: <a href={technical.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-[#a36e30] underline-offset-4 hover:text-black">GLOCK — G19 Gen6 official product record</a></p>
                </div>
              </section>
            ) : null}

            {technical ? (
              <section id="dimensions" className="scroll-mt-28 border-t border-[#d8d8d4] py-12">
                <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">08 / Physical reference</p>
                <h2 className="font-[Georgia,serif] text-4xl text-[#171918]">Dimensions</h2>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-[#5c605d]">Published external measurements, reproduced from the manufacturer’s model page. Metric and imperial values are shown together.</p>
                <div className="mt-8 grid gap-8 xl:grid-cols-[.95fr_1.05fr]">
                  <div className="divide-y divide-[#d8d8d4] border-y border-[#d8d8d4]">
                    <div className="grid grid-cols-[54px_1fr_auto] gap-3 py-4 text-[.62rem] font-bold uppercase tracking-[.12em] text-[#7b817c]"><span>No.</span><span>Measurement</span><span>Value</span></div>
                    {technical.dimensions.map((dimension) => (
                      <div key={dimension.number + dimension.label} className="grid grid-cols-[54px_1fr_auto] items-center gap-3 py-4">
                        <span className="text-sm font-semibold text-[#a36e30]">{dimension.number}</span>
                        <span className="text-sm text-[#343a35]">{dimension.label}</span>
                        <span className="text-right text-sm font-medium tabular-nums text-[#202522]">{dimension.metric}<span className="mt-1 block text-xs font-normal text-[#777d77]">{dimension.imperial}</span></span>
                      </div>
                    ))}
                  </div>
                  <DimensionSketch />
                </div>
                <p className="mt-5 text-xs leading-5 text-[#737873]">Measurement data are attributed to the manufacturer. The adjacent outline is a schematic illustration prepared for this archive and is not a factory engineering drawing.</p>
              </section>
            ) : null}

            {firearm.designers.length > 0 ? (
              <section className="border-t border-[#d8d8d4] py-10">
                <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">People and organizations</p>
                <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">People behind the design</h2>
                <div className="mt-6 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {firearm.designers.map((designer) => (
                    <div key={designer.id} className="grid gap-3 py-5 sm:grid-cols-[190px_1fr]">
                      <div>
                        <h3 className="text-sm font-semibold">{designer.name}</h3>
                        {(designer.birth_year || designer.death_year) ? <p className="mt-2 text-xs text-[#777d77]">{designer.birth_year ?? "?"} – {designer.death_year ?? "?"}</p> : null}
                      </div>
                      {designer.biography ? <p className="text-sm leading-7 text-[#626863]">{designer.biography}</p> : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.variants.length > 0 ? (
              <section id="variants" className="scroll-mt-28 border-t border-[#d8d8d4] py-10">
                <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">Model family</p>
                <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Documented variants</h2>
                <div className="mt-6 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {firearm.variants.map((variant) => (
                    <div key={variant.id} className="py-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h3 className="text-base font-semibold">{variant.name}</h3>
                        <span className="text-xs text-[#a36e30]">{variant.introduction_year ? `Introduced ${variant.introduction_year}` : "Date not recorded"}</span>
                      </div>
                      {variant.description ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[#626863]">{variant.description}</p> : null}
                      {variant.sources?.length ? <div className="mt-4 space-y-2">{variant.sources.map((source) => <p key={source.id} className="text-xs text-[#777d77]">{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[#a36e30]">{source.title} <ArrowUpRight size={11} className="inline" /></a> : source.title}</p>)}</div> : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.cartridges.length > 0 ? (
              <section className="border-t border-[#d8d8d4] py-10">
                <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">Associated reference</p>
                <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Cartridge record</h2>
                {firearm.cartridges.map((cartridge) => (
                  <div key={cartridge.id} className="mt-6 border-l-2 border-[#b77d35] pl-5">
                    <h3 className="font-semibold">{cartridge.name}</h3>
                    {cartridge.designation ? <p className="mt-2 text-xs text-[#777d77]">{cartridge.designation}</p> : null}
                    {cartridge.historical_notes ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[#626863]">{cartridge.historical_notes}</p> : null}
                    {cartridge.sources?.map((source) => <p key={source.id} className="mt-3 text-xs text-[#777d77]">{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[#a36e30]">{source.title} <ArrowUpRight size={11} className="inline" /></a> : source.title}</p>)}
                  </div>
                ))}
              </section>
            ) : null}

            {firearm.historical_events.length > 0 ? (
              <section className="border-t border-[#d8d8d4] py-10">
                <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">Chronology</p>
                <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Historical timeline</h2>
                <div className="mt-7">
                  {firearm.historical_events.slice().sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)).map((event) => (
                    <div key={event.id} className="grid grid-cols-[72px_1fr] gap-5 border-l border-[#d8d8d4] pb-7 pl-5 last:pb-0">
                      <span className="relative text-sm font-semibold text-[#a36e30] before:absolute before:-left-[1.62rem] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[#b77d35]">{event.year ?? "—"}</span>
                      <div><h3 className="text-sm font-semibold">{event.title}</h3>{event.description ? <p className="mt-2 text-sm leading-7 text-[#626863]">{event.description}</p> : null}</div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section id="references" className="scroll-mt-28 border-t border-[#d8d8d4] py-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">Research trail</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Sources and citations</h2>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-[#626863]">References are attached to claims so readers can trace historical statements and technical facts back to their source.</p>
              {technical ? (
                <div className="mt-6 border-y border-[#dedfdb] py-5">
                  <p className="text-sm font-semibold">Manufacturer technical record</p>
                  <a href={technical.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 text-sm text-[#8b5d2d] hover:text-black">GLOCK — {technical.model} {technical.generation} <ArrowUpRight size={14} /></a>
                  <a href={technical.technologyUrl} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-2 text-sm text-[#8b5d2d] hover:text-black">GLOCK — Gen6 technology reference <ArrowUpRight size={14} /></a>
                </div>
              ) : null}
              {firearm.assertions.length === 0 ? (
                <p className="mt-6 border-y border-[#dedfdb] py-5 text-sm text-[#777d77]">No claim-level references have been attached to this entry yet.</p>
              ) : (
                <div className="mt-6 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {firearm.assertions.map((assertion, index) => (
                    <div key={assertion.id} className="py-5">
                      <p className="text-[.62rem] uppercase tracking-[.15em] text-[#a36e30]">Reference {String(index + 1).padStart(2, "0")} · {assertion.verification_status} · {assertion.confidence}</p>
                      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#343a35]">{assertion.claim_text}</p>
                      <p className="mt-3 text-xs text-[#777d77]">{assertion.source.title}{assertion.source.publisher ? ` · ${assertion.source.publisher}` : ""}{assertion.source.published_year ? ` · ${assertion.source.published_year}` : ""}{assertion.page_reference ? ` · p. ${assertion.page_reference}` : ""}</p>
                      {assertion.source.url ? <a href={assertion.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#8b5d2d] hover:text-black">Open source <ArrowUpRight size={12} /></a> : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </article>

          <aside className="h-fit lg:sticky lg:top-24">
            <div className="border border-[#d8d8d4] bg-[#f7f7f5] p-5">
              <p className="text-[.62rem] font-bold uppercase tracking-[.17em] text-[#a36e30]">Archive file</p>
              <h2 className="mt-3 font-[Georgia,serif] text-2xl">At a glance</h2>
              <div className="mt-5 divide-y divide-[#dedfdb]">
                {facts.map((fact) => <div key={fact.label} className="py-3"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">{fact.label}</p><p className="mt-1 text-sm text-[#272d29]">{fact.value}</p></div>)}
                {technical ? <div className="py-3"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Generation</p><p className="mt-1 text-sm text-[#272d29]">{technical.generation}</p></div> : null}
              </div>
              <div className="mt-5 border-t border-[#dedfdb] pt-4">
                <p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Claim-level references</p>
                <p className="mt-1 font-[Georgia,serif] text-3xl">{firearm.assertions.length + (technical ? 2 : 0)}</p>
              </div>
              <div className="mt-5 border-t border-[#dedfdb] pt-4">
                <p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Archive photographs</p>
                <p className="mt-1 font-[Georgia,serif] text-3xl">{firearm.media_assets.length}</p>
              </div>
              <p className="mt-5 border-t border-[#dedfdb] pt-4 text-xs leading-6 text-[#747a74]">Independent historical reference. Not a sales listing or a manufacturer endorsement.</p>
            </div>
          </aside>
        </div>

        {firearm.media_assets.length > 0 ? (
          <section id="gallery" className="scroll-mt-28 border-t border-[#d8d8d4] py-12">
            <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">Visual documents</p>
            <h2 className="font-[Georgia,serif] text-4xl text-[#171918] sm:text-5xl">Photographic archive</h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[#626863]">Historical and community photographs, with creator credits and reuse terms. Generation labels appear only where the original source identifies them.</p>
            <div className="mt-8 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {firearm.media_assets.map((media, index) => (
                <figure key={media.id} className="border-t border-[#d8d8d4] pt-3">
                  <div className="flex aspect-[4/3] items-center justify-center bg-[#f0f0ee] p-3">
                    <img src={media.asset_url} alt={media.alt_text || media.title} loading="lazy" decoding="async" className="h-full w-full object-contain" />
                  </div>
                  <figcaption className="pt-4">
                    <p className="text-[.62rem] font-semibold uppercase tracking-[.15em] text-[#a36e30]">Image {String(index + 1).padStart(2, "0")}</p>
                    <p className="mt-2 text-sm font-medium">{media.title}</p>
                    <p className="mt-2 text-xs leading-5 text-[#737873]">{media.attribution || `Credit: ${media.creator || media.rights_holder || "Unspecified creator"}`}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#dedfdb] pt-3">
                      <span className="text-[.6rem] uppercase tracking-wider text-[#7a807a]">{media.license_name || "License not recorded"}</span>
                      {media.source_url ? <a href={media.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#8b5d2d] hover:text-black">Original record <ArrowUpRight size={12} /></a> : null}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <footer className="mt-8 flex flex-col gap-3 border-t border-[#d8d8d4] py-7 text-xs text-[#7a807a] sm:flex-row sm:items-center sm:justify-between">
          <span className="font-bold tracking-[.18em] text-[#272d29]">RECOILLAB.</span>
          <span>Independent firearm history and research archive.</span>
          <Link href="/firearms" className="inline-flex items-center gap-2 text-[#8b5d2d] hover:text-black"><FileText size={13} /> Browse all records</Link>
        </footer>
      </div>
    </main>
  );
}
