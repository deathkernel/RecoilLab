"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, Archive, ArrowDownToLine, ArrowLeft, ArrowUpRight, BookOpen,
  Check, CircleAlert, Database, ExternalLink, Fingerprint, Globe2, Image,
  LoaderCircle, LogOut, Radar, RefreshCw, Search, ShieldCheck, Sparkles,
  TerminalSquare
} from "lucide-react";
import * as API from "@/lib/api/admin";

const field = "w-full border border-[var(--line)] bg-[#0D121A] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent-2)] focus:shadow-[0_0_0_2px_rgba(6,182,212,.08)]";
const button = "inline-flex items-center justify-center gap-2 border border-[var(--line)] px-4 py-3 text-[11px] font-semibold tracking-wider transition hover:border-[var(--accent-2)] hover:text-[var(--accent-2)] disabled:cursor-not-allowed disabled:opacity-40";
const primary = "inline-flex items-center justify-center gap-2 border border-[var(--accent)] bg-[var(--accent)] px-5 py-3 text-[11px] font-bold tracking-wider text-[#101216] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";

const providerIcons: Record<string, typeof Database> = {
  wikidata: Database,
  wikimedia_commons: Image,
  wikipedia: BookOpen,
  internet_archive: Archive,
  github_datasets: TerminalSquare,
  gunspec: Radar,
};

function providerLabel(id: string, providers: API.ExternalProvider[]) {
  return providers.find((provider) => provider.id === id)?.name ?? id.replaceAll("_", " ");
}

