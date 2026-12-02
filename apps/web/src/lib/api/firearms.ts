export interface CountryReference {
  id: number;
  name: string;
  code?: string | null;
}

export interface CategoryReference {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
}

export interface ManufacturerReference {
  id: number;
  name: string;
  slug: string;
  founded_year?: number | null;
  dissolved_year?: number | null;
  country?: CountryReference | null;
}

export interface ResearchSource {
  id: number;
  source_type: string;
  title: string;
  author?: string | null;
  publisher?: string | null;
  published_year?: number | null;
  url?: string | null;
  isbn_or_identifier?: string | null;
}

export interface FirearmSummary {
  id: number;
  name: string;
  slug: string;
  introduction_year?: number | null;
  operating_mechanism?: string | null;
  action_type?: string | null;
  summary?: string | null;
  category?: CategoryReference | null;
  manufacturer?: ManufacturerReference | null;
  country?: CountryReference | null;
}

export interface FirearmMedia {
  id: number;
  title: string;
  asset_url: string;
  alt_text?: string | null;
  creator?: string | null;
  rights_holder?: string | null;
  license_name?: string | null;
  source_url?: string | null;
  attribution?: string | null;
}

export interface FirearmDetail extends FirearmSummary {
  technical_overview?: string | null;
  historical_background?: string | null;
  development_history?: string | null;
  service_history?: string | null;
  production_history?: string | null;
  technical_data: Array<Record<string, unknown>>;
  technical_features: Array<Record<string, unknown>>;
  dimensions: Array<Record<string, unknown>>;
  dimension_diagram_url?: string | null;
  dimension_diagram_alt?: string | null;
  designers: Array<{
    id: number;
    name: string;
    slug: string;
    birth_year?: number | null;
    death_year?: number | null;
    biography?: string | null;
  }>;
  cartridges: Array<{
    id: number;
    name: string;
    designation?: string | null;
    introduction_year?: number | null;
    historical_notes?: string | null;
    sources: ResearchSource[];
  }>;
  variants: Array<{
    id: number;
    name: string;
    slug: string;
    introduction_year?: number | null;
    production_start_year?: number | null;
    production_end_year?: number | null;
    description?: string | null;
    sources: ResearchSource[];
  }>;
  historical_events: Array<{
    id: number;
    title: string;
    year?: number | null;
    description?: string | null;
  }>;
  media_assets: FirearmMedia[];
  assertions: Array<{
    id: number;
    claim_text: string;
    claim_type: string;
    confidence: string;
    verification_status: string;
    page_reference?: string | null;
    section_reference?: string | null;
    source: ResearchSource;
  }>;
}

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1"
).replace(/\/$/, "");

export async function getFirearms(
  searchParams?: URLSearchParams,
): Promise<FirearmSummary[] | null> {
  const query = searchParams?.toString();
  const url = query
    ? `${API_BASE}/firearms/?${query}`
    : `${API_BASE}/firearms/`;

  try {
    const response = await fetch(url, { next: { revalidate: 30 } });
    if (!response.ok) return null;
    return (await response.json()) as FirearmSummary[];
  } catch {
    return null;
  }
}

export async function getAllFirearms(): Promise<FirearmSummary[] | null> {
  const pageSize = 100;
  const records: FirearmSummary[] = [];

  try {
    for (let offset = 0; ; offset += pageSize) {
      const params = new URLSearchParams({ offset: String(offset), limit: String(pageSize) });
      const response = await fetch(`${API_BASE}/firearms/?${params.toString()}`, { next: { revalidate: 30 } });
      if (!response.ok) return null;
      const page = (await response.json()) as FirearmSummary[];
      records.push(...page);
      if (page.length < pageSize) return records;
    }
  } catch {
    return null;
  }
}

export async function getFirearm(slug: string): Promise<FirearmDetail | null> {
  try {
    const response = await fetch(
      `${API_BASE}/firearms/${encodeURIComponent(slug)}`,
      { next: { revalidate: 30 } },
    );
    if (!response.ok) return null;
    return (await response.json()) as FirearmDetail;
  } catch {
    return null;
  }
}


export interface TimelineEvent {
  id: number;
  title: string;
  event_date?: string | null;
  year?: number | null;
  date_precision?: "exact_day" | "year_only" | "approximate" | "disputed";
  date_display?: string | null;
  description?: string | null;
  firearms: Array<{ id: number; name: string; slug: string }>;
}

export async function getTimelineEvents(): Promise<TimelineEvent[] | null> {
  try {
    const response = await fetch(`${API_BASE}/timeline/?limit=100`, { next: { revalidate: 30 } });
    if (!response.ok) return null;
    return (await response.json()) as TimelineEvent[];
  } catch {
    return null;
  }
}
