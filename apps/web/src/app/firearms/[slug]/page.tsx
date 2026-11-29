import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, CalendarDays, Factory, MapPin } from "lucide-react";
import { notFound } from "next/navigation";

import { getFirearm } from "@/lib/api/firearms";

type PageParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  return { title: firearm?.name ?? "Firearm profile" };
}

function HistorySection({ title, content }: { title: string; content?: string | null }) {
  if (!content) return null;
  return (
    <section className="border-t border-[var(--line)] py-9">
      <h2 className="editorial-serif text-3xl">{title}</h2>
      <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-8 text-[var(--muted)]">{content}</p>
    </section>
  );
}

export default async function FirearmProfilePage({ params }: PageParams) {
  const { slug } = await params;
  const firearm = await getFirearm(slug);
  if (!firearm) notFound();

  const facts = [
    { label: "Introduced", value: firearm.introduction_year?.toString(), icon: CalendarDays },
    { label: "Manufacturer", value: firearm.manufacturer?.name, icon: Factory },
    { label: "Country of origin", value: firearm.country?.name, icon: MapPin },
    { label: "Category", value: firearm.category?.name, icon: BookOpen },
  ].filter((item) => item.value);

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 py-12 lg:px-10">
        <Link href="/firearms" className="inline-flex items-center gap-2 text-xs tracking-widest text-[var(--accent)]">
          <ArrowLeft size={15} /> BACK TO THE ARCHIVE
        </Link>

        <header className="border-b border-[var(--line)] pb-12 pt-16">
          <p className="eyebrow">{firearm.category?.name ?? "Firearm record"} · Archive entry</p>
          <h1 className="editorial-serif mt-5 max-w-4xl text-5xl leading-[1.05] tracking-tight sm:text-7xl">{firearm.name}</h1>
          {firearm.summary ? <p className="mt-7 max-w-3xl text-base leading-8 text-[var(--muted)]">{firearm.summary}</p> : null}
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((fact) => {
              const Icon = fact.icon;
              return (
                <div key={fact.label} className="border-l border-[var(--accent)]/60 pl-4">
                  <div className="flex items-center gap-2 text-[.65rem] tracking-[.15em] text-[var(--muted)]"><Icon size={13} /> {fact.label.toUpperCase()}</div>
                  <p className="mt-2 text-sm">{fact.value}</p>
                </div>
              );
            })}
          </div>
          {(firearm.operating_mechanism || firearm.action_type) ? (
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-xs text-[var(--muted)]">
              {firearm.operating_mechanism ? <span>Mechanism: {firearm.operating_mechanism}</span> : null}
              {firearm.action_type ? <span>Action: {firearm.action_type}</span> : null}
            </div>
          ) : null}
        </header>

        {firearm.media_assets.length > 0 ? (
          <section className="border-b border-[var(--line)] py-10">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Photographic archive</p>
                <h2 className="editorial-serif mt-2 text-3xl">Images</h2>
                <p className="mt-2 text-xs text-[var(--muted)]">Community photographs with recorded reuse terms. Each image is labelled by the generation shown.</p>
              </div>
              <span className="text-[.65rem] uppercase tracking-widest text-[var(--muted)]">{firearm.media_assets.length} approved images</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {firearm.media_assets.map((media) => (
                <figure key={media.id} className="overflow-hidden border border-[var(--line)] bg-[#171918]">
                  <div className="aspect-[4/3] overflow-hidden bg-[#101111]">
                    <img
                      src={media.asset_url}
                      alt={media.alt_text || media.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <figcaption className="p-4">
                    <p className="text-sm">{media.title}</p>
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{media.attribution || ("Credit: " + (media.creator || media.rights_holder || "Unspecified creator"))}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
                      <span className="text-[.65rem] uppercase tracking-wider text-[var(--accent)]">{media.license_name || "License not recorded"}</span>
                      {media.source_url ? <a href={media.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--accent)]">Source & license <ArrowUpRight size={12} /></a> : null}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <div className="grid gap-14 py-12 lg:grid-cols-[minmax(0,1fr)_280px]">
          <article>
            <HistorySection title="Technical overview" content={firearm.technical_overview} />
            <HistorySection title="Historical background" content={firearm.historical_background} />
            <HistorySection title="Development history" content={firearm.development_history} />
            <HistorySection title="Service history" content={firearm.service_history} />
            <HistorySection title="Production history" content={firearm.production_history} />
            {!firearm.historical_background && !firearm.development_history && !firearm.service_history && !firearm.production_history ? (
              <div className="border-t border-[var(--line)] py-9">
                <h2 className="editorial-serif text-3xl">Historical record</h2>
                <p className="mt-4 text-sm leading-7 text-[var(--muted)]">The profile has been published, but its historical sections have not yet been completed.</p>
              </div>
            ) : null}

            {firearm.designers.length > 0 ? (
              <section className="border-t border-[var(--line)] py-9">
                <p className="eyebrow">People behind the design</p>
                <h2 className="editorial-serif mt-3 text-3xl">Designers</h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {firearm.designers.map((designer) => (
                    <div key={designer.id} className="border border-[var(--line)] p-5">
                      <h3 className="text-sm">{designer.name}</h3>
                      {(designer.birth_year || designer.death_year) ? <p className="mt-2 text-xs text-[var(--muted)]">{designer.birth_year ?? "?"} – {designer.death_year ?? "?"}</p> : null}
                      {designer.biography ? <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{designer.biography}</p> : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.cartridges.length > 0 ? (
              <section className="border-t border-[var(--line)] py-9">
                <p className="eyebrow">Associated records</p>
                <h2 className="editorial-serif mt-3 text-3xl">Cartridges</h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {firearm.cartridges.map((cartridge) => (
                    <article key={cartridge.id} className="border border-[var(--line)] p-5">
                      <h3 className="text-sm">{cartridge.name}</h3>
                      <p className="mt-2 text-xs text-[var(--muted)]">
                        {cartridge.designation ? `${cartridge.designation} · ` : ""}
                        {cartridge.introduction_year ? `Introduced ${cartridge.introduction_year}` : "Introduction year not recorded"}
                      </p>
                      {cartridge.historical_notes ? <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{cartridge.historical_notes}</p> : null}
                      {cartridge.sources?.length ? (
                        <div className="mt-4 border-t border-[var(--line)] pt-3">
                          <p className="eyebrow">Research references</p>
                          <ul className="mt-2 space-y-2">
                            {cartridge.sources.map((source) => (
                              <li key={source.id} className="text-xs leading-5 text-[var(--muted)]">
                                {source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[var(--accent)]">{source.title} <ArrowUpRight size={11} className="inline" /></a> : source.title}
                                {source.published_year ? ` · ${source.published_year}` : ""}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.variants.length > 0 ? (
              <section className="border-t border-[var(--line)] py-9">
                <p className="eyebrow">Model family</p>
                <h2 className="editorial-serif mt-3 text-3xl">Documented variants</h2>
                <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {firearm.variants.map((variant) => (
                    <div key={variant.id} className="py-5">
                      <div className="flex items-start justify-between gap-6">
                        <div>
                          <h3 className="text-sm">{variant.name}</h3>
                          <p className="mt-2 text-xs text-[var(--muted)]">
                            {variant.introduction_year ? `Introduced ${variant.introduction_year}` : "Introduction year unknown"}
                            {variant.production_start_year || variant.production_end_year ? ` · Production ${variant.production_start_year ?? "?"}–${variant.production_end_year ?? "?"}` : ""}
                          </p>
                          {variant.description ? <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{variant.description}</p> : null}
                        </div>
                      </div>
                      {variant.sources?.length ? (
                        <div className="mt-4 border-t border-[var(--line)] pt-3">
                          <p className="eyebrow">Variant references</p>
                          <ul className="mt-2 space-y-2">
                            {variant.sources.map((source) => (
                              <li key={source.id} className="text-xs leading-5 text-[var(--muted)]">
                                {source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="hover:text-[var(--accent)]">{source.title} <ArrowUpRight size={11} className="inline" /></a> : source.title}
                                {source.published_year ? ` · ${source.published_year}` : ""}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {firearm.historical_events.length > 0 ? (
              <section className="border-t border-[var(--line)] py-9">
                <p className="eyebrow">Chronology</p>
                <h2 className="editorial-serif mt-3 text-3xl">Historical timeline</h2>
                <div className="mt-7 space-y-6">
                  {firearm.historical_events.slice().sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)).map((event) => (
                    <div key={event.id} className="grid grid-cols-[64px_1fr] gap-4">
                      <span className="text-xs text-[var(--accent)]">{event.year ?? "—"}</span>
                      <div><h3 className="text-sm">{event.title}</h3>{event.description ? <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{event.description}</p> : null}</div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </article>

          <aside className="h-fit border border-[var(--line)] p-5">
            <p className="eyebrow">Research file</p>
            <h2 className="editorial-serif mt-3 text-2xl">Sources & claims</h2>
            <p className="mt-3 text-xs leading-6 text-[var(--muted)]">Each cited claim is linked to its recorded publication or archive reference.</p>
            <div className="mt-6 space-y-5">
              {firearm.assertions.length === 0 ? (
                <p className="text-xs leading-6 text-[var(--muted)]">No claim-level references are attached to this profile yet.</p>
              ) : firearm.assertions.map((assertion) => (
                <div key={assertion.id} className="border-t border-[var(--line)] pt-4">
                  <p className="text-xs leading-6">{assertion.claim_text}</p>
                  <p className="mt-2 text-[.65rem] leading-5 text-[var(--muted)]">
                    {assertion.source.title}{assertion.source.published_year ? ` · ${assertion.source.published_year}` : ""}
                    {assertion.page_reference ? ` · p. ${assertion.page_reference}` : ""}
                  </p>
                  <p className="mt-1 text-[.6rem] uppercase tracking-wider text-[var(--accent)]">
                    {assertion.verification_status} · {assertion.confidence}
                  </p>
                  {assertion.source.url ? <a href={assertion.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[.65rem] text-[var(--muted)] hover:text-[var(--accent)]">Open source <ArrowUpRight size={12} /></a> : null}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
