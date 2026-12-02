import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRightLeft, ArrowUpRight, Scale } from "lucide-react";

import { getAllFirearms, getFirearm } from "@/lib/api/firearms";
import type { FirearmDetail, FirearmSummary } from "@/lib/api/firearms";

type SearchParams = { left?: string; right?: string };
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
type FeatureItem = DataRecord & {
  title?: string;
  description?: string;
  source_title?: string;
  source_url?: string;
};

export const metadata = {
  title: "Compare Firearms",
  description: "Compare documented firearm records, model-specific specifications, dimensions, design features and variants.",
};

function valueText(value: unknown, fallback = "Not recorded"): string {
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    return text || fallback;
  }
  return fallback;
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

function SourceLink({ title, url }: { title?: unknown; url?: unknown }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:text-white">
      {valueText(title, "Source")} <ArrowUpRight size={12}/>
    </a>
  );
}

function CompareSectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="mb-7 border-b border-[var(--line)] pb-5">
      <p className="text-[.65rem] font-semibold uppercase tracking-[.19em] text-[var(--accent-2)]">{eyebrow}</p>
      <h2 className="editorial-serif mt-2 text-3xl tracking-tight sm:text-4xl">{title}</h2>
      {description ? <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">{description}</p> : null}
    </div>
  );
}

function ModelColumn({ firearm }: { firearm: FirearmDetail }) {
  const media = firearm.media_assets.find(
    (item) => !item.title.toLowerCase().startsWith("related model reference:")
  );
  return (
    <div className="min-w-0">
      <div className="flex min-h-48 items-center justify-center border border-[var(--line)] bg-[var(--surface)] p-4">
        {media ? (
          <Image src={media.asset_url} alt={media.alt_text || media.title} width={1200} height={800} unoptimized className="max-h-64 w-full object-contain"/>
        ) : (
          <span className="text-xs text-[var(--muted)]">No approved photograph</span>
        )}
      </div>
      <p className="mt-4 text-[.62rem] font-semibold uppercase tracking-[.17em] text-[var(--accent-2)]">{firearm.category?.name ?? "Firearm"}</p>
      <h3 className="editorial-serif mt-2 text-2xl leading-tight sm:text-3xl">{firearm.name}</h3>
      {firearm.summary ? <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{firearm.summary}</p> : null}
      <Link href={`/firearms/${firearm.slug}`} className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--accent)] hover:text-white">Open full dossier <ArrowUpRight size={13}/></Link>
    </div>
  );
}

function RecordCell({ item, type }: { item?: TechnicalItem | DimensionItem; type: "technical" | "dimension" }) {
  if (!item) return <span className="text-sm text-[var(--muted)]">Not recorded</span>;
  if (type === "technical") {
    const technical = item as TechnicalItem;
    return (
      <div>
        <p className="text-sm font-medium">{[valueText(technical.value, ""), valueText(technical.unit, "")].filter(Boolean).join(" ") || "Not recorded"}</p>
        {technical.note ? <p className="mt-1 text-xs leading-6 text-[var(--muted)]">{valueText(technical.note)}</p> : null}
        {technical.source_url ? <SourceLink title={technical.source_title} url={technical.source_url}/> : null}
      </div>
    );
  }
  const dimension = item as DimensionItem;
  return (
    <div>
      <p className="text-sm font-medium">{[valueText(dimension.value, ""), valueText(dimension.unit, "")].filter(Boolean).join(" ") || "Not recorded"}</p>
      {dimension.imperial_value !== undefined && dimension.imperial_value !== null ? (
        <p className="mt-1 text-xs text-[var(--muted)]">{valueText(dimension.imperial_value)}{dimension.imperial_unit ? " " + valueText(dimension.imperial_unit) : ""}</p>
      ) : null}
      {dimension.source_url ? <SourceLink title={dimension.source_title} url={dimension.source_url}/> : null}
    </div>
  );
}

