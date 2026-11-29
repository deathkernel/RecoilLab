import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Database,
  Factory,
  FileText,
  Gauge,
  Layers3,
  MapPin,
  Ruler,
  ScanLine,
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
    title: firearm?.name ?? "Firearm dossier",
    description: firearm?.summary ?? "Historical and technical codex entry from the RecoilLab archive.",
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
  return <Icon size={21} strokeWidth={1.6} />;
}

function SourceLink({ title, url }: { title?: unknown; url?: unknown }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:text-white">
      {displayValue(title) || "Open source"} <ArrowUpRight size={12} />
    </a>
  );
}

function SectionHeading({
  number,
  eyebrow,
  title,
  count,
}: {
  number: string;
  eyebrow: string;
  title: string;
  count?: string;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 flex items-center gap-2 text-[.62rem] font-extrabold uppercase tracking-[.18em] text-[var(--accent)]">
          <span className="hud-number">{number}</span><span className="h-px w-7 bg-[var(--accent)]/50" />{eyebrow}
        </p>
        <h2 className="hud-section-title">{title}</h2>
      </div>
      {count ? <span className="hud-chip">{count}</span> : null}
    </div>
  );
}

function HistoryPanel({ title, content, index }: { title: string; content?: string | null; index: string }) {
  return (
    <div className="grid gap-3 border-b border-[var(--line)] py-5 last:border-b-0 sm:grid-cols-[3.5rem_1fr]">
      <span className="hud-number pt-1">{index}</span>
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--foreground)]">{title}</h3>
        {content ? (
          <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#a8b7ab]">{content}</p>
        ) : (
          <p className="mt-3 text-sm text-[var(--muted)]">This archive section has not been documented yet.</p>
        )}
      </div>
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
    { label: "Country", value: firearm.country?.name, icon: MapPin },
    { label: "Class", value: firearm.category?.name, icon: BookOpen },
  ].filter((fact) => fact.value);

  const technicalGroups = new Map<string, TechnicalItem[]>();
  for (const item of technicalItems) {
    const group = displayValue(item.group) || "Specifications";
    const groupItems = technicalGroups.get(group) ?? [];
    groupItems.push(item);
    technicalGroups.set(group, groupItems);
  }

  const recordCode = `RL-${String(firearm.id).padStart(5, "0")}`;
  const navigation = [
    { id: "overview", label: "Overview", number: "01" },
    { id: "history", label: "History", number: "02" },
    { id: "features", label: "Features", number: "03" },
    { id: "technical-data", label: "Technical data", number: "04" },
    { id: "dimensions", label: "Dimensions", number: "05" },
    { id: "variants", label: "Variants", number: "06" },
    { id: "timeline", label: "Timeline", number: "07" },
    { id: "references", label: "Evidence", number: "08" },
    { id: "photographs", label: "Image archive", number: "09" },
  ];

  return (
    <main className="game-shell text-[var(--foreground)]">
      <div className="pointer-events-none absolute inset-0 z-0 game-grid opacity-40" />
      <div className="pointer-events-none absolute inset-0 z-0 hud-scanline opacity-30" />

      <header className="hud-topbar sticky top-0 z-40">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-5 px-5 py-4 lg:px-10">
          <Link href="/" className="hud-focus inline-flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center border border-[var(--accent)]/60 bg-[var(--accent)]/10 text-[var(--accent)]"><ScanLine size={19}/></span>
            <span>
              <span className="block text-sm font-black tracking-[.2em]">RECOILLAB<span className="text-[var(--accent)]">.</span></span>
              <span className="mt-1 block text-[.52rem] font-bold tracking-[.2em] text-[var(--muted)]">HISTORICAL COMBAT ARMS CODEX</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-[.62rem] font-extrabold tracking-[.16em] text-[#90a195] md:flex">
            <Link href="/firearms" className="transition hover:text-[var(--accent)]">DATABASE</Link>
            <Link href="/timeline" className="transition hover:text-[var(--accent)]">CHRONOLOGY</Link>
            <Link href="/manufacturers" className="transition hover:text-[var(--accent)]">MANUFACTURERS</Link>
            <Link href="/about" className="transition hover:text-[var(--accent)]">ABOUT</Link>
          </nav>
          <Link href="/search" className="hud-focus border border-[var(--line)] px-3 py-2 text-[.6rem] font-extrabold tracking-[.14em] text-[var(--accent)] transition hover:border-[var(--accent)]">SEARCH <ArrowUpRight size={12} className="ml-1 inline"/></Link>
        </div>
      </header>

      <section className="relative z-10 border-b border-[var(--line)]">
        <div className="mx-auto max-w-[1600px] px-5 pb-8 pt-7 lg:px-10 lg:pt-10">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <Link href="/firearms" className="inline-flex items-center gap-2 text-[.62rem] font-extrabold tracking-[.16em] text-[var(--muted)] transition hover:text-[var(--accent)]"><ArrowLeft size={14}/> BACK TO DATABASE</Link>
            <div className="flex flex-wrap gap-2">
              <span className="hud-chip hud-chip--accent"><Database size={12}/> PUBLIC RECORD</span>
              <span className="hud-chip"><ClipboardList size={12}/> DOSSIER {recordCode}</span>
            </div>
          </div>

          <div className="grid items-center gap-8 xl:grid-cols-[.88fr_1.12fr]">
            <div className="relative z-10 py-5">
              <p className="eyebrow">RECORD CLASS // {firearm.category?.name ?? "UNCLASSIFIED"}</p>
              <h1 className="hud-title hud-glow mt-5 max-w-3xl">{firearm.name}</h1>
              <div className="mt-5 flex flex-wrap gap-2">
                {firearm.category?.name ? <span className="hud-chip hud-chip--orange">{firearm.category.name}</span> : null}
                {firearm.manufacturer?.name ? <span className="hud-chip">{firearm.manufacturer.name}</span> : null}
                {firearm.country?.name ? <span className="hud-chip">{firearm.country.name}</span> : null}
              </div>
              {firearm.summary ? <p className="mt-7 max-w-2xl border-l-2 border-[var(--accent)]/70 pl-4 text-sm leading-7 text-[#a8b7ab]">{firearm.summary}</p> : null}
              <div className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
                {facts.map((fact) => {
                  const Icon = fact.icon;
                  return (
                    <div key={fact.label} className="hud-stat">
                      <Icon size={16} className="mb-3 text-[var(--accent)]"/>
                      <p className="hud-label">{fact.label}</p>
                      <p className="mt-2 truncate text-xs font-bold text-[var(--foreground)]">{fact.value}</p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[.61rem] font-bold uppercase tracking-[.14em] text-[var(--muted)]">
                {firearm.operating_mechanism ? <span>MECHANISM <b className="ml-2 text-[var(--foreground)]">{firearm.operating_mechanism}</b></span> : null}
                {firearm.action_type ? <span>ACTION <b className="ml-2 text-[var(--foreground)]">{firearm.action_type}</b></span> : null}
              </div>
            </div>

            <div className="hud-panel relative p-3 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="hud-label flex items-center gap-2"><ScanLine size={13} className="text-[var(--accent)]"/> MODEL INSPECTION VIEW</span>
                <span className="font-mono text-[.58rem] tracking-widest text-[var(--muted)]">IMG / 01</span>
              </div>
              <div className="hud-image-frame flex h-[260px] items-center justify-center sm:h-[340px] xl:h-[390px]">
                {heroMedia ? (
                  <img src={heroMedia.asset_url} alt={heroMedia.alt_text || heroMedia.title} className="max-h-full max-w-full object-contain p-3"/>
                ) : (
                  <div className="text-center">
                    <div className="hud-monogram">{firearm.name.slice(0,1)}</div>
                    <p className="mt-4 text-[.62rem] font-bold tracking-[.18em] text-[var(--muted)]">VISUAL RECORD PENDING</p>
                  </div>
                )}
                <span className="absolute bottom-3 left-4 bg-black/60 px-2 py-1 font-mono text-[.55rem] tracking-widest text-[var(--accent)]">ARCHIVE VISUAL // NOT A PRODUCT RENDER</span>
              </div>
              {heroMedia ? <p className="mt-3 text-[.61rem] leading-5 text-[var(--muted)]">CREDIT: {heroMedia.creator || heroMedia.rights_holder || "NOT RECORDED"} · {heroMedia.license_name || "RIGHTS NOT RECORDED"}</p> : null}
              <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3">
                <span className="hud-label">RECOILLAB / VISUAL ARCHIVE</span>
                <span className="font-mono text-[.58rem] tracking-widest text-[var(--accent)]">ENTRY {recordCode}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-30 hud-nav sticky top-[65px]">
        <nav aria-label="Dossier sections" className="mx-auto flex max-w-[1600px] gap-7 overflow-x-auto px-5 lg:px-10">
          {navigation.map((item) => (
            <a key={item.id} href={`#${item.id}`} className="hud-nav-link hud-focus"><span className="hud-number">{item.number}</span>{item.label}</a>
          ))}
        </nav>
      </div>

      <div className="relative z-10 mx-auto grid max-w-[1600px] gap-8 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 lg:px-10 lg:py-12">
        <article className="min-w-0">
          <section id="overview" className="hud-section scroll-mt-32 border-t-0 pt-0">
            <SectionHeading number="01" eyebrow="DATA BRIEFING" title="Overview" count="ENTRY SUMMARY"/>
            <div className="hud-panel p-5 sm:p-7">
              <div className="grid gap-7 md:grid-cols-[1fr_240px]">
                <div>
                  <p className="hud-label">DATABASE SYNOPSIS</p>
                  <p className="mt-4 max-w-3xl text-sm leading-8 text-[#b1c0b4]">{firearm.technical_overview || firearm.summary || "No overview has been recorded for this entry yet."}</p>
                </div>
                <div className="border-t border-[var(--line)] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                  <p className="hud-label">RECORD COUNTS</p>
                  <div className="mt-4 space-y-4">
                    {[
                      ["TECHNICAL DATA", technicalItems.length],
                      ["DIMENSION POINTS", dimensions.length],
                      ["DESIGN NOTES", technicalFeatures.length],
                      ["SOURCE CLAIMS", firearm.assertions.length],
                    ].map(([label, value]) => (
                      <div key={String(label)} className="flex items-center justify-between gap-3">
                        <span className="text-[.61rem] font-bold tracking-wider text-[var(--muted)]">{label}</span>
                        <span className="font-mono text-lg font-bold text-[var(--accent)]">{String(value).padStart(2,"0")}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="history" className="hud-section">
            <SectionHeading number="02" eyebrow="HISTORICAL INTELLIGENCE" title="History & development"/>
            <div className="hud-panel px-5 sm:px-7">
              <HistoryPanel index="02-A" title="Historical background" content={firearm.historical_background}/>
              <HistoryPanel index="02-B" title="Development history" content={firearm.development_history}/>
              <HistoryPanel index="02-C" title="Service history" content={firearm.service_history}/>
              <HistoryPanel index="02-D" title="Production history" content={firearm.production_history}/>
            </div>
          </section>

          <section id="features" className="hud-section">
            <SectionHeading number="03" eyebrow="DESIGN DATABASE" title="Design features" count={`${technicalFeatures.length} ENTRIES`}/>
            {technicalFeatures.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {technicalFeatures.map((feature, index) => (
                  <div key={`${displayValue(feature.title)}-${index}`} className="hud-panel p-5">
                    <div className="flex items-start justify-between gap-4">
                      <span className="hud-number">FEATURE / {String(index+1).padStart(2,"0")}</span>
                      <ShieldCheck size={17} className="text-[var(--accent)]"/>
                    </div>
                    <h3 className="mt-5 text-sm font-extrabold uppercase tracking-wide">{displayValue(feature.title) || "Design note"}</h3>
                    <p className="mt-3 text-sm leading-7 text-[#a8b7ab]">{displayValue(feature.description)}</p>
                    <SourceLink title={feature.source_title} url={feature.source_url}/>
                  </div>
                ))}
              </div>
            ) : (
              <div className="hud-empty text-sm">No model-specific design features have been documented yet.</div>
            )}
          </section>

          <section id="technical-data" className="hud-section">
            <SectionHeading number="04" eyebrow="REFERENCE LOADOUT" title="Technical data" count={`${technicalItems.length} DATA POINTS`}/>
            {technicalGroups.size ? (
              <div className="space-y-7">
                {[...technicalGroups.entries()].map(([group, items]) => (
                  <div key={group}>
                    <div className="mb-3 flex items-center gap-3">
                      <span className="h-px w-6 bg-[var(--accent)]"/>
                      <p className="hud-label">{group}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {items.map((item,index)=>(
                        <div key={`${displayValue(item.label)}-${index}`} className="hud-spec">
                          <div className="flex items-start justify-between gap-3">
                            <div className="hud-spec-icon"><SpecIcon label={displayValue(item.label)}/></div>
                            <span className="font-mono text-[.56rem] tracking-widest text-[#64776a]">SPEC / {String(index+1).padStart(2,"0")}</span>
                          </div>
                          <p className="mt-4 hud-label">{displayValue(item.label) || "SPECIFICATION"}</p>
                          <p className="mt-2 text-lg font-extrabold tracking-tight text-[var(--foreground)]">{specValue(item) || "NOT RECORDED"}</p>
                          {item.note ? <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{displayValue(item.note)}</p> : null}
                          <SourceLink title={item.source_title} url={item.source_url}/>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="hud-empty flex items-start gap-3 text-sm leading-6"><Database size={18} className="mt-0.5 shrink-0 text-[var(--accent)]"/>Technical specifications have not been entered for this model. No values are borrowed from other records.</div>
            )}
          </section>

          <section id="dimensions" className="hud-section">
            <SectionHeading number="05" eyebrow="REFERENCE MEASUREMENTS" title="Dimensions" count={`${dimensions.length} POINTS`}/>
            {dimensions.length ? (
              <div className="grid gap-4 xl:grid-cols-[.95fr_1.05fr]">
                <div className="hud-panel p-4 sm:p-5">
                  <div className="hud-table-row border-b border-[var(--line)] text-[.58rem] font-extrabold tracking-[.14em] text-[var(--muted)]"><span>REF</span><span>MEASUREMENT</span><span>VALUE</span></div>
                  {dimensions.map((dimension,index)=>(
                    <div key={`${displayValue(dimension.reference)}-${displayValue(dimension.label)}-${index}`} className="hud-table-row">
                      <span className="hud-number">{displayValue(dimension.reference) || String(index+1).padStart(2,"0")}</span>
                      <span className="text-xs font-semibold text-[#bac8bd]">{displayValue(dimension.label) || "Measurement"}</span>
                      <span className="text-right font-mono text-xs font-bold text-[var(--foreground)]">
                        {displayValue(dimension.value)}{dimension.unit ? ` ${displayValue(dimension.unit)}` : ""}
                        {dimension.imperial_value !== undefined && dimension.imperial_value !== null ? <span className="mt-1 block text-[.62rem] font-normal text-[var(--muted)]">{displayValue(dimension.imperial_value)}{dimension.imperial_unit ? ` ${displayValue(dimension.imperial_unit)}` : ""}</span> : null}
                        <SourceLink title={dimension.source_title} url={dimension.source_url}/>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="hud-panel flex min-h-[280px] items-center justify-center p-4 sm:p-6">
                  {dimensionDiagramUrl ? (
                    <figure className="w-full">
                      <div className="hud-image-frame flex min-h-[240px] items-center justify-center p-3">
                        <img src={dimensionDiagramUrl} alt={firearm.dimension_diagram_alt || `${firearm.name} dimension reference drawing`} className="max-h-[540px] w-full object-contain"/>
                      </div>
                      <figcaption className="mt-3 hud-label">MODEL-SPECIFIC DIMENSION DRAWING</figcaption>
                    </figure>
                  ) : (
                    <div className="max-w-sm text-center">
                      <Ruler size={34} className="mx-auto text-[var(--accent)]" strokeWidth={1.4}/>
                      <p className="mt-4 text-sm font-bold uppercase tracking-wide">Diagram not archived</p>
                      <p className="mt-2 text-xs leading-6 text-[var(--muted)]">A source drawing can be added from the admin editor. This panel will not substitute a generic silhouette.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hud-empty flex items-start gap-3 text-sm leading-6"><Ruler size={18} className="mt-0.5 shrink-0 text-[var(--accent)]"/>Dimensions are model-specific. Measurements will appear here when a reliable source has been recorded.</div>
            )}
          </section>

          <section id="variants" className="hud-section">
            <SectionHeading number="06" eyebrow="MODEL FAMILY DATABASE" title="Documented variants" count={`${firearm.variants.length} RECORDS`}/>
            {firearm.variants.length ? (
              <div className="space-y-3">
                {firearm.variants.map((variant,index)=>(
                  <div key={variant.id} className="hud-panel p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="hud-number">V-{String(index+1).padStart(2,"0")}</span>
                        <h3 className="text-base font-extrabold uppercase tracking-wide">{variant.name}</h3>
                      </div>
                      <span className="hud-chip">{variant.introduction_year ? `INTRODUCED ${variant.introduction_year}` : "DATE UNKNOWN"}</span>
                    </div>
                    {variant.production_start_year || variant.production_end_year ? <p className="mt-3 text-xs text-[var(--muted)]">RECORDED PRODUCTION PERIOD: {variant.production_start_year ?? "UNKNOWN"}–{variant.production_end_year ?? "UNKNOWN"}</p> : null}
                    {variant.description ? <p className="mt-4 max-w-3xl text-sm leading-7 text-[#a8b7ab]">{variant.description}</p> : null}
                    {variant.sources?.length ? <div className="mt-4 border-t border-[var(--line)] pt-3">{variant.sources.map(source=><p key={source.id} className="mt-2 text-xs text-[var(--muted)]">{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--accent)]">{source.title}<ArrowUpRight size={11}/></a> : source.title}</p>)}</div> : null}
                  </div>
                ))}
              </div>
            ) : <div className="hud-empty text-sm">No variants have been documented for this entry yet.</div>}
          </section>

          <section className="hud-section">
            <SectionHeading number="06-B" eyebrow="RELATED REFERENCE" title="Associated cartridges"/>
            {firearm.cartridges.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {firearm.cartridges.map(cartridge=>(
                  <div key={cartridge.id} className="hud-panel p-5">
                    <p className="hud-label">CARTRIDGE RECORD</p>
                    <h3 className="mt-3 text-lg font-extrabold">{cartridge.name}</h3>
                    {cartridge.designation ? <p className="mt-1 font-mono text-xs text-[var(--accent)]">{cartridge.designation}</p> : null}
                    {cartridge.historical_notes ? <p className="mt-3 text-sm leading-7 text-[#a8b7ab]">{cartridge.historical_notes}</p> : null}
                    {cartridge.sources?.map(source=><p key={source.id} className="mt-2 text-xs text-[var(--muted)]">{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[var(--accent)]">{source.title} ↗</a> : source.title}</p>)}
                  </div>
                ))}
              </div>
            ) : <div className="hud-empty text-sm">No associated cartridge record has been linked yet.</div>}
          </section>

          <section className="hud-section">
            <SectionHeading number="06-C" eyebrow="PEOPLE & ORGANIZATIONS" title="Designers and contributors"/>
            {firearm.designers.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {firearm.designers.map(designer=>(
                  <div key={designer.id} className="hud-panel p-5">
                    <p className="hud-label">DESIGNER RECORD</p>
                    <h3 className="mt-3 text-base font-extrabold">{designer.name}</h3>
                    {designer.birth_year || designer.death_year ? <p className="mt-2 font-mono text-xs text-[var(--accent)]">{designer.birth_year ?? "?"} — {designer.death_year ?? "?"}</p> : null}
                    {designer.biography ? <p className="mt-3 text-sm leading-7 text-[#a8b7ab]">{designer.biography}</p> : <p className="mt-3 text-xs text-[var(--muted)]">No biographical notes have been added.</p>}
                  </div>
                ))}
              </div>
            ) : <div className="hud-empty text-sm">Designer records have not been linked to this model yet.</div>}
          </section>

          <section id="timeline" className="hud-section">
            <SectionHeading number="07" eyebrow="CHRONOLOGICAL LOG" title="Historical timeline" count={`${firearm.historical_events.length} EVENTS`}/>
            {firearm.historical_events.length ? (
              <div className="hud-panel p-5 sm:p-7">
                <div className="space-y-0">
                  {firearm.historical_events.slice().sort((a,b)=>(a.year ?? 9999)-(b.year ?? 9999)).map((event,index)=>(
                    <div key={event.id} className="relative grid grid-cols-[70px_20px_1fr] gap-3 pb-7 last:pb-0">
                      <span className="pt-1 text-right font-mono text-xs font-bold text-[var(--accent)]">{event.year ?? "—"}</span>
                      <span className="relative flex justify-center"><span className="mt-1.5 h-2.5 w-2.5 border border-[var(--accent)] bg-[#111b13] shadow-[0_0_12px_rgba(184,243,107,.3)]"/>{index !== firearm.historical_events.length-1 ? <span className="absolute top-5 h-full w-px bg-[var(--line)]"/> : null}</span>
                      <div>
                        <h3 className="text-sm font-bold">{event.title}</h3>
                        {event.description ? <p className="mt-2 text-sm leading-7 text-[#a8b7ab]">{event.description}</p> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : <div className="hud-empty text-sm">No dated events have been added to the historical log yet.</div>}
          </section>

          <section id="references" className="hud-section">
            <SectionHeading number="08" eyebrow="EVIDENCE & SOURCES" title="Research log" count={`${firearm.assertions.length} CLAIMS`}/>
            <p className="mb-5 max-w-3xl text-sm leading-7 text-[#a8b7ab]">Statements and technical facts are linked to their recorded sources. Verification labels describe the editorial review state, not a gameplay score.</p>
            {firearm.assertions.length ? (
              <div className="space-y-3">
                {firearm.assertions.map((assertion,index)=>(
                  <div key={assertion.id} className="hud-panel p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="hud-number">EVIDENCE / {String(index+1).padStart(2,"0")}</span>
                      <span className={`hud-chip ${assertion.verification_status==="verified"?"hud-chip--accent":assertion.verification_status==="disputed"?"hud-chip--orange":""}`}>{assertion.verification_status} · {assertion.confidence}</span>
                    </div>
                    <p className="mt-4 text-sm leading-7 text-[var(--foreground)]">{assertion.claim_text}</p>
                    <p className="mt-3 text-xs text-[var(--muted)]">{assertion.source.title}{assertion.source.publisher ? ` · ${assertion.source.publisher}` : ""}{assertion.source.published_year ? ` · ${assertion.source.published_year}` : ""}{assertion.page_reference ? ` · p. ${assertion.page_reference}` : ""}</p>
                    <SourceLink title="OPEN SOURCE FILE" url={assertion.source.url}/>
                  </div>
                ))}
              </div>
            ) : <div className="hud-empty text-sm">No claim-level evidence is currently attached to this entry.</div>}
          </section>
        </article>

        <aside className="h-fit space-y-4 lg:sticky lg:top-28">
          <div className="hud-panel p-5">
            <p className="hud-label flex items-center gap-2"><Database size={14} className="text-[var(--accent)]"/> DOSSIER STATUS</p>
            <h2 className="mt-3 text-xl font-black uppercase tracking-tight">Record overview</h2>
            <p className="mt-2 font-mono text-xs text-[var(--accent)]">{recordCode} // PUBLIC ARCHIVE</p>
            <div className="mt-5 space-y-4 border-t border-[var(--line)] pt-4">
              {facts.map(fact=><div key={fact.label}><p className="hud-label">{fact.label}</p><p className="mt-1 text-sm font-semibold">{fact.value}</p></div>)}
              {firearm.operating_mechanism ? <div><p className="hud-label">Mechanism</p><p className="mt-1 text-sm font-semibold">{firearm.operating_mechanism}</p></div> : null}
              {firearm.action_type ? <div><p className="hud-label">Action</p><p className="mt-1 text-sm font-semibold">{firearm.action_type}</p></div> : null}
            </div>
          </div>

          <div className="hud-panel p-5">
            <p className="hud-label">DATABASE CONTENT</p>
            <h2 className="mt-3 text-lg font-black uppercase">Archive metrics</h2>
            <div className="mt-5 space-y-4">
              {[
                ["TECHNICAL POINTS",technicalItems.length],
                ["DIMENSIONS",dimensions.length],
                ["DESIGN NOTES",technicalFeatures.length],
                ["VARIANTS",firearm.variants.length],
                ["TIMELINE EVENTS",firearm.historical_events.length],
                ["EVIDENCE CLAIMS",firearm.assertions.length],
                ["IMAGES",firearm.media_assets.length],
              ].map(([label,value])=>(
                <div key={String(label)} className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3 last:border-0 last:pb-0">
                  <span className="text-[.6rem] font-extrabold tracking-wider text-[var(--muted)]">{label}</span>
                  <span className="font-mono text-xl font-black text-[var(--accent)]">{String(value).padStart(2,"0")}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[var(--line)] bg-[#0a110c] p-5">
            <p className="hud-label">ARCHIVE PRINCIPLE</p>
            <p className="mt-3 text-sm leading-7 text-[#a8b7ab]">Research first. Every figure belongs to its own model, and undocumented values stay undocumented.</p>
            <div className="mt-4 hud-rule"/>
            <p className="mt-3 text-[.58rem] font-bold uppercase tracking-[.17em] text-[var(--accent)]">NO UNSOURCED STATS</p>
          </div>
        </aside>
      </div>

      <section id="photographs" className="relative z-10 border-t border-[var(--line)] bg-[#080e0b]">
        <div className="mx-auto max-w-[1600px] px-5 py-10 lg:px-10 lg:py-14">
          <SectionHeading number="09" eyebrow="VISUAL REFERENCE FILES" title="Image archive" count={`${firearm.media_assets.length} IMAGES`}/>
          <p className="mb-7 max-w-3xl text-sm leading-7 text-[#a8b7ab]">Historical and community photographs with creator credits and reuse terms. Generation labels appear only where the original source identifies them.</p>
          {firearm.media_assets.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {firearm.media_assets.map((media,index)=>(
                <figure key={media.id} className="hud-panel p-3">
                  <div className="hud-image-frame flex aspect-[4/3] items-center justify-center p-2">
                    <img src={media.asset_url} alt={media.alt_text || media.title} loading="lazy" decoding="async" className="h-full w-full object-contain"/>
                    <span className="absolute bottom-2 left-3 font-mono text-[.53rem] tracking-widest text-[var(--accent)]">IMG / {String(index+1).padStart(2,"0")}</span>
                  </div>
                  <figcaption className="p-2 pt-4">
                    <p className="text-sm font-bold">{media.title}</p>
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{media.attribution || `CREDIT: ${media.creator || media.rights_holder || "NOT RECORDED"}`}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                      <span className="text-[.55rem] font-bold uppercase tracking-wider text-[#a9b9ad]">{media.license_name || "LICENSE NOT RECORDED"}</span>
                      {media.source_url ? <a href={media.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[.6rem] font-bold text-[var(--accent)] hover:text-white">SOURCE <ArrowUpRight size={11}/></a> : null}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="hud-empty text-sm">No approved photographs have been attached to this entry yet.</div>
          )}
        </div>
      </section>

      <footer className="relative z-10 hud-footer">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-5 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <Link href="/" className="font-black tracking-[.2em] text-[var(--foreground)]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <span>Independent firearm history & research database.</span>
          <Link href="/firearms" className="inline-flex items-center gap-2 font-bold tracking-wider text-[var(--accent)] hover:text-white"><FileText size={13}/> BACK TO DATABASE</Link>
        </div>
      </footer>
    </main>
  );
}
