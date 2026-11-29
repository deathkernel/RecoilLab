import Link from "next/link";
import { ArrowLeft, ArrowUpRight, FileText } from "lucide-react";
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

function SourceLink({ title, url }: { title?: unknown; url?: unknown }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-[var(--accent)] hover:text-white">
      {displayValue(title) || "Source"} <ArrowUpRight size={13}/>
    </a>
  );
}

function ContentSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-[var(--line)] py-12 sm:py-16">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-7">{children}</div>
    </section>
  );
}

function HistoryEntry({ title, content }: { title: string; content?: string | null }) {
  if (!content) return null;
  return (
    <div className="max-w-4xl">
      <h3 className="text-base font-medium">{title}</h3>
      <p className="mt-3 whitespace-pre-line text-sm leading-8 text-[var(--muted)]">{content}</p>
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

  const technicalGroups = new Map<string, TechnicalItem[]>();
  for (const item of technicalItems) {
    const group = displayValue(item.group) || "Specifications";
    const groupItems = technicalGroups.get(group) ?? [];
    groupItems.push(item);
    technicalGroups.set(group, groupItems);
  }

  const hasHistory = Boolean(
    firearm.historical_background ||
    firearm.development_history ||
    firearm.service_history ||
    firearm.production_history
  );

  const navigation = [
    { id: "overview", label: "Overview", visible: true },
    { id: "history", label: "History", visible: hasHistory },
    { id: "features", label: "Design", visible: technicalFeatures.length > 0 },
    { id: "technical-data", label: "Specifications", visible: technicalGroups.size > 0 },
    { id: "dimensions", label: "Dimensions", visible: dimensions.length > 0 || Boolean(dimensionDiagramUrl) },
    { id: "variants", label: "Variants", visible: firearm.variants.length > 0 },
    { id: "timeline", label: "Timeline", visible: firearm.historical_events.length > 0 },
    { id: "references", label: "Sources", visible: firearm.assertions.length > 0 },
    { id: "photographs", label: "Images", visible: firearm.media_assets.length > 0 },
  ].filter((item) => item.visible);

  return (
    <main className="game-shell min-h-screen">
      <header className="hud-topbar">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-sm font-semibold tracking-[.16em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/firearms" className="inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-[var(--foreground)]"><ArrowLeft size={14}/> Archive</Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-14 lg:py-20">
          <div>
            <p className="text-sm text-[var(--muted)]">{firearm.category?.name ?? "Firearm"}{firearm.introduction_year ? ` · ${firearm.introduction_year}` : ""}</p>
            <h1 className="mt-5 text-5xl font-semibold leading-[1.02] tracking-[-.055em] sm:text-6xl lg:text-7xl">{firearm.name}</h1>
            {firearm.summary ? <p className="mt-6 max-w-xl text-base leading-8 text-[var(--muted)]">{firearm.summary}</p> : null}
            <div className="mt-8 space-y-2 text-sm text-[var(--muted)]">
              {firearm.manufacturer ? <p>{firearm.manufacturer.name}</p> : null}
              {firearm.country ? <p>{firearm.country.name}</p> : null}
              {firearm.operating_mechanism ? <p>{firearm.operating_mechanism}</p> : null}
              {firearm.action_type ? <p>{firearm.action_type}</p> : null}
            </div>
          </div>

          <div className="flex min-h-[230px] items-center justify-center bg-[var(--surface)] p-5 sm:min-h-[340px]">
            {heroMedia ? (
              <img
                src={heroMedia.asset_url}
                alt={heroMedia.alt_text || heroMedia.title}
                className="max-h-[420px] w-full object-contain"
              />
            ) : (
              <p className="text-sm text-[var(--muted)]">No approved photograph available.</p>
            )}
          </div>
        </section>

        {heroMedia ? (
          <p className="mb-8 text-xs text-[var(--muted)]">
            {heroMedia.title}
            {heroMedia.creator ? ` · ${heroMedia.creator}` : ""}
            {heroMedia.license_name ? ` · ${heroMedia.license_name}` : ""}
          </p>
        ) : null}

        <nav aria-label="On this page" className="sticky top-0 z-30 -mx-5 border-y border-[var(--line)] bg-[var(--background)]/95 px-5 backdrop-blur sm:-mx-8 sm:px-8">
          <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto">
            {navigation.map((item) => (
              <a key={item.id} href={`#${item.id}`} className="whitespace-nowrap py-4 text-sm text-[var(--muted)] transition hover:text-[var(--accent)]">{item.label}</a>
            ))}
          </div>
        </nav>

        <div className="max-w-4xl">
          <ContentSection id="overview" title="Overview">
            {firearm.technical_overview ? (
              <p className="whitespace-pre-line text-sm leading-8 text-[var(--muted)]">{firearm.technical_overview}</p>
            ) : (
              <p className="text-sm leading-8 text-[var(--muted)]">{firearm.summary || "No overview has been added to this record."}</p>
            )}
          </ContentSection>

          {hasHistory ? (
            <ContentSection id="history" title="History">
              <div className="space-y-10">
                <HistoryEntry title="Historical background" content={firearm.historical_background}/>
                <HistoryEntry title="Development" content={firearm.development_history}/>
                <HistoryEntry title="Service history" content={firearm.service_history}/>
                <HistoryEntry title="Production history" content={firearm.production_history}/>
              </div>
            </ContentSection>
          ) : null}

          {technicalFeatures.length ? (
            <ContentSection id="features" title="Design features">
              <div className="divide-y divide-[var(--line)]">
                {technicalFeatures.map((feature,index)=>(
                  <div key={`${displayValue(feature.title)}-${index}`} className="grid gap-3 py-6 sm:grid-cols-[220px_1fr]">
                    <h3 className="text-sm font-medium">{displayValue(feature.title) || "Design feature"}</h3>
                    <div>
                      <p className="text-sm leading-7 text-[var(--muted)]">{displayValue(feature.description)}</p>
                      <div className="mt-3"><SourceLink title={feature.source_title} url={feature.source_url}/></div>
                    </div>
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

          {technicalGroups.size ? (
            <ContentSection id="technical-data" title="Technical specifications">
              <div className="space-y-10">
                {[...technicalGroups.entries()].map(([group,items])=>(
                  <div key={group}>
                    {technicalGroups.size > 1 ? <h3 className="mb-4 text-sm font-medium text-[var(--muted)]">{group}</h3> : null}
                    <dl className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                      {items.map((item,index)=>(
                        <div key={`${displayValue(item.label)}-${index}`} className="grid gap-2 py-4 sm:grid-cols-[1fr_1fr]">
                          <dt className="text-sm text-[var(--muted)]">{displayValue(item.label) || "Specification"}</dt>
                          <dd className="text-sm sm:text-right">
                            {[displayValue(item.value),displayValue(item.unit)].filter(Boolean).join(" ")}
                            {item.note ? <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{displayValue(item.note)}</p> : null}
                            {item.source_url ? <div className="mt-1 sm:flex sm:justify-end"><SourceLink title={item.source_title} url={item.source_url}/></div> : null}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

          {dimensions.length || dimensionDiagramUrl ? (
            <ContentSection id="dimensions" title="Dimensions">
              <div className="grid gap-8 lg:grid-cols-[1fr_.9fr]">
                {dimensions.length ? (
                  <dl className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                    {dimensions.map((dimension,index)=>(
                      <div key={`${displayValue(dimension.reference)}-${displayValue(dimension.label)}-${index}`} className="grid gap-2 py-4 sm:grid-cols-[1fr_1fr]">
                        <dt className="text-sm text-[var(--muted)]">{displayValue(dimension.label) || "Measurement"}</dt>
                        <dd className="text-sm sm:text-right">
                          {displayValue(dimension.value)}{dimension.unit ? ` ${displayValue(dimension.unit)}` : ""}
                          {dimension.imperial_value !== undefined && dimension.imperial_value !== null ? <span className="ml-2 text-[var(--muted)]">{displayValue(dimension.imperial_value)}{dimension.imperial_unit ? ` ${displayValue(dimension.imperial_unit)}` : ""}</span> : null}
                          {dimension.source_url ? <div className="mt-1 sm:flex sm:justify-end"><SourceLink title={dimension.source_title} url={dimension.source_url}/></div> : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {dimensionDiagramUrl ? (
                  <figure className="self-start bg-[var(--surface)] p-4">
                    <img src={dimensionDiagramUrl} alt={firearm.dimension_diagram_alt || `${firearm.name} dimension drawing`} className="max-h-[440px] w-full object-contain"/>
                    <figcaption className="mt-3 text-xs text-[var(--muted)]">Dimension reference drawing</figcaption>
                  </figure>
                ) : null}
              </div>
            </ContentSection>
          ) : null}

          {firearm.variants.length ? (
            <ContentSection id="variants" title="Variants">
              <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                {firearm.variants.map((variant)=>(
                  <div key={variant.id} className="py-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h3 className="text-base font-medium">{variant.name}</h3>
                      <span className="text-sm text-[var(--muted)]">{variant.introduction_year ?? "Date not recorded"}</span>
                    </div>
                    {variant.description ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">{variant.description}</p> : null}
                    {variant.production_start_year || variant.production_end_year ? <p className="mt-3 text-xs text-[var(--muted)]">Production: {variant.production_start_year ?? "Unknown"}–{variant.production_end_year ?? "Unknown"}</p> : null}
                    {variant.sources?.length ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{variant.sources.map(source=><SourceLink key={source.id} title={source.title} url={source.url}/>)}</div> : null}
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

          {firearm.designers.length ? (
            <ContentSection id="people" title="Designers">
              <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                {firearm.designers.map(designer=>(
                  <div key={designer.id} className="py-5 sm:grid sm:grid-cols-[220px_1fr]">
                    <div>
                      <h3 className="text-sm font-medium">{designer.name}</h3>
                      {designer.birth_year || designer.death_year ? <p className="mt-1 text-xs text-[var(--muted)]">{designer.birth_year ?? "?"}–{designer.death_year ?? "?"}</p> : null}
                    </div>
                    {designer.biography ? <p className="mt-3 text-sm leading-7 text-[var(--muted)] sm:mt-0">{designer.biography}</p> : null}
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

          {firearm.historical_events.length ? (
            <ContentSection id="timeline" title="Timeline">
              <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                {firearm.historical_events.slice().sort((a,b)=>(a.year ?? 9999)-(b.year ?? 9999)).map(event=>(
                  <div key={event.id} className="grid gap-2 py-5 sm:grid-cols-[100px_1fr]">
                    <span className="font-mono text-sm text-[var(--accent)]">{event.year ?? "—"}</span>
                    <div>
                      <h3 className="text-sm font-medium">{event.title}</h3>
                      {event.description ? <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{event.description}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

          {firearm.cartridges.length ? (
            <ContentSection id="cartridges" title="Associated cartridges">
              <div className="space-y-8">
                {firearm.cartridges.map(cartridge=>(
                  <div key={cartridge.id}>
                    <h3 className="text-base font-medium">{cartridge.name}</h3>
                    {cartridge.designation ? <p className="mt-1 text-xs text-[var(--muted)]">{cartridge.designation}</p> : null}
                    {cartridge.historical_notes ? <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{cartridge.historical_notes}</p> : null}
                    {cartridge.sources?.length ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{cartridge.sources.map(source=><SourceLink key={source.id} title={source.title} url={source.url}/>)}</div> : null}
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

          {firearm.assertions.length ? (
            <ContentSection id="references" title="Sources and references">
              <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                {firearm.assertions.map(assertion=>(
                  <div key={assertion.id} className="py-6">
                    <p className="max-w-3xl text-sm leading-7">{assertion.claim_text}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                      <span>{assertion.source.title}</span>
                      {assertion.source.publisher ? <span>{assertion.source.publisher}</span> : null}
                      {assertion.source.published_year ? <span>{assertion.source.published_year}</span> : null}
                      {assertion.page_reference ? <span>Page {assertion.page_reference}</span> : null}
                      <span>{assertion.verification_status}</span>
                    </div>
                    {assertion.source.url ? <div className="mt-2"><SourceLink title="Open reference" url={assertion.source.url}/></div> : null}
                  </div>
                ))}
              </div>
            </ContentSection>
          ) : null}

        {firearm.media_assets.length ? (
          <section id="photographs" className="border-t border-[var(--line)] py-12 sm:py-16">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Photographs</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">Archive images with creator credits and reuse terms.</p>
          {firearm.media_assets.length ? (
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {firearm.media_assets.map(media=>(
                <figure key={media.id}>
                  <div className="flex aspect-[4/3] items-center justify-center bg-[var(--surface)] p-4">
                    <img src={media.asset_url} alt={media.alt_text || media.title} loading="lazy" decoding="async" className="h-full w-full object-contain"/>
                  </div>
                  <figcaption className="mt-3">
                    <p className="text-sm">{media.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{media.attribution || media.creator || media.rights_holder || "Creator not recorded"}{media.license_name ? ` · ${media.license_name}` : ""}</p>
                    {media.source_url ? <div className="mt-2"><SourceLink title="Original source" url={media.source_url}/></div> : null}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-[var(--muted)]">No approved photographs are available.</p>
          )}
          </section>
        ) : null}

        {firearm.media_assets.length ? (
          <section id="photographs" className="border-t border-[var(--line)] py-12 sm:py-16">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Photographs</h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {firearm.media_assets.map(media=>(
                <figure key={media.id}>
                  <div className="flex aspect-[4/3] items-center justify-center bg-[var(--surface)] p-4">
                    <img src={media.asset_url} alt={media.alt_text || media.title} loading="lazy" decoding="async" className="h-full w-full object-contain"/>
                  </div>
                  <figcaption className="mt-3">
                    <p className="text-sm">{media.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{media.attribution || media.creator || media.rights_holder || "Creator not recorded"}{media.license_name ? ` · ${media.license_name}` : ""}</p>
                    {media.source_url ? <div className="mt-2"><SourceLink title="Original source" url={media.source_url}/></div> : null}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] py-7 text-xs text-[var(--muted)]">
          <Link href="/" className="font-semibold tracking-[.16em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/firearms" className="inline-flex items-center gap-2 hover:text-[var(--foreground)]"><FileText size={13}/> Browse archive</Link>
        </footer>
      </div>
    </main>
  );
}