function ComparisonRows({
  rows,
  leftName,
  rightName,
}: {
  rows: Array<{ key: string; label: string; left?: TechnicalItem | DimensionItem; right?: TechnicalItem | DimensionItem; type: "technical" | "dimension" }>;
  leftName: string;
  rightName: string;
}) {
  if (!rows.length) return <p className="py-6 text-sm text-[var(--muted)]">No model-specific entries are recorded for this section yet.</p>;
  return (
    <div className="border-t border-[var(--line)]">
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-[var(--line)] py-5 sm:grid-cols-[180px_1fr_1fr] sm:gap-6">
          <h3 className="col-span-2 text-sm text-[var(--muted)] sm:col-span-1">{row.label}</h3>
          <div className="min-w-0">
            <p className="mb-2 text-[.6rem] font-semibold uppercase tracking-[.13em] text-[var(--accent-2)] sm:hidden">{leftName}</p>
            <RecordCell item={row.left} type={row.type}/>
          </div>
          <div className="min-w-0">
            <p className="mb-2 text-[.6rem] font-semibold uppercase tracking-[.13em] text-[var(--accent-2)] sm:hidden">{rightName}</p>
            <RecordCell item={row.right} type={row.type}/>
          </div>
        </div>
      ))}
    </div>
  );
}

function buildTechnicalRows(left: FirearmDetail, right: FirearmDetail) {
  const toMap = (items: TechnicalItem[]) => {
    const map = new Map<string, TechnicalItem>();
    for (const item of items) {
      const group = valueText(item.group, "Specifications");
      const label = valueText(item.label, "Specification");
      map.set(group + "::" + label.toLowerCase(), item);
    }
    return map;
  };
  const leftMap = toMap((left.technical_data ?? []) as TechnicalItem[]);
  const rightMap = toMap((right.technical_data ?? []) as TechnicalItem[]);
  const keys = [...new Set([...leftMap.keys(), ...rightMap.keys()])];
  return keys.map((key) => {
    const item = leftMap.get(key) ?? rightMap.get(key);
    const label = valueText(item?.label, "Specification");
    const group = valueText(item?.group, "Specifications");
    return { key, label: group + " · " + label, left: leftMap.get(key), right: rightMap.get(key), type: "technical" as const };
  });
}

function buildDimensionRows(left: FirearmDetail, right: FirearmDetail) {
  const toMap = (items: DimensionItem[]) => {
    const map = new Map<string, DimensionItem>();
    for (const item of items) {
      const label = valueText(item.label, "Measurement");
      map.set(label.toLowerCase(), item);
    }
    return map;
  };
  const leftMap = toMap((left.dimensions ?? []) as DimensionItem[]);
  const rightMap = toMap((right.dimensions ?? []) as DimensionItem[]);
  const keys = [...new Set([...leftMap.keys(), ...rightMap.keys()])];
  return keys.map((key) => ({
    key,
    label: valueText(leftMap.get(key)?.label ?? rightMap.get(key)?.label, "Measurement"),
    left: leftMap.get(key),
    right: rightMap.get(key),
    type: "dimension" as const,
  }));
}

function FeatureColumn({ items }: { items: FeatureItem[] }) {
  if (!items.length) return <p className="py-5 text-sm text-[var(--muted)]">No design features recorded.</p>;
  return (
    <div className="border-t border-[var(--line)]">
      {items.map((item, index) => (
        <article key={valueText(item.title, "feature") + index} className="border-b border-[var(--line)] py-5">
          <h4 className="text-sm font-medium">{valueText(item.title, "Design feature")}</h4>
          {item.description ? <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{valueText(item.description)}</p> : null}
          {item.source_url ? <SourceLink title={item.source_title} url={item.source_url}/> : null}
        </article>
      ))}
    </div>
  );
}

