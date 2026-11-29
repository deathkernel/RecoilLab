import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";

import { getFirearm } from "@/lib/api/firearms";

type PageParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  return { title: firearm?.name ?? "Firearm profile" };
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
    <section id={id} className="scroll-mt-8 border-t border-[var(--line)] py-10">
      {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
      <h2 className="editorial-serif text-3xl sm:text-4xl">{title}</h2>
      <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-8 text-[var(--muted)]">{content}</p>
    </section>
  );
}

export default async function FirearmProfilePage({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  if (!firearm) notFound();

  const facts = [
    { label: "Introduction", value: firearm.introduction_year?.toString() },
    { label: "Manufacturer", value: firearm.manufacturer?.name },
    { label: "Country of origin", value: firearm.country?.name },
    { label: "Classification", value: firearm.category?.name },
    { label: "Operating mechanism", value: firearm.operating_mechanism },
    { label: "Action type", value: firearm.action_type },
  ].filter((fact) => fact.value);

  const index = [
    { id: "overview", label: "Overview" },
    { id: "history", label: "Historical background", visible: !!firearm.historical_background },
    { id: "development", label: "Development", visible: !!firearm.development_history },
    { id: "service", label: "Service history", visible: !!firearm.service_history },
    { id: "production", label: "Production history", visible: !!firearm.production_history },
    { id: "people", label: "People", visible: firearm.designers.length > 0 },
    { id: "variants", label: "Variants", visible: firearm.variants.length > 0 },
    { id: "timeline", label: "Timeline", visible: firearm.historical_events.length > 0 },
    { id: "references", label: "References" },
    { id: "photographs", label: "Photographic archive", visible: firearm.media_assets.length > 0 },
  ].filter((item) => item.visible !== false);

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
        <Link href="/firearms" className="inline-flex items-center gap-2 text-xs tracking-widest text-[var(--accent)] hover:text-white">
          <ArrowLeft size={15} /> THE ARCHIVE
        </Link>

        <header className="border-b border-[var(--line)] pb-10 pt-14 sm:pt-20">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">{firearm.category?.name ?? "Firearm record"}</p>
            <span className="h-px w-8 bg-[var(--accent)]/60" />
            <p className="text-[.65rem] uppercase tracking-[.18em] text-[var(--muted)]">Historical reference entry</p>
          </div>
          <h1 className="editorial-serif mt-6 max-w-5xl text-5xl leading-[1.02] tracking-tight sm:text-7xl lg:text-8xl">{firearm.name}</h1>
          {firearm.summary ? (
            <p className="mt-8 max-w-3xl text-base leading-8 text-[var(--muted)] sm:text-lg">{firearm.summary}</p>
          ) : null}
          <div className="mt-10 grid gap-x-8 gap-y-5 border-y border-[var(--line)] py-6 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.label}>
                <p className="text-[.62rem] font-semibold uppercase tracking-[.16em] text-[var(--muted)]">{fact.label}</p>
                <p className="mt-2 text-sm text-[var(--foreground)]">{fact.value}</p>
              </div>
            ))}
          </div>
        </header>

        <nav aria-label="On this page" className="border-b border-[var(--line)] py-5">
          <p className="eyebrow mb-3">On this page</p>
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {index.map((item) => (
              <a key={item.id} href={`#${item.id}`} className="text-xs text-[var(--muted)] transition hover:text-[var(--accent)]">{item.label}</a>
            ))}
          </div>
        </nav>

        <div className="grid gap-14 py-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-20">
          <article className="min-w-0">
            <section id="overview" className="scroll-mt-8 pb-10">
              <p className="eyebrow mb-3">01 / At a glance</p>
              <h2 className="editorial-serif text-3xl sm:text-4xl">Overview</h2>
              {firearm.technical_overview ? (
                <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-8 text-[var(--muted)]">{firearm.technical_overview}</p>
              ) : (
                <p className="mt-5 text-sm leading-7 text-[var(--muted)]">A technical overview has not yet been added to this record.</p>
              )}
            </section>

            <HistorySection id="history" eyebrow="02 / Context" title="Historical background" content={firearm.historical_background} />
            <HistorySection id="development" eyebrow="03 / Evolution" title="Development history" content={firearm.development_history} />
            <HistorySection id="service" eyebrow="04 / Historical use" title="Service history" content={firearm.service_history} />
            <HistorySection id="production" eyebrow="05 / Manufacture" title="Production history" content={firearm.production_history} />

            {firearm.designers.length > 0 ? (
              <section id="people" className="scroll-mt-8 border-t border-[var(--line)] py-10">
                <p className="eyebrow mb-3">People and organizations</p>
                <h2 className="editorial-serif text-3xl sm:text-4xl">People behind the design</h2>
                <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {firearm.designers.map((designer) => (
                    <div key={designer.id} className="grid gap-3 py-5 sm:grid-cols-[190px_1fr]">
                      <div>
                        <h3 className="text-sm font-medium">{designer.name}</h3>
                        {(designer.birth_year || designer.death_year) ? (
                          <p className="mt-2 text-xs text-[var(--muted)]">{designer.birth_year ?? "?"} – {designer.death_year ?? "?"}</p>
                        ) : null}
                      </div>
                      {designer.biography ? <p className="text-sm leading-7 text-[var(--muted)]">{designer.biography}</p> : <p className="text-sm text-[var(--muted)]">No biography has been added.</p>}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.variants.length > 0 ? (
              <section id="variants" className="scroll-mt-8 border-t border-[var(--line)] py-10">
                <p className="eyebrow mb-3">Model family</p>
                <h2 className="editorial-serif text-3xl sm:text-4xl">Documented variants</h2>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">Variants are listed as historical records. Dates and descriptions are shown only where the archive has supporting references.</p>
                <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {firearm.variants.map((variant) => (
                    <div key={variant.id} className="py-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h3 className="editorial-serif text-2xl">{variant.name}</h3>
                        <span className="text-xs text-[var(--accent)]">{variant.introduction_year ? `Introduced ${variant.introduction_year}` : "Date not recorded"}</span>
                      </div>
                      {variant.production_start_year || variant.production_end_year ? (
                        <p className="mt-2 text-xs text-[var(--muted)]">Recorded production period: {variant.production_start_year ?? "Unknown"}–{variant.production_end_year ?? "Unknown"}</p>
                      ) : null}
                      {variant.description ? <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--muted)]">{variant.description}</p> : null}
                      {variant.sources?.length ? (
                        <ul className="mt-4 space-y-2">
                          {variant.sources.map((source) => (
                            <li key={source.id} className="text-xs text-[var(--muted)]">
                              {source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--accent)]">{source.title}<ArrowUpRight size={12} /></a> : source.title}
                              {source.published_year ? ` · ${source.published_year}` : ""}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.cartridges.length > 0 ? (
              <section className="border-t border-[var(--line)] py-10">
                <p className="eyebrow mb-3">Related reference</p>
                <h2 className="editorial-serif text-3xl sm:text-4xl">Associated cartridge records</h2>
                <div className="mt-6 space-y-6">
                  {firearm.cartridges.map((cartridge) => (
                    <div key={cartridge.id} className="border-l border-[var(--accent)]/60 pl-5">
                      <h3 className="text-sm font-medium">{cartridge.name}</h3>
                      {cartridge.designation ? <p className="mt-2 text-xs text-[var(--muted)]">{cartridge.designation}</p> : null}
                      {cartridge.historical_notes ? <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">{cartridge.historical_notes}</p> : null}
                      {cartridge.sources?.length ? (
                        <ul className="mt-3 space-y-2">
                          {cartridge.sources.map((source) => (
                            <li key={source.id} className="text-xs text-[var(--muted)]">
                              {source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--accent)]">{source.title}<ArrowUpRight size={12} /></a> : source.title}
                              {source.published_year ? ` · ${source.published_year}` : ""}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.historical_events.length > 0 ? (
              <section id="timeline" className="scroll-mt-8 border-t border-[var(--line)] py-10">
                <p className="eyebrow mb-3">Chronology</p>
                <h2 className="editorial-serif text-3xl sm:text-4xl">Historical timeline</h2>
                <div className="mt-7">
                  {firearm.historical_events.slice().sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)).map((event, index) => (
                    <div key={event.id} className="grid grid-cols-[72px_1fr] gap-5 border-l border-[var(--line)] pb-7 pl-5 last:pb-0">
                      <span className="relative text-sm font-medium text-[var(--accent)] before:absolute before:-left-[1.62rem] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[var(--accent)]">{event.year ?? "—"}</span>
                      <div>
                        <h3 className="text-sm font-medium">{event.title}</h3>
                        {event.description ? <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{event.description}</p> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section id="references" className="scroll-mt-8 border-t border-[var(--line)] py-10">
              <p className="eyebrow mb-3">Research record</p>
              <h2 className="editorial-serif text-3xl sm:text-4xl">Sources and verified claims</h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">References are attached to individual statements so readers can distinguish documented claims from unverified or incomplete material.</p>
              {firearm.assertions.length === 0 ? (
                <p className="mt-6 border-y border-[var(--line)] py-5 text-sm text-[var(--muted)]">No claim-level references have been attached to this entry yet.</p>
              ) : (
                <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {firearm.assertions.map((assertion, index) => (
                    <div key={assertion.id} className="py-5">
                      <p className="text-[.62rem] uppercase tracking-[.15em] text-[var(--accent)]">Claim {String(index + 1).padStart(2, "0")} · {assertion.verification_status} · {assertion.confidence}</p>
                      <p className="mt-3 max-w-3xl text-sm leading-7">{assertion.claim_text}</p>
                      <p className="mt-3 text-xs text-[var(--muted)]">
                        {assertion.source.title}{assertion.source.publisher ? ` · ${assertion.source.publisher}` : ""}{assertion.source.published_year ? ` · ${assertion.source.published_year}` : ""}{assertion.page_reference ? ` · p. ${assertion.page_reference}` : ""}
                      </p>
                      {assertion.source.url ? <a href={assertion.source.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--accent)]">Read source <ArrowUpRight size={12} /></a> : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </article>

          <aside className="h-fit lg:sticky lg:top-8">
            <div className="border border-[var(--line)] p-5">
              <p className="eyebrow">Record guide</p>
              <h2 className="editorial-serif mt-3 text-2xl">About this entry</h2>
              <p className="mt-3 text-xs leading-6 text-[var(--muted)]">This is an independent historical and technical reference. It is not a sales listing or a product recommendation.</p>
              <div className="mt-6 border-t border-[var(--line)] pt-4">
                <p className="text-[.62rem] uppercase tracking-[.15em] text-[var(--muted)]">Research references</p>
                <p className="mt-2 text-2xl editorial-serif">{firearm.assertions.length}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">Claim-level citations recorded</p>
              </div>
              <div className="mt-5 border-t border-[var(--line)] pt-4">
                <p className="text-[.62rem] uppercase tracking-[.15em] text-[var(--muted)]">Photographic archive</p>
                <p className="mt-2 text-2xl editorial-serif">{firearm.media_assets.length}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">Reviewed images available below</p>
              </div>
            </div>
          </aside>
        </div>

        {firearm.media_assets.length > 0 ? (
          <section id="photographs" className="scroll-mt-8 border-t border-[var(--line)] py-12">
            <div className="mb-8 max-w-3xl">
              <p className="eyebrow mb-3">Visual documents</p>
              <h2 className="editorial-serif text-4xl sm:text-5xl">Photographic archive</h2>
              <p className="mt-4 text-sm leading-7 text-[var(--muted)]">Archival and community photographs are presented as visual references, not product imagery. Generation labels are used only where the original source identifies them; otherwise the model generation is left unspecified.</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {firearm.media_assets.map((media, index) => (
                <figure key={media.id} className="border-t border-[var(--line)] pt-3">
                  <div className="aspect-[4/3] overflow-hidden bg-[var(--surface)]">
                    <img
                      src={media.asset_url}
                      alt={media.alt_text || media.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <figcaption className="pt-4">
                    <p className="text-[.62rem] uppercase tracking-[.15em] text-[var(--accent)]">Photograph {String(index + 1).padStart(2, "0")}</p>
                    <p className="mt-2 text-sm">{media.title}</p>
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{media.attribution || ("Credit: " + (media.creator || media.rights_holder || "Unspecified creator"))}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
                      <span className="text-[.62rem] uppercase tracking-wider text-[var(--muted)]">{media.license_name || "License not recorded"}</span>
                      {media.source_url ? <a href={media.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:text-white">Original record <ArrowUpRight size={12} /></a> : null}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <footer className="border-t border-[var(--line)] py-7 text-xs text-[var(--muted)]">
          RecoilLab · Independent firearm history and research archive
        </footer>
      </div>
    </main>
  );
}
