import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRightLeft, ArrowUpRight, FileText, Crosshair, Activity, Cog, Gauge, AlertTriangle } from "lucide-react";
import { HudPanel } from "@/components/ui/hud-panel";
import { MediaInspector } from "@/components/firearms/media-inspector";
import { notFound } from "next/navigation";
import { getFirearm } from "@/lib/api/firearms";

type PageParams = { params: Promise<{ slug: string }> };
type DataRecord = Record<string, unknown>;
type TechnicalItem = DataRecord & { label?: string; value?: string | number; unit?: string; group?: string; note?: string; source_title?: string; source_url?: string };
type FeatureItem = DataRecord & { title?: string; description?: string; source_title?: string; source_url?: string };
type DimensionItem = DataRecord & { reference?: string; label?: string; value?: string | number; unit?: string; imperial_value?: string | number; imperial_unit?: string; source_title?: string; source_url?: string };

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

function extractGeneration(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = value.match(/\b(?:gen(?:eration)?)[\s._-]*(\d+)\b/i);
  return match ? Number(match[1]) : null;
}

function collectGenerations(values: unknown[]): number[] {
  return [...new Set(values.map(extractGeneration).filter((value): value is number => value !== null))];
}

function SourceLink({ title, url }: { title?: unknown; url?: unknown }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  return <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] transition hover:text-white">{displayValue(title) || "Source"} <ArrowUpRight size={12}/></a>;
}

