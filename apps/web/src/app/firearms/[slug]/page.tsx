import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Factory,
  FileText,
  Gauge,
  Layers3,
  MapPin,
  Ruler,
  ShieldCheck,
  Weight,
} from "lucide-react";
import { notFound } from "next/navigation";

import { getFirearm } from "@/lib/api/firearms";

type PageParams = { params: Promise<{ slug: string }> };
type DataRecord = Record<string, unknown>;
type TechnicalItem = DataRecord & {
  label?: string;
  value?: string | number;
  unit?: string;
  group?: string;
  note?: string;
  source_title?: string;
  source_url?: string;
};
type FeatureItem = DataRecord & {
  title?: string;
  description?: string;
  source_title?: string;
  source_url?: string;
};
type DimensionItem = DataRecord & {
  reference?: string;
  label?: string;
  value?: string | number;
  unit?: string;
  imperial_value?: string | number;
  imperial_unit?: string;
  source_title?: string;
  source_url?: string;
};

export async function generateMetadata({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  return {
    title: firearm?.name ?? "Firearm profile",
    description: firearm?.summary ?? "Historical and technical reference entry from the RecoilLab archive.",
  };
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function displayValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function specValue(item: TechnicalItem): string {
  return [displayValue(item.value), displayValue(item.unit)].filter(Boolean).join(" ");
}

function SpecIcon({ label }: { label: string }) {
  const normalized = label.toLowerCase();
  const Icon = normalized.includes("weight") || normalized.includes("mass")
    ? Weight
    : normalized.includes("length") || normalized.includes("width") || normalized.includes("height") || normalized.includes("barrel")
      ? Ruler
      : normalized.includes("calib") || normalized.includes("chamber") || normalized.includes("pressure")
        ? Gauge
        : normalized.includes("capacity") || normalized.includes("magazine")
          ? Layers3
          : normalized.includes("action") || normalized.includes("system") || normalized.includes("mechanism")
            ? ShieldCheck
            : normalized.includes("trigger") || normalized.includes("rate")
              ? Activity
              : BookOpen;
  return <Icon size={30} strokeWidth={1.5} />;
}

function SourceLink({ title, url }: { title?: unknown; url?: unknown }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#8b5d2d] hover:text-black">
      {displayValue(title) || "Open source"} <ArrowUpRight size={12} />
    </a>
  );
}

function HistorySection({ title, content }: { title: string; content?: string | null }) {
  return (
    <div className="border-t border-[#dedfdb] py-6 first:border-t-0">
      <h3 className="text-sm font-semibold text-[#272d29]">{title}</h3>
      {content ? (
        <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-8 text-[#626863]">{content}</p>
      ) : (
        <p className="mt-3 text-sm text-[#8a908a]">No information has been documented for this section yet.</p>
      )}
    </div>
  );
}

export default async function FirearmProfilePage({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  if (!firearm) notFound();

  const technicalItems = (firearm.technical_data ?? []) as TechnicalItem[];
  const technicalFeatures = (firearm.technical_features ?? []) as FeatureItem[];
  const dimensions = (firearm.dimensions ?? []) as DimensionItem[];
  const dimensionDiagramUrl = safeHttpUrl(firearm.dimension_diagram_url);
  const heroMedia = firearm.media_assets[0] ?? null;

  const facts = [
    { label: "Introduced", value: firearm.introduction_year?.toString(), icon: CalendarDays },
    { label: "Manufacturer", value: firearm.manufacturer?.name, icon: Factory },
    { label: "Country of origin", value: firearm.country?.name, icon: MapPin },
    { label: "Category", value: firearm.category?.name, icon: BookOpen },
  ].filter((fact) => fact.value);

  const technicalGroups = new Map<string, TechnicalItem[]>();
  for (const item of technicalItems) {
    const group = displayValue(item.group) || "Specifications";
    const existing = technicalGroups.get(group) ?? [];
    existing.push(item);
    technicalGroups.set(group, existing);
  }

  const navigation = [
    { id: "overview", label: "Overview" },
    { id: "history", label: "History" },
    { id: "features", label: "Design features" },
    { id: "technical-data", label: "Technical data" },
    { id: "dimensions", label: "Dimensions" },
    { id: "variants", label: "Variants" },
    { id: "timeline", label: "Timeline" },
    { id: "references", label: "References" },
    { id: "photographs", label: "Photographs" },
  ];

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
        <div className="mx-auto grid min-h-[480px] max-w-[1500px] items-center gap-5 px-6 py-10 lg:grid-cols-[1fr_1.25fr] lg:px-10 lg:py-12">
          <div className="order-2 pb-2 lg:order-1 lg:pb-6">
            <p className="text-[.65rem] font-bold uppercase tracking-[.2em] text-[#a36e30]">{firearm.category?.name ?? "Firearm record"} · Historical reference</p>
            <h1 className="mt-5 text-6xl font-bold leading-[.98] tracking-[-.06em] sm:text-8xl">{firearm.name}</h1>
            <p className="mt-5 text-xl text-[#343936] sm:text-2xl">{firearm.category?.name ?? "Documented model"}{firearm.introduction_year ? ` | Introduced ${firearm.introduction_year}` : ""}</p>
            {firearm.summary ? <p className="mt-6 max-w-xl text-sm leading-7 text-[#616662]">{firearm.summary}</p> : null}
            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-xs text-[#565c57]">
              {facts.map((fact) => {
                const Icon = fact.icon;
                return <span key={fact.label} className="inline-flex items-center gap-2"><Icon size={14} className="text-[#a36e30]" />{fact.value}</span>;
              })}
            </div>
            <p className="mt-8 text-[.62rem] uppercase tracking-[.15em] text-[#7b817c]">Independent historical and technical documentation</p>
          </div>

          <div className="order-1 flex min-h-[260px] items-center justify-center lg:order-2 lg:min-h-[390px]">
            {heroMedia ? (
              <figure className="w-full">
                <div className="flex h-[270px] items-center justify-center sm:h-[340px] lg:h-[390px]">
                  <img src={heroMedia.asset_url} alt={heroMedia.alt_text || heroMedia.title} className="max-h-full max-w-full object-contain mix-blend-multiply" />
                </div>
                <figcaption className="mx-auto mt-2 max-w-xl text-center text-[.62rem] uppercase tracking-[.12em] text-[#7b817c]">
                  Archive photograph · {heroMedia.title} · {heroMedia.creator || "Creator not recorded"}
                  <span className="mt-1 block normal-case tracking-normal">Image is presented as a historical reference; generation is not inferred from appearance.</span>
                </figcaption>
              </figure>
            ) : (
              <div className="flex h-[330px] w-full items-center justify-center border border-[#d6d7d3] bg-[#e8e9e6]">
                <div className="text-center">
                  <p className="text-7xl font-bold tracking-[-.08em] text-[#c5c8c2]">{firearm.name}</p>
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
          <span>{firearm.name}</span>
        </div>
      </div>

      <nav aria-label="Record sections" className="sticky top-0 z-30 border-b border-[#383d39] bg-[#1d211e] text-white shadow-sm">
        <div className="mx-auto flex max-w-[1500px] gap-8 overflow-x-auto px-6 lg:px-10">
          {navigation.map((item) => (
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
              {firearm.technical_overview ? (
                <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-8 text-[#5c605d]">{firearm.technical_overview}</p>
              ) : (
                <p className="mt-5 max-w-3xl text-sm leading-8 text-[#5c605d]">{firearm.summary || "A historical reference record. Detailed overview text has not yet been added."}</p>
              )}
            </section>

            <section id="history" className="scroll-mt-28 border-t border-[#d8d8d4] py-11">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">02 / Historical record</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918] sm:text-4xl">History and development</h2>
              <div className="mt-5 divide-y divide-[#dedfdb]">
                <HistorySection title="Historical background" content={firearm.historical_background} />
                <HistorySection title="Development history" content={firearm.development_history} />
                <HistorySection title="Service history" content={firearm.service_history} />
                <HistorySection title="Production history" content={firearm.production_history} />
              </div>
            </section>

            <section id="features" className="scroll-mt-28 border-t border-[#d8d8d4] py-11">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">03 / Design notes</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918] sm:text-4xl">Design features</h2>
              {technicalFeatures.length ? (
                <div className="mt-7 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {technicalFeatures.map((feature, index) => (
                    <div key={`${displayValue(feature.title)}-${index}`} className="grid gap-3 py-5 sm:grid-cols-[54px_220px_1fr] sm:gap-5">
                      <span className="text-sm text-[#a36e30]">{String(index + 1).padStart(2, "0")}</span>
                      <h3 className="text-sm font-semibold text-[#202522]">{displayValue(feature.title) || "Design note"}</h3>
                      <div>
                        <p className="text-sm leading-7 text-[#666c67]">{displayValue(feature.description)}</p>
                        <SourceLink title={feature.source_title} url={feature.source_url} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-sm leading-7 text-[#777d77]">Model-specific design features have not yet been documented in this entry.</p>
              )}
            </section>

            <section id="technical-data" className="scroll-mt-28 border-t border-[#d8d8d4] bg-[#f0f0ee] -mx-6 px-6 py-12 lg:-mx-10 lg:px-10">
              <p className="mb-3 text-center text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">04 / Model reference</p>
              <h2 className="text-center text-4xl font-bold tracking-tight text-[#171918] sm:text-5xl">Technical Data</h2>
              <div className="mx-auto mt-7 h-px max-w-5xl bg-[#c9cbc6]" />
              {technicalGroups.size ? (
                <div className="mx-auto mt-8 max-w-5xl space-y-9">
                  {[...technicalGroups.entries()].map(([group, items]) => (
                    <div key={group}>
                      <p className="mb-4 text-[.62rem] font-bold uppercase tracking-[.17em] text-[#8b6a45]">{group}</p>
                      <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                        {items.map((item, index) => (
                          <div key={`${displayValue(item.label)}-${index}`} className="flex min-h-[84px] items-center gap-5">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center text-[#8f9690]"><SpecIcon label={displayValue(item.label)} /></div>
                            <div>
                              <h3 className="text-base font-bold text-[#202522]">{displayValue(item.label) || "Specification"}</h3>
                              <p className="mt-1 text-sm leading-6 text-[#424843]">{specValue(item) || "Not recorded"}</p>
                              {item.note ? <p className="mt-1 text-xs leading-5 text-[#737873]">{displayValue(item.note)}</p> : null}
                              <SourceLink title={item.source_title} url={item.source_url} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mx-auto mt-9 max-w-2xl text-center text-sm leading-7 text-[#737873]">Model-specific technical specifications have not yet been entered. The archive does not substitute estimates or values from another model.</p>
              )}
            </section>

            <section id="dimensions" className="scroll-mt-28 border-t border-[#d8d8d4] py-12">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">05 / Physical reference</p>
              <h2 className="font-[Georgia,serif] text-4xl text-[#171918]">Dimensions</h2>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-[#5c605d]">Published measurements are recorded per model. Metric and imperial values are displayed together where the source provides both.</p>
              {dimensions.length ? (
                <div className="mt-8 grid gap-8 xl:grid-cols-[.9fr_1.1fr]">
                  <div className="divide-y divide-[#d8d8d4] border-y border-[#d8d8d4]">
                    <div className="grid grid-cols-[54px_1fr_auto] gap-3 py-4 text-[.62rem] font-bold uppercase tracking-[.12em] text-[#7b817c]"><span>No.</span><span>Measurement</span><span>Value</span></div>
                    {dimensions.map((dimension, index) => (
                      <div key={`${displayValue(dimension.reference)}-${displayValue(dimension.label)}-${index}`} className="grid grid-cols-[54px_1fr_auto] items-center gap-3 py-4">
                        <span className="text-sm font-semibold text-[#a36e30]">{displayValue(dimension.reference) || String(index + 1).padStart(2, "0")}</span>
                        <span className="text-sm text-[#343a35]">{displayValue(dimension.label) || "Measurement"}</span>
                        <span className="text-right text-sm font-medium tabular-nums text-[#202522]">
                          {displayValue(dimension.value)}{dimension.unit ? ` ${displayValue(dimension.unit)}` : ""}
                          {dimension.imperial_value !== undefined && dimension.imperial_value !== null ? <span className="mt-1 block text-xs font-normal text-[#777d77]">{displayValue(dimension.imperial_value)}{dimension.imperial_unit ? ` ${displayValue(dimension.imperial_unit)}` : ""}</span> : null}
                          <SourceLink title={dimension.source_title} url={dimension.source_url} />
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex min-h-[260px] items-center justify-center border border-[#d8d8d4] bg-[#f7f7f5] p-5">
                    {dimensionDiagramUrl ? (
                      <img src={dimensionDiagramUrl} alt={firearm.dimension_diagram_alt || `${firearm.name} dimension reference drawing`} className="max-h-[520px] w-full object-contain" />
                    ) : (
                      <div className="max-w-sm text-center">
                        <Ruler size={34} strokeWidth={1.3} className="mx-auto text-[#a36e30]" />
                        <p className="mt-4 text-sm font-semibold text-[#343a35]">No dimension drawing archived</p>
                        <p className="mt-2 text-xs leading-6 text-[#777d77]">A model-specific source drawing can be added from the admin editor. This page will not substitute a generic silhouette.</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-8 border border-[#d8d8d4] bg-[#f7f7f5] px-6 py-10 text-center">
                  <Ruler size={30} strokeWidth={1.3} className="mx-auto text-[#a36e30]" />
                  <p className="mt-4 text-sm font-semibold text-[#343a35]">Measurements not yet documented</p>
                  <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-[#777d77]">Dimensions are specific to each firearm model and variant. They will appear here when supported by a source.</p>
                </div>
              )}
            </section>

            <section id="variants" className="scroll-mt-28 border-t border-[#d8d8d4] py-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">06 / Model family</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Documented variants</h2>
              {firearm.variants.length ? (
                <div className="mt-6 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {firearm.variants.map((variant) => (
                    <div key={variant.id} className="py-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h3 className="text-base font-semibold">{variant.name}</h3>
                        <span className="text-xs text-[#a36e30]">{variant.introduction_year ? `Introduced ${variant.introduction_year}` : "Date not recorded"}</span>
                      </div>
                      {variant.production_start_year || variant.production_end_year ? <p className="mt-2 text-xs text-[#777d77]">Recorded production period: {variant.production_start_year ?? "Unknown"}–{variant.production_end_year ?? "Unknown"}</p> : null}
                      {variant.description ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[#626863]">{variant.description}</p> : null}
                      {variant.sources?.length ? <div className="mt-4 space-y-2">{variant.sources.map((source) => <p key={source.id} className="text-xs text-[#777d77]">{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[#a36e30]">{source.title} <ArrowUpRight size={11} className="inline" /></a> : source.title}</p>)}</div> : null}
                    </div>
                  ))}
                </div>
              ) : <p className="mt-5 text-sm leading-7 text-[#777d77]">No model variants have been documented yet.</p>}
            </section>

            <section className="border-t border-[#d8d8d4] py-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">07 / Related reference</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Associated cartridges</h2>
              {firearm.cartridges.length ? (
                <div className="mt-6 space-y-6">
                  {firearm.cartridges.map((cartridge) => (
                    <div key={cartridge.id} className="border-l-2 border-[#b77d35] pl-5">
                      <h3 className="font-semibold">{cartridge.name}</h3>
                      {cartridge.designation ? <p className="mt-2 text-xs text-[#777d77]">{cartridge.designation}</p> : null}
                      {cartridge.historical_notes ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[#626863]">{cartridge.historical_notes}</p> : null}
                      {cartridge.sources?.map((source) => <p key={source.id} className="mt-3 text-xs text-[#777d77]">{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[#a36e30]">{source.title} <ArrowUpRight size={11} className="inline" /></a> : source.title}</p>)}
                    </div>
                  ))}
                </div>
              ) : <p className="mt-5 text-sm leading-7 text-[#777d77]">No associated cartridge records have been linked to this entry.</p>}
            </section>

            <section className="border-t border-[#d8d8d4] py-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">08 / People and organizations</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Designers and contributors</h2>
              {firearm.designers.length ? (
                <div className="mt-6 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {firearm.designers.map((designer) => (
                    <div key={designer.id} className="grid gap-3 py-5 sm:grid-cols-[190px_1fr]">
                      <div><h3 className="text-sm font-semibold">{designer.name}</h3>{designer.birth_year || designer.death_year ? <p className="mt-2 text-xs text-[#777d77]">{designer.birth_year ?? "?"} – {designer.death_year ?? "?"}</p> : null}</div>
                      {designer.biography ? <p className="text-sm leading-7 text-[#626863]">{designer.biography}</p> : <p className="text-sm text-[#777d77]">No biographical note has been added.</p>}
                    </div>
                  ))}
                </div>
              ) : <p className="mt-5 text-sm leading-7 text-[#777d77]">Designer and contributor records have not been linked to this model yet.</p>}
            </section>

            <section id="timeline" className="scroll-mt-28 border-t border-[#d8d8d4] py-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">09 / Chronology</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Historical timeline</h2>
              {firearm.historical_events.length ? (
                <div className="mt-7">
                  {firearm.historical_events.slice().sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)).map((event) => (
                    <div key={event.id} className="grid grid-cols-[72px_1fr] gap-5 border-l border-[#d8d8d4] pb-7 pl-5 last:pb-0">
                      <span className="relative text-sm font-semibold text-[#a36e30] before:absolute before:-left-[1.62rem] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[#b77d35]">{event.year ?? "—"}</span>
                      <div><h3 className="text-sm font-semibold">{event.title}</h3>{event.description ? <p className="mt-2 text-sm leading-7 text-[#626863]">{event.description}</p> : null}</div>
                    </div>
                  ))}
                </div>
              ) : <p className="mt-5 text-sm leading-7 text-[#777d77]">No dated events have been added to the timeline yet.</p>}
            </section>

            <section id="references" className="scroll-mt-28 border-t border-[#d8d8d4] py-10">
              <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">10 / Research trail</p>
              <h2 className="font-[Georgia,serif] text-3xl text-[#171918]">Sources and citations</h2>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-[#626863]">References are attached to individual statements and data entries so readers can trace claims and technical information to the recorded source.</p>
              {firearm.assertions.length ? (
                <div className="mt-6 divide-y divide-[#dedfdb] border-y border-[#dedfdb]">
                  {firearm.assertions.map((assertion, index) => (
                    <div key={assertion.id} className="py-5">
                      <p className="text-[.62rem] uppercase tracking-[.15em] text-[#a36e30]">Claim {String(index + 1).padStart(2, "0")} · {assertion.verification_status} · {assertion.confidence}</p>
                      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#343a35]">{assertion.claim_text}</p>
                      <p className="mt-3 text-xs text-[#777d77]">{assertion.source.title}{assertion.source.publisher ? ` · ${assertion.source.publisher}` : ""}{assertion.source.published_year ? ` · ${assertion.source.published_year}` : ""}{assertion.page_reference ? ` · p. ${assertion.page_reference}` : ""}</p>
                      <SourceLink title="Open original reference" url={assertion.source.url} />
                    </div>
                  ))}
                </div>
              ) : <p className="mt-6 border-y border-[#dedfdb] py-5 text-sm text-[#777d77]">No claim-level references have been attached to this entry yet.</p>}
            </section>
          </article>

          <aside className="h-fit lg:sticky lg:top-24">
            <div className="border border-[#d8d8d4] bg-[#f7f7f5] p-5">
              <p className="text-[.62rem] font-bold uppercase tracking-[.17em] text-[#a36e30]">Archive file</p>
              <h2 className="mt-3 font-[Georgia,serif] text-2xl">At a glance</h2>
              <div className="mt-5 divide-y divide-[#dedfdb]">
                {facts.map((fact) => <div key={fact.label} className="py-3"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">{fact.label}</p><p className="mt-1 text-sm text-[#272d29]">{fact.value}</p></div>)}
                {firearm.operating_mechanism ? <div className="py-3"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Operating mechanism</p><p className="mt-1 text-sm text-[#272d29]">{firearm.operating_mechanism}</p></div> : null}
                {firearm.action_type ? <div className="py-3"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Action type</p><p className="mt-1 text-sm text-[#272d29]">{firearm.action_type}</p></div> : null}
              </div>
              <div className="mt-5 border-t border-[#dedfdb] pt-4"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Technical data points</p><p className="mt-1 font-[Georgia,serif] text-3xl">{technicalItems.length}</p></div>
              <div className="mt-5 border-t border-[#dedfdb] pt-4"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Documented dimensions</p><p className="mt-1 font-[Georgia,serif] text-3xl">{dimensions.length}</p></div>
              <div className="mt-5 border-t border-[#dedfdb] pt-4"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Research references</p><p className="mt-1 font-[Georgia,serif] text-3xl">{firearm.assertions.length}</p></div>
              <div className="mt-5 border-t border-[#dedfdb] pt-4"><p className="text-[.6rem] uppercase tracking-[.14em] text-[#818780]">Archive photographs</p><p className="mt-1 font-[Georgia,serif] text-3xl">{firearm.media_assets.length}</p></div>
              <p className="mt-5 border-t border-[#dedfdb] pt-4 text-xs leading-6 text-[#747a74]">Independent historical reference. Not a sales listing or a manufacturer endorsement.</p>
            </div>
          </aside>
        </div>

        <section id="photographs" className="scroll-mt-28 border-t border-[#d8d8d4] py-12">
          <p className="mb-3 text-[.65rem] font-bold uppercase tracking-[.18em] text-[#a36e30]">11 / Visual documents</p>
          <h2 className="font-[Georgia,serif] text-4xl text-[#171918] sm:text-5xl">Photographic archive</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[#626863]">Historical and community photographs, with creator credits and reuse terms. Generation labels appear only where the original source identifies them.</p>
          {firearm.media_assets.length ? (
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
          ) : (
            <p className="mt-8 border border-[#d8d8d4] bg-[#f7f7f5] p-8 text-sm text-[#777d77]">No approved photographs are currently attached to this record.</p>
          )}
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-[#d8d8d4] py-7 text-xs text-[#7a807a] sm:flex-row sm:items-center sm:justify-between">
          <span className="font-bold tracking-[.18em] text-[#272d29]">RECOILLAB.</span>
          <span>Independent firearm history and research archive.</span>
          <Link href="/firearms" className="inline-flex items-center gap-2 text-[#8b5d2d] hover:text-black"><FileText size={13} /> Browse all records</Link>
        </footer>
      </div>
    </main>
  );
}