export default function ExternalSourcesPage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<API.AdminUser | null>(null);
  const [providers, setProviders] = useState<API.ExternalProvider[]>([]);
  const [sources, setSources] = useState<API.AdminSource[]>([]);
  const [provider, setProvider] = useState("wikidata");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<API.ExternalSourceResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savedKeys, setSavedKeys] = useState<string[]>([]);

  const loadWorkspace = useCallback(async (activeToken: string) => {
    const [identity, available, registered] = await Promise.all([
      API.me(activeToken),
      API.externalProviders(activeToken),
      API.sources(activeToken),
    ]);
    setUser(identity);
    setProviders(available);
    setSources(registered);
    setProvider((current) => available.some((item) => item.id === current && item.status === "available")
      ? current
      : available.find((item) => item.status === "available")?.id ?? available[0]?.id ?? "wikidata");
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("recoillab_admin_token");
    if (!stored) return;
    setToken(stored);
    setLoadingProviders(true);
    loadWorkspace(stored).catch(() => {
      sessionStorage.removeItem("recoillab_admin_token");
      setToken("");
      setError("Your admin session expired. Sign in again to access source discovery.");
    }).finally(() => setLoadingProviders(false));
  }, [loadWorkspace]);

  const selectedProvider = providers.find((item) => item.id === provider);
  const availableProviders = useMemo(() => providers.filter((item) => item.status === "available"), [providers]);
  const savedCount = sources.length;

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await API.login(email, password);
      sessionStorage.setItem("recoillab_admin_token", result.access_token);
      setToken(result.access_token);
      setPassword("");
      await loadWorkspace(result.access_token);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    sessionStorage.removeItem("recoillab_admin_token");
    setToken("");
    setUser(null);
    setProviders([]);
    setResults([]);
    setSources([]);
  }

  async function runSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2 || !provider) return;
    setBusy(true);
    setError("");
    setNotice("");
    setSearched(true);
    try {
      const response = await API.searchExternalSources(token, provider, query.trim(), 8);
      setResults(response.results);
      setNotice(response.count + " result" + (response.count === 1 ? "" : "s") + " discovered from " + providerLabel(provider, providers) + ".");
    } catch (caught) {
      setResults([]);
      setError(caught instanceof Error ? caught.message : "Source search failed.");
    } finally {
      setBusy(false);
    }
  }

  async function registerSource(result: API.ExternalSourceResult) {
    const key = result.provider + ":" + (result.external_id || result.url || result.title);
    if (savedKeys.includes(key)) return;
    const sourceUrl = result.source_url || result.url;
    if (!sourceUrl) {
      setError("This result has no source URL and cannot be registered.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const sourceType = result.provider === "internet_archive" ? "archive" : "website";
      const year = result.year ? Number(String(result.year).slice(0, 4)) : null;
      const record = await API.createSource(token, {
        source_type: sourceType,
        title: result.title,
        author: result.creator || null,
        publisher: providerLabel(result.provider, providers),
        published_year: Number.isFinite(year) ? year : null,
        url: sourceUrl,
        isbn_or_identifier: result.external_id || null,
      });
      setSources((current) => [record, ...current]);
      setSavedKeys((current) => [...current, key]);
      setNotice("Added to the RecoilLab research source library. No firearm record was imported or published.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not register source.");
    } finally {
      setBusy(false);
    }
  }

  function isSaved(result: API.ExternalSourceResult) {
    const url = result.source_url || result.url;
    return savedKeys.includes(result.provider + ":" + (result.external_id || result.url || result.title))
      || sources.some((source) => Boolean(url && source.url === url)
        || Boolean(result.external_id && source.isbn_or_identifier === result.external_id));
  }

  if (!token || !user) {
    return (
      <main className="source-console min-h-screen px-5 py-16">
        <div className="source-auth-panel mx-auto max-w-md">
          <div className="source-auth-orbit"><Radar size={34} strokeWidth={1.2} /></div>
          <p className="source-eyebrow mt-8">Restricted research terminal / 01</p>
          <h1 className="editorial-serif mt-3 text-4xl">Source discovery</h1>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Sign in to query public research indexes and register references in the local RecoilLab source library.</p>
          {error && <p className="mt-5 border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-200">{error}</p>}
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <label className="block text-xs text-[var(--muted)]">Admin email<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className={field + " mt-2"} /></label>
            <label className="block text-xs text-[var(--muted)]">Password<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={field + " mt-2"} /></label>
            <button disabled={busy} className={primary + " w-full"}><Fingerprint size={15} />{busy ? "AUTHENTICATING…" : "ACCESS TERMINAL"}</button>
          </form>
          <Link href="/admin" className="mt-6 inline-flex items-center gap-2 text-xs text-[var(--accent-2)]"><ArrowLeft size={13} /> Back to admin workspace</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="source-console min-h-screen">
      <div className="source-console__ambient" aria-hidden="true" />
      <header className="source-console__topbar">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="source-brand-mark"><Radar size={18} /></span>
            <div><p className="text-xs font-bold tracking-[.18em]">RECOILLAB <span className="text-[var(--accent)]">/</span> INTEL</p><p className="mt-1 text-[9px] tracking-[.16em] text-[var(--muted)]">EXTERNAL SOURCE DISCOVERY</p></div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block"><span className="block text-xs">{user.full_name}</span><span className="text-[9px] uppercase tracking-widest text-[var(--accent-2)]">{user.role}</span></span>
            <Link href="/admin" className={button}>ADMIN HOME</Link>
            <button onClick={logout} className={button}><LogOut size={13} /> EXIT</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 sm:py-12">
        <div className="source-hero">
          <div className="source-hero__copy">
            <div className="source-eyebrow"><span className="source-live-dot" /> RESEARCH NETWORK / NODE 06</div>
            <h1 className="editorial-serif mt-5 max-w-3xl text-5xl leading-[.96] sm:text-7xl">Find the signal.<br /><span>Verify the source.</span></h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-[#9AA8B9]">Search public knowledge bases, media archives and open datasets. RecoilLab keeps the presentation consistent and the editorial decision in your hands.</p>
            <div className="mt-8 flex flex-wrap gap-5 text-[10px] tracking-[.13em] text-[var(--muted)]">
              <span><b className="text-[var(--accent)]">{providers.length.toString().padStart(2, "0")}</b> PROVIDERS</span>
              <span><b className="text-[var(--accent-2)]">{availableProviders.length.toString().padStart(2, "0")}</b> AVAILABLE</span>
              <span><b className="text-white">{savedCount.toString().padStart(3, "0")}</b> REGISTERED SOURCES</span>
            </div>
          </div>
          <div className="source-radar" aria-label="Animated research network radar">
            <div className="source-radar__ring source-radar__ring--one" />
            <div className="source-radar__ring source-radar__ring--two" />
            <div className="source-radar__ring source-radar__ring--three" />
            <div className="source-radar__sweep" />
            <span className="source-radar__cross source-radar__cross--a" />
            <span className="source-radar__cross source-radar__cross--b" />
            <span className="source-radar__node source-radar__node--a" />
            <span className="source-radar__node source-radar__node--b" />
            <span className="source-radar__node source-radar__node--c" />
            <div className="source-radar__core"><Globe2 size={25} /><small>NETWORK<br />ACTIVE</small></div>
            <span className="source-radar__readout source-radar__readout--top">RX / 06.24</span>
            <span className="source-radar__readout source-radar__readout--bottom">SIGNAL ACQUISITION</span>
          </div>
        </div>

        <div className="source-workspace-grid mt-12">
          <aside className="source-provider-rail">
            <div className="mb-4 flex items-center justify-between"><p className="source-eyebrow">01 / Providers</p><span className="source-count">{providers.length.toString().padStart(2, "0")}</span></div>
            {loadingProviders && <div className="source-skeleton h-24" />}
            {providers.map((item, index) => {
              const Icon = providerIcons[item.id] || Database;
              const active = provider === item.id;
              return (
                <button key={item.id} onClick={() => { setProvider(item.id); setResults([]); setSearched(false); setNotice(""); setError(""); }} disabled={item.status !== "available"} className={"source-provider-card " + (active ? "is-active " : "") + (item.status !== "available" ? "is-disabled" : "")} style={{ animationDelay: (index * 65) + "ms" }}>
                  <span className="source-provider-card__icon"><Icon size={17} /></span>
                  <span className="min-w-0 flex-1 text-left"><strong>{item.name}</strong><small>{item.kind.replaceAll("_", " ")}</small></span>
                  <span className={"source-provider-card__status " + (item.status === "available" ? "is-online" : "is-key")}>{item.status === "available" ? "ONLINE" : "API KEY"}</span>
                </button>
              );
            })}
            <div className="mt-5 border border-[var(--line)] bg-[#0B1119] p-4">
              <p className="source-eyebrow">Provider note</p>
              <p className="mt-2 text-[11px] leading-6 text-[var(--muted)]">Public API access does not automatically grant reuse rights. Check each record's licence and provenance.</p>
            </div>
          </aside>

          <section className="min-w-0">
            <div className="source-search-panel">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><p className="source-eyebrow">02 / Query interface</p><h2 className="editorial-serif mt-2 text-3xl">{selectedProvider?.name || "Research provider"}</h2><p className="mt-2 max-w-xl text-xs leading-6 text-[var(--muted)]">{selectedProvider?.description || "Select a provider to begin."}</p></div>
                <span className="hud-chip hud-chip--cyan">{selectedProvider?.license || "SOURCE INDEX"}</span>
              </div>
              <form onSubmit={runSearch} className="source-query-form mt-6">
                <div className="source-query-input"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={160} placeholder="Search e.g. Glock 19, John Browning, historical pistol…" aria-label="Search external sources" /></div>
                <button disabled={busy || query.trim().length < 2 || selectedProvider?.status !== "available"} className={primary}><Search size={14} />{busy ? "SCANNING…" : "SEARCH NETWORK"}</button>
              </form>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[9px] tracking-[.13em] text-[var(--muted)]"><span>QUERY LENGTH: {query.length.toString().padStart(3, "0")} / 160</span><span>MAX RESULTS: 08 · DISCOVERY ONLY</span></div>
            </div>

            {(error || notice) && <div className={"source-feedback mt-4 " + (error ? "is-error" : "is-success")}>{error ? <CircleAlert size={15} /> : <Check size={15} />}{error || notice}</div>}

            <div className="source-results-heading mt-9">
              <div><p className="source-eyebrow">03 / Retrieved intelligence</p><h2 className="editorial-serif mt-2 text-2xl">Search results <span className="source-results-count">{results.length.toString().padStart(2, "0")}</span></h2></div>
              <span className="source-scan-state">{busy ? <><LoaderCircle size={13} className="animate-spin" /> QUERY IN PROGRESS</> : searched ? <><span className="source-live-dot" /> SCAN COMPLETE</> : <><Activity size={13} /> STANDBY</>}</span>
            </div>

            {busy ? (
              <div className="source-results-grid mt-5">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="source-result-skeleton"><div className="source-skeleton h-3 w-1/3" /><div className="source-skeleton mt-5 h-6 w-4/5" /><div className="source-skeleton mt-3 h-3 w-full" /><div className="source-skeleton mt-2 h-3 w-2/3" /><div className="mt-auto flex gap-2 pt-8"><div className="source-skeleton h-9 w-28" /><div className="source-skeleton h-9 w-20" /></div></div>)}</div>
            ) : results.length ? (
              <div className="source-results-grid mt-5">
                {results.map((result, index) => {
                  const saved = isSaved(result);
                  const sourceLink = result.source_url || result.url;
                  return (
                    <article key={result.provider + ":" + (result.external_id || result.title)} className="source-result-card" style={{ animationDelay: (index * 85) + "ms" }}>
                      <div className="flex items-center justify-between gap-3"><span className="source-result-type">{result.record_type.replaceAll("_", " ")}</span><span className="source-result-index">MATCH / {(index + 1).toString().padStart(2, "0")}</span></div>
                      <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{result.title}</h3>
                      {result.description && <p className="mt-3 line-clamp-3 text-xs leading-6 text-[#9AA8B9]">{result.description.replace(/<[^>]*>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'")}</p>}
                      <div className="source-result-metadata mt-5">
                        <div><span>PROVIDER</span><b>{providerLabel(result.provider, providers)}</b></div>
                        {result.creator && <div><span>CREATOR</span><b>{result.creator.replace(/<[^>]*>/g, " ").slice(0, 140)}</b></div>}
                        <div><span>LICENCE</span><b>{result.license || "Not declared — verify"}</b></div>
                        {result.year && <div><span>DATE</span><b>{result.year}</b></div>}
                        {result.external_id && <div><span>EXTERNAL ID</span><b>{result.external_id}</b></div>}
                      </div>
                      {result.data_quality && <p className="source-result-caution"><ShieldCheck size={13} />{result.data_quality}</p>}
                      <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        <button onClick={() => registerSource(result)} disabled={busy || saved || !sourceLink} className={saved ? button + " source-saved" : primary}>{saved ? <Check size={13} /> : <ArrowDownToLine size={13} />}{saved ? "IN SOURCE LIBRARY" : "ADD TO LIBRARY"}</button>
                        {sourceLink && <a href={sourceLink} target="_blank" rel="noreferrer" className={button}>OPEN SOURCE <ArrowUpRight size={13} /></a>}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="source-empty-state mt-5">
                <div className="source-empty-state__glyph"><Radar size={27} /></div>
                <p className="source-eyebrow">{searched ? "No matching records" : "Terminal awaiting input"}</p>
                <h3 className="editorial-serif mt-3 text-2xl">{searched ? "No signal acquired." : "Start a research scan."}</h3>
                <p className="mt-3 max-w-md text-xs leading-6 text-[var(--muted)]">{searched ? "Try a broader name, alternate spelling or another provider. Search results depend on each provider's coverage." : "Choose a provider, enter a firearm, designer, manufacturer or historical subject, then launch the search."}</p>
                {!searched && <Sparkles size={15} className="mt-6 text-[var(--accent)]" />}
              </div>
            )}
          </section>
        </div>

        <div className="source-policy-strip mt-10"><ShieldCheck size={17} /><div><strong>EDITORIAL CONTROL REMAINS LOCAL</strong><p>Adding a result registers a research reference only. It does not create firearm specifications, verify claims, import images or publish catalogue records. Rights and factual accuracy still require human review.</p></div></div>
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5 text-[9px] tracking-[.14em] text-[var(--muted)]"><span>RECOILLAB INTEL TERMINAL / PRIVATE RESEARCH WORKSPACE</span><span>SESSION: {user.email}</span><button onClick={() => loadWorkspace(token).then(() => setNotice("Provider registry and source library refreshed.")).catch((caught) => setError(caught instanceof Error ? caught.message : "Refresh failed."))} className="inline-flex items-center gap-2 hover:text-[var(--accent-2)]"><RefreshCw size={12} /> REFRESH REGISTRY</button></footer>
      </div>
    </main>
  );
}