function SectionHeading({ number, eyebrow, title, note }: { number: string; eyebrow: string; title: string; note?: string }) {
  return (
    <div className="mb-8 grid gap-4 sm:grid-cols-[88px_1fr] sm:items-start sm:gap-6">
      <span className="font-mono text-xs tracking-widest text-[var(--accent-2)]">{number}</span>
      <div>
        <p className="text-[.65rem] font-semibold uppercase tracking-[.2em] text-[var(--muted)]">{eyebrow}</p>
        <h2 className="editorial-serif mt-2 text-3xl leading-tight tracking-[-.035em] sm:text-4xl">{title}</h2>
        {note ? <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">{note}</p> : null}
      </div>
    </div>
  );
}

function HistoryChapter({ number, title, content }: { number: string; title: string; content?: string | null }) {
  if (!content) return null;
  return (
    <article className="grid gap-3 border-t border-[var(--line)] py-7 sm:grid-cols-[72px_220px_1fr] sm:gap-6">
      <span className="font-mono text-xs text-[var(--accent-2)]">{number}</span>
      <h3 className="editorial-serif text-xl leading-snug">{title}</h3>
      <p className="whitespace-pre-line text-sm leading-8 text-[var(--muted)]">{content}</p>
    </article>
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
  // Related-model references (for example, a TOZ-34 predecessor image on
  // a TOZ-57 dossier) belong in the archive gallery, never the primary hero.
  const heroMedia =
    firearm.media_assets.find(
      (media) => !media.title.toLowerCase().startsWith("related model reference:"),
    ) ?? null;
  const archiveMedia = firearm.media_assets.filter((media) => media.id !== heroMedia?.id);

  const technicalGroups = new Map<string, TechnicalItem[]>();
  for (const item of technicalItems) {
    const group = displayValue(item.group) || "Specifications";
    const groupItems = technicalGroups.get(group) ?? [];
    groupItems.push(item);
    technicalGroups.set(group, groupItems);
  }

  // A dossier must not combine imagery and measurements explicitly tagged
  // to different generations. If the source metadata exposes a conflict,
  // withhold the affected measurements until the archive record is corrected.
  const heroGenerations = collectGenerations([firearm.name, firearm.summary, heroMedia?.title, heroMedia?.alt_text]);
  const specificationGenerations = collectGenerations(
    technicalItems.flatMap((item) => [item.label, item.value, item.unit, item.note, item.source_title]),
  );
  const dimensionGenerations = collectGenerations(
    dimensions.flatMap((item) => [item.reference, item.label, item.value, item.unit, item.source_title]),
  );
  const featureGenerations = collectGenerations(
    technicalFeatures.flatMap((item) => [item.title, item.description, item.source_title]),
  );
  const dossierGenerations = [...new Set([
    ...heroGenerations,
    ...specificationGenerations,
    ...dimensionGenerations,
    ...featureGenerations,
  ])];
  const generationConflict = dossierGenerations.length > 1;

  const hasHistory = Boolean(firearm.historical_background || firearm.development_history || firearm.service_history || firearm.production_history);
  const identityFacts = [
    { label: "Manufacturer", value: firearm.manufacturer?.name },
    { label: "Country", value: firearm.country?.name },
    { label: "Introduced", value: firearm.introduction_year },
    { label: "Operating system", value: firearm.operating_mechanism },
    { label: "Action", value: firearm.action_type },
  ].filter((fact) => fact.value !== undefined && fact.value !== null && String(fact.value).trim() !== "");

  const navigation = [
    { id: "overview", label: "Overview", visible: Boolean(firearm.technical_overview) },
    { id: "history", label: "History", visible: hasHistory },
    { id: "features", label: "Design", visible: technicalFeatures.length > 0 },
    { id: "technical-data", label: "Specifications", visible: technicalGroups.size > 0 && !generationConflict },
    { id: "dimensions", label: "Dimensions", visible: (dimensions.length > 0 || Boolean(dimensionDiagramUrl)) && !generationConflict },
    { id: "variants", label: "Variants", visible: firearm.variants.length > 0 },
    { id: "people", label: "Designers", visible: firearm.designers.length > 0 },
    { id: "timeline", label: "Timeline", visible: firearm.historical_events.length > 0 },
    { id: "cartridges", label: "Cartridges", visible: firearm.cartridges.length > 0 },
    { id: "references", label: "Sources", visible: firearm.assertions.length > 0 },
    { id: "photographs", label: "Photographs", visible: archiveMedia.length > 0 },
  ].filter((item) => item.visible);

  return (
    <main className="game-shell min-h-screen">
      <div className="profile-breadcrumb"><Link href="/firearms"><ArrowLeft size={13}/> ARCHIVE</Link><span>/</span><span>{firearm.category?.name ?? "FIREARM"}</span><span>/</span><span>RECORD RL-{String(firearm.id).padStart(4,"0")}</span></div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <section className="profile-hero">
          <div className="profile-hero__copy">
            <p className="hud-label">MODEL DOSSIER / {String(firearm.id).padStart(4,"0")} </p>
            <h1>{firearm.name}</h1>
            {firearm.summary ? <p className="profile-hero__summary">{firearm.summary}</p> : null}
            <div className="profile-hero__tags"><span className="hud-chip hud-chip--amber">{firearm.category?.name ?? "ARCHIVE RECORD"}</span><span className="hud-chip hud-chip--cyan">{firearm.country?.name ?? "COUNTRY UNRECORDED"}</span><span className="hud-chip">{firearm.introduction_year ?? "DATE UNRECORDED"}</span></div>
            <Link href={"/compare?left=" + encodeURIComponent(firearm.slug)} className="profile-compare-link">ADD TO COMPARISON <ArrowRightLeft size={14}/></Link>
            <p className="profile-hero__note">EDUCATIONAL REFERENCE · SOURCE-LED RECORD · NOT AN OPERATING GUIDE</p>
            {generationConflict ? (
              <div role="alert" className="generation-integrity-warning">
                <AlertTriangle size={16} />
                <div>
                  <strong>GENERATION DATA CONFLICT</strong>
                  <p>This record contains source metadata for more than one generation. Specifications and dimensions are temporarily withheld so mismatched measurements are not presented as one model configuration.</p>
                  <span>DETECTED REFERENCES: {dossierGenerations.map((generation) => `GEN ${generation}`).join(" / ")}</span>
                </div>
              </div>
            ) : null}
          </div>
          <HudPanel className="inspection-panel" eyebrow="VISUAL REFERENCE" title="Archive imagery" code="IMG / 01">
            <div className="inspection-image">
              {heroMedia ? <Image src={heroMedia.asset_url} alt={heroMedia.alt_text || heroMedia.title} width={1200} height={800} unoptimized /> : <div className="inspection-empty"><Crosshair size={54}/><span>NO APPROVED IMAGE</span></div>}
              <span className="inspection-image__cross">X: 000 / Y: 000</span>
              <span className="inspection-image__caption">{heroMedia?.title ?? "SCHEMATIC / IMAGE NOT AVAILABLE"}</span>
            </div>
          </HudPanel>
        </section>

        <section className="inspection-tabs-section">
          <div className="inspection-tabs-heading"><div><p className="hud-label">INSPECTION / TELEMETRY</p><h2>Technical dossier</h2></div><span className="telemetry">DATA SOURCE / PUBLISHED RECORDS</span></div>
          <div className="inspection-tabs">
            <a href="#overview" className="inspection-tab"><Crosshair size={15}/><span>OVERVIEW</span></a>
            <a href="#technical-data" className="inspection-tab"><Activity size={15}/><span>BALLISTICS & SPECS</span></a>
            <a href="#features" className="inspection-tab"><Cog size={15}/><span>ACTION / DESIGN</span></a>
            <a href="#history" className="inspection-tab"><Gauge size={15}/><span>HISTORICAL CONTEXT</span></a>
          </div>
          <p className="inspection-tabs-note">Tabs navigate to source-backed sections below. Any unrecorded measurement is intentionally left unavailable.</p>
        </section>
        {identityFacts.length ? (
          <section aria-label="Key facts" className="profile-facts grid border-y border-[var(--line)] sm:grid-cols-2 lg:grid-cols-5">
            {identityFacts.map((fact)=>(
              <div key={fact.label} className="border-b border-[var(--line)] py-5 sm:px-5 lg:border-b-0 lg:border-r lg:first:pl-0 lg:last:border-r-0">
                <p className="text-[.62rem] font-semibold uppercase tracking-[.16em] text-[var(--muted)]">{fact.label}</p>
                <p className="mt-2 text-sm font-medium leading-6 text-[var(--foreground)]">{fact.value}</p>
              </div>
            ))}
          </section>
        ) : null}

        {navigation.length ? (
          <nav aria-label="On this page" className="profile-tabs sticky top-0 z-30 -mx-5 mt-2 border-b border-[var(--line)] bg-[var(--background)]/95 px-5 backdrop-blur sm:-mx-8 sm:px-8">
            <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto">
              {navigation.map((item)=><a key={item.id} href={"#" + item.id} className="whitespace-nowrap border-b border-transparent py-4 text-xs text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--foreground)]">{item.label}</a>)}
            </div>
          </nav>
        ) : null}

        <div className="mx-auto max-w-6xl profile-content">
          {firearm.technical_overview ? (
            <section id="overview" className="scroll-mt-24 grid gap-6 border-b border-[var(--line)] py-14 sm:grid-cols-[.7fr_1.3fr] sm:gap-12 sm:py-20">
              <div><p className="text-[.65rem] font-semibold uppercase tracking-[.2em] text-[var(--accent-2)]">01 / The subject</p><h2 className="editorial-serif mt-3 text-3xl sm:text-4xl">At a glance</h2></div>
              <p className="whitespace-pre-line text-base leading-8 text-[var(--muted)]">{firearm.technical_overview}</p>
            </section>
          ) : null}

          {hasHistory ? (
            <section id="history" className="scroll-mt-24 py-14 sm:py-20">
              <SectionHeading number="02" eyebrow="Origins & development" title="The story behind the design" note="A historical record, told through the documented stages of this model's development and use."/>
              <div className="sm:ml-[112px]">
                <HistoryChapter number="A" title="Historical background" content={firearm.historical_background}/>
                <HistoryChapter number="B" title="Development" content={firearm.development_history}/>
                <HistoryChapter number="C" title="Service history" content={firearm.service_history}/>
                <HistoryChapter number="D" title="Production history" content={firearm.production_history}/>
              </div>
            </section>
          ) : null}

          {technicalFeatures.length ? (
            <section id="features" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="03" eyebrow="Construction & engineering" title="Action mechanism & design" note="Historical and descriptive documentation only. This section does not provide assembly, modification or operating instructions."/>
              <div className="sm:ml-[112px]">
                {technicalFeatures.map((feature,index)=>(
                  <article key={displayValue(feature.title) + "-" + index} className="grid gap-4 border-t border-[var(--line)] py-7 sm:grid-cols-[64px_240px_1fr] sm:gap-6">
                    <span className="font-mono text-xs text-[var(--accent-2)]">{String(index+1).padStart(2,"0")}</span>
                    <h3 className="editorial-serif text-xl leading-snug">{displayValue(feature.title) || "Design feature"}</h3>
                    <div><p className="text-sm leading-8 text-[var(--muted)]">{displayValue(feature.description)}</p><div className="mt-3"><SourceLink title={feature.source_title} url={feature.source_url}/></div></div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {technicalGroups.size && !generationConflict ? (
            <section id="technical-data" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="04" eyebrow="Measured record" title="Technical specifications" note="Values are presented as recorded for this model. Source notes remain attached to individual entries."/>
              <div className="sm:ml-[112px]">
                {[...technicalGroups.entries()].map(([group,items])=>(
                  <div key={group} className="mb-10 last:mb-0">
                    <div className="mb-3 flex items-center gap-3"><span className="h-px w-5 bg-[var(--accent)]"/><h3 className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--muted)]">{group}</h3></div>
                    <dl className="border-t border-[var(--line)]">
                      {items.map((item,index)=>(
                        <div key={displayValue(item.label) + "-" + index} className="grid gap-2 border-b border-[var(--line)] py-4 sm:grid-cols-[1fr_1.1fr] sm:items-start">
                          <dt className="text-sm text-[var(--muted)]">{displayValue(item.label) || "Specification"}</dt>
                          <dd className="sm:text-right">
                            <span className="text-base font-medium tracking-tight">{[displayValue(item.value),displayValue(item.unit)].filter(Boolean).join(" ")}</span>
                            {item.note ? <p className="mt-1 text-xs leading-6 text-[var(--muted)]">{displayValue(item.note)}</p> : null}
                            {item.source_url ? <div className="mt-2 sm:flex sm:justify-end"><SourceLink title={item.source_title} url={item.source_url}/></div> : null}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {(dimensions.length || dimensionDiagramUrl) && !generationConflict ? (
            <section id="dimensions" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="05" eyebrow="Physical reference" title="Dimensions & proportions"/>
              <div className="grid gap-8 sm:ml-[112px] lg:grid-cols-[.85fr_1.15fr] lg:gap-12">
                {dimensions.length ? (
                  <dl className="border-t border-[var(--line)]">
                    {dimensions.map((dimension,index)=>(
                      <div key={displayValue(dimension.reference) + "-" + displayValue(dimension.label) + "-" + index} className="grid grid-cols-[1fr_auto] gap-3 border-b border-[var(--line)] py-4">
                        <dt className="text-sm text-[var(--muted)]">{displayValue(dimension.label) || "Measurement"}</dt>
                        <dd className="text-right text-sm font-medium">
                          {displayValue(dimension.value)}{dimension.unit ? " " + displayValue(dimension.unit) : ""}
                          {dimension.imperial_value !== undefined && dimension.imperial_value !== null ? <span className="ml-2 text-xs text-[var(--muted)]">{displayValue(dimension.imperial_value)}{dimension.imperial_unit ? " " + displayValue(dimension.imperial_unit) : ""}</span> : null}
                          {dimension.source_url ? <div className="mt-1"><SourceLink title={dimension.source_title} url={dimension.source_url}/></div> : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {dimensionDiagramUrl ? <figure className="self-start"><div className="flex min-h-[220px] items-center justify-center border border-[var(--line)] bg-[var(--surface)] p-5 sm:min-h-[320px]"><Image src={dimensionDiagramUrl} alt={firearm.dimension_diagram_alt || firearm.name + " dimension drawing"} width={1200} height={800} unoptimized className="max-h-[440px] w-full object-contain"/></div><figcaption className="mt-3 text-xs text-[var(--muted)]">Dimension reference drawing</figcaption></figure> : null}
              </div>
            </section>
          ) : null}

          {firearm.variants.length ? (
            <section id="variants" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="06" eyebrow="Model family" title="Variants & related models" note="Documented variants are listed separately; dates are shown only where recorded."/>
              <div className="sm:ml-[112px]">
                {firearm.variants.map((variant)=>(
                  <article key={variant.id} className="grid gap-3 border-t border-[var(--line)] py-6 sm:grid-cols-[88px_1fr] sm:gap-6">
                    <span className="font-mono text-xs text-[var(--accent-2)]">{variant.introduction_year ?? variant.production_start_year ?? "—"}</span>
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="editorial-serif text-xl">{variant.name}</h3>{variant.production_start_year || variant.production_end_year ? <span className="text-xs text-[var(--muted)]">Production: {variant.production_start_year ?? "Unknown"}–{variant.production_end_year ?? "Unknown"}</span> : null}</div>
                      {variant.description ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">{variant.description}</p> : null}
                      {variant.sources?.length ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{variant.sources.map(source=><SourceLink key={source.id} title={source.title} url={source.url}/>)}</div> : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {firearm.designers.length ? (
            <section id="people" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="07" eyebrow="People behind the work" title="Designers & contributors"/>
              <div className="grid gap-x-12 sm:ml-[112px] sm:grid-cols-2">
                {firearm.designers.map(designer=>(
                  <article key={designer.id} className="border-t border-[var(--line)] py-6">
                    <h3 className="editorial-serif text-xl">{designer.name}</h3>
                    {designer.birth_year || designer.death_year ? <p className="mt-2 font-mono text-xs text-[var(--accent-2)]">{designer.birth_year ?? "?"}–{designer.death_year ?? "?"}</p> : null}
                    {designer.biography ? <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{designer.biography}</p> : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {firearm.historical_events.length ? (
            <section id="timeline" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="08" eyebrow="Chronology" title="A life in dates" note="A chronological view of the recorded milestones for this model."/>
              <div className="relative sm:ml-[112px]">
                <div className="absolute bottom-4 left-[5px] top-4 w-px bg-[var(--line)]"/>
                {firearm.historical_events.slice().sort((a,b)=>(a.year ?? 9999)-(b.year ?? 9999)).map(event=>(
                  <article key={event.id} className="relative grid gap-2 pb-8 pl-8 last:pb-0 sm:grid-cols-[108px_1fr] sm:gap-6">
                    <span className="absolute left-0 top-1.5 h-3 w-3 rounded-full border border-[var(--accent)] bg-[var(--background)]"/>
                    <span className="font-mono text-xs text-[var(--accent-2)]">{event.year ?? "Date unknown"}</span>
                    <div><h3 className="text-sm font-medium">{event.title}</h3>{event.description ? <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--muted)]">{event.description}</p> : null}</div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {firearm.cartridges.length ? (
            <section id="cartridges" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="09" eyebrow="Related reference" title="Associated cartridges"/>
              <div className="sm:ml-[112px]">
                {firearm.cartridges.map(cartridge=>(
                  <article key={cartridge.id} className="grid gap-3 border-t border-[var(--line)] py-6 sm:grid-cols-[1fr_1fr] sm:gap-8">
                    <div><h3 className="editorial-serif text-xl">{cartridge.name}</h3>{cartridge.designation ? <p className="mt-2 font-mono text-xs text-[var(--accent-2)]">{cartridge.designation}</p> : null}</div>
                    <div>{cartridge.historical_notes ? <p className="text-sm leading-7 text-[var(--muted)]">{cartridge.historical_notes}</p> : null}{cartridge.sources?.length ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{cartridge.sources.map(source=><SourceLink key={source.id} title={source.title} url={source.url}/>)}</div> : null}</div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {firearm.assertions.length ? (
            <section id="references" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
              <SectionHeading number="10" eyebrow="Research trail" title="Sources & evidence" note="Reference claims remain connected to their recorded publications and page details."/>
              <div className="sm:ml-[112px]">
                {firearm.assertions.map((assertion,index)=>(
                  <article key={assertion.id} className="grid gap-3 border-t border-[var(--line)] py-6 sm:grid-cols-[44px_1fr] sm:gap-5">
                    <span className="font-mono text-xs text-[var(--accent-2)]">{String(index+1).padStart(2,"0")}</span>
                    <div>
                      <p className="text-sm leading-7">{assertion.claim_text}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                        <span>{assertion.source.title}</span>
                        {assertion.source.publisher ? <span>{assertion.source.publisher}</span> : null}
                        {assertion.source.published_year ? <span>{assertion.source.published_year}</span> : null}
                        {assertion.page_reference ? <span>Page {assertion.page_reference}</span> : null}
                        <span className="border-l border-[var(--line)] pl-3">{assertion.verification_status}</span>
                      </div>
                      {assertion.source.url ? <div className="mt-2"><SourceLink title="Open reference" url={assertion.source.url}/></div> : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        {heroMedia || archiveMedia.length ? <MediaInspector media={[...(heroMedia ? [heroMedia] : []), ...archiveMedia]} /> : null}\n\n        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] py-7 text-xs text-[var(--muted)]">
          <Link href="/" className="font-semibold tracking-[.16em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/firearms" className="inline-flex items-center gap-2 transition hover:text-[var(--foreground)]"><FileText size={13}/> Browse archive</Link>
        </footer>
      </div>
    </main>
  );
}