function VariantColumn({ firearm }: { firearm: FirearmDetail }) {
  if (!firearm.variants.length) return <p className="py-5 text-sm text-[var(--muted)]">No variants recorded.</p>;
  return (
    <div className="border-t border-[var(--line)]">
      {firearm.variants.map((variant) => (
        <article key={variant.id} className="border-b border-[var(--line)] py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-medium">{variant.name}</h4>
            <span className="font-mono text-xs text-[var(--accent-2)]">{variant.introduction_year ?? "Year not recorded"}</span>
          </div>
          {variant.description ? <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{variant.description}</p> : null}
        </article>
      ))}
    </div>
  );
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { left: leftSlug = "", right: rightSlug = "" } = await searchParams;
  const firearms = await getAllFirearms();
  const available = firearms ?? [];
  const validLeft = available.some((item) => item.slug === leftSlug);
  const validRight = available.some((item) => item.slug === rightSlug);
  const [left, right] = await Promise.all([
    validLeft ? getFirearm(leftSlug) : Promise.resolve(null),
    validRight && rightSlug !== leftSlug ? getFirearm(rightSlug) : Promise.resolve(null),
  ]);
  const sameModel = Boolean(leftSlug && rightSlug && leftSlug === rightSlug && validLeft);
  const ready = Boolean(left && right && !sameModel);
  const technicalRows = left && right && !sameModel ? buildTechnicalRows(left, right) : [];
  const dimensionRows = left && right && !sameModel ? buildDimensionRows(left, right) : [];

  return (
    <main className="game-shell min-h-screen">
      <header className="hud-topbar">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="text-sm font-semibold tracking-[.18em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/firearms" className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"><ArrowLeft size={14}/> Archive</Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10 lg:py-16">
        <div className="max-w-3xl">
          <p className="eyebrow">Research tool / Model comparison</p>
          <h1 className="mt-4 text-5xl font-bold leading-tight tracking-[-.06em] sm:text-6xl">Two models.<br/><span className="text-[var(--accent)]">One clear view.</span></h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)]">Compare published RecoilLab records side by side. Only documented details are shown; missing data stays clearly marked.</p>
        </div>

        <form action="/compare" method="get" className="mt-10 grid gap-5 border-y border-[var(--line)] bg-[var(--surface)] p-5 md:grid-cols-[1fr_auto_1fr_auto] md:items-end">
          <label className="block min-w-0">
            <span className="mb-2 block text-xs uppercase tracking-[.15em] text-[var(--muted)]">First model</span>
            <select name="left" required defaultValue={leftSlug} className="w-full border border-[var(--line)] bg-[#0B1017] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent-2)]">
              <option value="">Choose a firearm</option>
              {available.map((item: FirearmSummary) => <option key={item.id} value={item.slug}>{item.name}</option>)}
            </select>
          </label>
          <div className="hidden pb-3 text-[var(--accent-2)] md:block"><ArrowRightLeft size={18}/></div>
          <label className="block min-w-0">
            <span className="mb-2 block text-xs uppercase tracking-[.15em] text-[var(--muted)]">Second model</span>
            <select name="right" required defaultValue={rightSlug} className="w-full border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent)]">
              <option value="">Choose a firearm</option>
              {available.map((item: FirearmSummary) => <option key={item.id} value={item.slug}>{item.name}</option>)}
            </select>
          </label>
          <button type="submit" disabled={available.length < 2} className="inline-flex items-center justify-center gap-2 bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[#10140f] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">Compare <Scale size={16}/></button>
        </form>

        {firearms !== null && available.length < 2 ? (
          <div className="mt-8 border-l-2 border-[var(--accent-2)] py-2 pl-4">
            <p className="text-sm font-medium">Two published records are needed.</p>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">The comparison tool uses only published archive entries. Add and publish another model to compare it here.</p>
            <Link href="/firearms" className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--accent)] hover:text-white">Browse archive <ArrowUpRight size={13}/></Link>
          </div>
        ) : !leftSlug && !rightSlug ? (
          <p className="mt-8 text-sm text-[var(--muted)]">Choose two different models to see their documented details side by side.</p>
        ) : null}

        {firearms === null ? (
          <p className="py-10 text-sm text-[var(--muted)]">The archive is unavailable. Start the API and refresh this page.</p>
        ) : sameModel ? (
          <p className="py-10 text-sm text-[var(--muted)]">Choose two different models to compare them.</p>
        ) : leftSlug && !validLeft || rightSlug && !validRight ? (
          <p className="py-10 text-sm text-[var(--muted)]">One or both selected models are not available in the published archive. Choose from the current list.</p>
        ) : (leftSlug || rightSlug) && !ready ? (
          <p className="py-10 text-sm text-[var(--muted)]">Choose two published models to start the comparison.</p>
        ) : null}

        {ready && left && right ? (
          <div className="mt-12">
            <section className="grid gap-8 border-b border-[var(--line)] pb-12 md:grid-cols-2 md:gap-12 compare-models">
              <ModelColumn firearm={left}/>
              <ModelColumn firearm={right}/>
            </section>

            <section className="py-12">
              <CompareSectionHeading eyebrow="01 / Identity" title="At a glance"/>
              <div className="border-t border-[var(--line)]">
                {[
                  { label: "Category", left: left.category?.name, right: right.category?.name },
                  { label: "Manufacturer", left: left.manufacturer?.name, right: right.manufacturer?.name },
                  { label: "Country", left: left.country?.name, right: right.country?.name },
                  { label: "Introduced", left: left.introduction_year, right: right.introduction_year },
                  { label: "Operating mechanism", left: left.operating_mechanism, right: right.operating_mechanism },
                  { label: "Action type", left: left.action_type, right: right.action_type },
                ].map((row) => (
                  <div key={row.label} className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-[var(--line)] py-4 sm:grid-cols-[180px_1fr_1fr] sm:gap-6">
                    <span className="col-span-2 text-sm text-[var(--muted)] sm:col-span-1">{row.label}</span>
                    <span className="min-w-0 text-sm"><span className="mb-1 block text-[.6rem] font-semibold uppercase tracking-[.13em] text-[var(--accent-2)] sm:hidden">{left.name}</span>{valueText(row.left)}</span>
                    <span className="min-w-0 text-sm"><span className="mb-1 block text-[.6rem] font-semibold uppercase tracking-[.13em] text-[var(--accent-2)] sm:hidden">{right.name}</span>{valueText(row.right)}</span>
                  </div>
                ))}
              </div>
            </section>

            {technicalRows.length ? (
              <section className="border-t border-[var(--line)] py-12">
                <CompareSectionHeading eyebrow="02 / Model-specific data" title="Technical specifications"/>
                <ComparisonRows rows={technicalRows} leftName={left.name} rightName={right.name}/>
              </section>
            ) : null}

            {dimensionRows.length || left.dimension_diagram_url || right.dimension_diagram_url ? (
              <section className="border-t border-[var(--line)] py-12">
                <CompareSectionHeading eyebrow="03 / Physical reference" title="Dimensions"/>
                {dimensionRows.length ? <ComparisonRows rows={dimensionRows} leftName={left.name} rightName={right.name}/> : <p className="text-sm text-[var(--muted)]">No dimension measurements are recorded yet.</p>}
                {left.dimension_diagram_url || right.dimension_diagram_url ? (
                  <div className="mt-8 grid gap-6 md:grid-cols-2">
                    {[left, right].map((item) => {
                      const src = safeHttpUrl(item.dimension_diagram_url);
                      return <figure key={item.id}><div className="flex min-h-48 items-center justify-center border border-[var(--line)] bg-[var(--surface)] p-4">{src ? <Image src={src} alt={item.dimension_diagram_alt || item.name + " dimension drawing"} width={1200} height={800} unoptimized className="max-h-72 w-full object-contain"/> : <span className="text-xs text-[var(--muted)]">No dimension drawing recorded</span>}</div><figcaption className="mt-2 text-xs text-[var(--muted)]">{item.name}</figcaption></figure>;
                    })}
                  </div>
                ) : null}
              </section>
            ) : null}

            {left.technical_features.length || right.technical_features.length ? (
              <section className="border-t border-[var(--line)] py-12">
                <CompareSectionHeading eyebrow="04 / Construction & design" title="Design features"/>
                <div className="grid gap-8 md:grid-cols-2 md:gap-12">
                  <FeatureColumn items={(left.technical_features ?? []) as FeatureItem[]}/>
                  <FeatureColumn items={(right.technical_features ?? []) as FeatureItem[]}/>
                </div>
              </section>
            ) : null}

            {left.variants.length || right.variants.length ? (
              <section className="border-t border-[var(--line)] py-12">
                <CompareSectionHeading eyebrow="05 / Model family" title="Variants"/>
                <div className="grid gap-8 md:grid-cols-2 md:gap-12">
                  <VariantColumn firearm={left}/>
                  <VariantColumn firearm={right}/>
                </div>
              </section>
            ) : null}

            {left.historical_background || left.development_history || left.service_history || left.production_history || right.historical_background || right.development_history || right.service_history || right.production_history ? (
              <section className="border-t border-[var(--line)] py-12">
                <CompareSectionHeading eyebrow="06 / Historical record" title="History"/>
                <div className="grid gap-8 md:grid-cols-2 md:gap-12">
                  {[left, right].map((item) => (
                    <div key={item.id}>
                      <h3 className="mb-4 text-sm font-semibold">{item.name}</h3>
                      {[
                        ["Historical background", item.historical_background],
                        ["Development", item.development_history],
                        ["Service history", item.service_history],
                        ["Production history", item.production_history],
                      ].filter((entry) => Boolean(entry[1])).map(([label, value]) => (
                        <article key={String(label)} className="border-t border-[var(--line)] py-4">
                          <h4 className="text-xs font-semibold text-[var(--muted)]">{String(label)}</h4>
                          <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[var(--muted)]">{String(value)}</p>
                        </article>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  );
}
