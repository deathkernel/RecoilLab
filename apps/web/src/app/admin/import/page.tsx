"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Check, CircleAlert, Database, FileJson, FileUp, Fingerprint,
  LoaderCircle, LogOut, ShieldCheck, Upload, X
} from "lucide-react";
import * as API from "@/lib/api/admin";

const field = "w-full border border-[var(--line)] bg-[#0D121A] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent-2)]";
const button = "inline-flex items-center justify-center gap-2 border border-[var(--line)] px-4 py-3 text-[11px] font-semibold tracking-wider transition hover:border-[var(--accent-2)] disabled:cursor-not-allowed disabled:opacity-40";
const primary = "inline-flex items-center justify-center gap-2 border border-[var(--accent)] bg-[var(--accent)] px-5 py-3 text-[11px] font-bold tracking-wider text-[#101216] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";

type ParsedDataset = Record<string, unknown> & { firearms: unknown[]; dataset_id?: string; title?: string };

export default function JsonImporterPage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<API.AdminUser | null>(null);
  const [fileName, setFileName] = useState("");
  const [payload, setPayload] = useState<ParsedDataset | null>(null);
  const [preview, setPreview] = useState<API.JsonImportPreview | null>(null);
  const [result, setResult] = useState<API.JsonImportResult | null>(null);
  const [enrichmentPreview, setEnrichmentPreview] = useState<API.JsonEnrichmentPreview | null>(null);
  const [enrichmentResult, setEnrichmentResult] = useState<API.JsonEnrichmentResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const verifySession = useCallback(async (activeToken: string) => {
    const identity = await API.me(activeToken);
    setUser(identity);
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("recoillab_admin_token");
    if (!stored) return;
    setToken(stored);
    verifySession(stored).catch(() => {
      sessionStorage.removeItem("recoillab_admin_token");
      setToken("");
      setError("Your admin session expired. Sign in again.");
    });
  }, [verifySession]);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await API.login(email, password);
      sessionStorage.setItem("recoillab_admin_token", session.access_token);
      setToken(session.access_token);
      setUser(session.user);
      setPassword("");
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
    reset();
  }

  function reset() {
    setFileName("");
    setPayload(null);
    setPreview(null);
    setResult(null);
    setEnrichmentPreview(null);
    setEnrichmentResult(null);
    setError("");
    setNotice("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function loadFile(file?: File) {
    if (!file) return;
    reset();
    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("Only .json files are supported.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("File is larger than the 2 MB import limit.");
      return;
    }
    setBusy(true);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !("firearms" in parsed) || !Array.isArray((parsed as { firearms: unknown }).firearms)) {
        throw new Error("The JSON must contain a top-level firearms array.");
      }
      const dataset = parsed as ParsedDataset;
      if (dataset.firearms.length === 0 || dataset.firearms.length > 250) {
        throw new Error("A dataset must contain between 1 and 250 firearm records.");
      }
      setPayload(dataset);
      setFileName(file.name);
      const checked = await API.previewJsonImport(token, dataset);
      setPreview(checked);
      setNotice("JSON parsed and validated. Review duplicate and warning rows before importing.");
    } catch (caught) {
      setPayload(null);
      setPreview(null);
      setError(caught instanceof Error ? caught.message : "Unable to read this JSON file.");
    } finally {
      setBusy(false);
    }
  }

  async function importDataset() {
    if (!payload || !preview?.can_import) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const imported = await API.commitJsonImport(token, payload);
      setResult(imported);
      setNotice("Import completed. All new records were saved as drafts.");
      const checked = await API.previewJsonImport(token, payload);
      setPreview(checked);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  async function analyzeEnrichment() {
    if (!payload) return;
    setBusy(true);
    setError("");
    setNotice("");
    setEnrichmentPreview(null);
    setEnrichmentResult(null);
    try {
      const checked = await API.previewJsonEnrichment(token, payload);
      setEnrichmentPreview(checked);
      setNotice("Enrichment analysis complete. Existing values are protected; review proposed additions and conflicts.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to compare this dataset with the catalogue.");
    } finally {
      setBusy(false);
    }
  }

  async function applyEnrichment() {
    if (!payload || !enrichmentPreview?.can_enrich) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const applied = await API.commitJsonEnrichment(token, payload);
      setEnrichmentResult(applied);
      setNotice("Enrichment saved. Existing populated values and publication statuses were preserved.");
      const checked = await API.previewJsonEnrichment(token, payload);
      setEnrichmentPreview(checked);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enrichment failed.");
    } finally {
      setBusy(false);
    }
  }

  function displayValue(value: unknown) {
    if (value === null || value === undefined || value === "") return "—";
    const text = typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
    return text.length > 180 ? text.slice(0, 177) + "…" : text;
  }

  if (!token || !user) {
    return (
      <main className="source-console min-h-screen px-5 py-16">
        <div className="source-auth-panel mx-auto max-w-md">
          <div className="source-auth-orbit"><FileJson size={34} strokeWidth={1.2} /></div>
          <p className="source-eyebrow mt-8">Restricted catalogue terminal / 02</p>
          <h1 className="editorial-serif mt-3 text-4xl">JSON Importer</h1>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Sign in to validate and import bulk firearm catalogue datasets.</p>
          {error && <p className="mt-5 border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-200">{error}</p>}
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <label className="block text-xs text-[var(--muted)]">Admin email<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className={field + " mt-2"} /></label>
            <label className="block text-xs text-[var(--muted)]">Password<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={field + " mt-2"} /></label>
            <button disabled={busy} className={primary + " w-full"}><Fingerprint size={15} />{busy ? "AUTHENTICATING…" : "ACCESS IMPORTER"}</button>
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
            <span className="source-brand-mark"><FileJson size={18} /></span>
            <div><p className="text-xs font-bold tracking-[.18em]">RECOILLAB <span className="text-[var(--accent)]">/</span> DATA</p><p className="mt-1 text-[9px] tracking-[.16em] text-[var(--muted)]">BULK JSON IMPORTER</p></div>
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
            <div className="source-eyebrow"><span className="source-live-dot" /> LOCAL DATA PIPELINE / NODE 01</div>
            <h1 className="editorial-serif mt-5 max-w-3xl text-5xl leading-[.96] sm:text-7xl">One file.<br /><span>Bulk intelligence.</span></h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-[#9AA8B9]">Upload a structured JSON catalogue, inspect every record, import new entries as drafts or safely enrich existing records without overwriting editorial data.</p>
            <div className="mt-8 flex flex-wrap gap-5 text-[10px] tracking-[.13em] text-[var(--muted)]">
              <span><b className="text-[var(--accent)]">250</b> MAX RECORDS</span>
              <span><b className="text-[var(--accent-2)]">2 MB</b> FILE LIMIT</span>
              <span><b className="text-white">DRAFT</b> IMPORT STATUS</span>
            </div>
          </div>
          <div className="source-radar" aria-label="Animated local import pipeline">
            <div className="source-radar__ring source-radar__ring--one" /><div className="source-radar__ring source-radar__ring--two" /><div className="source-radar__ring source-radar__ring--three" />
            <div className="source-radar__sweep" /><span className="source-radar__node source-radar__node--a" /><span className="source-radar__node source-radar__node--b" /><span className="source-radar__node source-radar__node--c" />
            <div className="source-radar__core"><Database size={25} /><small>LOCAL<br />CATALOGUE</small></div>
            <span className="source-radar__readout source-radar__readout--top">JSON / 01.00</span><span className="source-radar__readout source-radar__readout--bottom">VALIDATE → IMPORT</span>
          </div>
        </div>

        <div className="mt-10 grid gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,.9fr)]">
          <section className="source-search-panel">
            <p className="source-eyebrow">01 / Dataset upload</p>
            <h2 className="editorial-serif mt-2 text-3xl">Select JSON file</h2>
            <p className="mt-2 text-xs leading-6 text-[var(--muted)]">Use the RecoilLab dataset format. Preview runs before any database write.</p>
            <div
              className={"json-dropzone mt-6 " + (dragging ? "is-dragging" : "")}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); void loadFile(event.dataTransfer.files[0]); }}
            >
              <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(event) => void loadFile(event.target.files?.[0])} />
              <span className="json-dropzone__icon"><FileUp size={27} /></span>
              <strong>Drop your .json file here</strong>
              <span className="text-xs text-[var(--muted)]">or choose a file from your computer</span>
              <button type="button" className={button + " mt-3"} onClick={() => fileRef.current?.click()} disabled={busy}><Upload size={14} /> BROWSE FILES</button>
              <span className="mt-2 text-[9px] tracking-widest text-[var(--muted)]">JSON ONLY · MAX 2 MB · 250 RECORDS</span>
            </div>
            {fileName && <div className="mt-4 flex items-center justify-between gap-3 border border-[var(--line)] bg-[#0B1119] p-3"><span className="flex min-w-0 items-center gap-2 text-xs"><FileJson size={16} className="shrink-0 text-[var(--accent-2)]" /><span className="truncate">{fileName}</span></span><button className="text-xs text-[var(--muted)] hover:text-white" onClick={reset} disabled={busy}><X size={15} /></button></div>}
            {busy && <div className="mt-4 flex items-center gap-2 text-xs text-[var(--accent-2)]"><LoaderCircle size={15} className="animate-spin" /> Processing dataset…</div>}
          </section>

          <section className="source-search-panel">
            <p className="source-eyebrow">02 / Import policy</p>
            <h2 className="editorial-serif mt-2 text-3xl">Editorial safeguards</h2>
            <div className="mt-6 space-y-4">
              {[
                ["Validate first", "Required fields, slug format, record limits and duplicate detection."],
                ["Preserve provenance", "Source references and licence notes are stored with the imported record."],
                ["No automatic publication", "Every imported firearm is created as a draft and remains private to the admin workflow."],
                ["Atomic bulk commit", "If the database write conflicts, the complete import is rolled back."]
              ].map(([title, description]) => <div key={title} className="flex gap-3 border-b border-[var(--line)] pb-4 last:border-0"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--accent-2)]" /><div><strong className="text-xs">{title}</strong><p className="mt-1 text-[11px] leading-5 text-[var(--muted)]">{description}</p></div></div>)}
            </div>
            <a href="https://github.com/deathkernel/RecoilLab/blob/feat/json-firearm-catalogue-seed/data/imports/firearms_seed_50.json" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-[10px] text-[var(--accent-2)]">VIEW SEED DATASET ↗</a>
          </section>
        </div>

        {(error || notice) && <div className={"source-feedback mt-5 " + (error ? "is-error" : "is-success")}>{error ? <CircleAlert size={15} /> : <Check size={15} />}{error || notice}</div>}

        {preview && <section className="mt-10">
          <div className="source-results-heading"><div><p className="source-eyebrow">03 / Validation report</p><h2 className="editorial-serif mt-2 text-3xl">Dataset preview</h2><p className="mt-2 text-xs text-[var(--muted)]">{String(payload?.title || preview.dataset_id)}</p></div><span className="source-scan-state"><ShieldCheck size={14} /> PREVIEW COMPLETE</span></div>
          {preview.warnings?.map((warning) => <p key={warning} className="mt-4 border border-amber-400/25 bg-amber-400/5 px-4 py-3 text-xs leading-5 text-amber-200">{warning}</p>)}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["TOTAL", preview.total], ["VALID", preview.valid], ["DUPLICATES", preview.duplicates], ["INVALID", preview.invalid]].map(([label, value]) => <div key={label} className="border border-[var(--line)] bg-[#101721] p-4"><p className="source-eyebrow">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p></div>)}
          </div>
          <div className="mt-5 overflow-hidden border border-[var(--line)] bg-[#101721]">
            <div className="grid grid-cols-[50px_minmax(0,1fr)_110px] gap-3 border-b border-[var(--line)] px-4 py-3 text-[9px] tracking-widest text-[var(--muted)]"><span>ROW</span><span>FIREARM / SLUG</span><span>STATUS</span></div>
            <div className="max-h-[520px] overflow-y-auto">
              {preview.rows.map((row) => <div key={row.row + ":" + row.slug} className="grid grid-cols-[50px_minmax(0,1fr)_110px] gap-3 border-b border-[var(--line)] px-4 py-3 last:border-0">
                <span className="text-xs text-[var(--muted)]">{row.row || "—"}</span>
                <div className="min-w-0"><p className="truncate text-xs font-semibold">{row.name}</p><p className="mt-1 truncate font-mono text-[9px] text-[var(--muted)]">{row.slug}</p>{row.messages.map((message) => <p key={message} className="mt-1 text-[10px] leading-4 text-amber-200">{message}</p>)}</div>
                <span className={"self-start border px-2 py-1 text-center text-[9px] uppercase tracking-wider " + (row.status === "valid" ? "border-emerald-400/30 text-emerald-300" : row.status === "warning" ? "border-amber-400/30 text-amber-200" : "border-red-400/30 text-red-300")}>{row.status}</span>
              </div>)}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[var(--muted)]">Only valid, non-duplicate rows will be imported. Existing records will not be overwritten.</p>
            <div className="flex flex-wrap gap-2">
              {preview.duplicates > 0 && <button onClick={analyzeEnrichment} disabled={busy || !payload} className={button}><Fingerprint size={14} /> ANALYZE EXISTING RECORDS</button>}
              <button onClick={importDataset} disabled={busy || !preview.can_import || Boolean(result)} className={primary}><Database size={14} />{busy ? "PROCESSING…" : result ? "IMPORT COMPLETE" : "IMPORT VALID RECORDS"}</button>
            </div>
          </div>
        </section>}

        {enrichmentPreview && <section className="mt-10">
          <div className="source-results-heading"><div><p className="source-eyebrow">04 / Existing catalogue analysis</p><h2 className="editorial-serif mt-2 text-3xl">Enrichment preview</h2><p className="mt-2 text-xs text-[var(--muted)]">Matched by exact firearm slug. No new firearm records will be created.</p></div><span className="source-scan-state"><ShieldCheck size={14} /> SAFE MERGE PLAN</span></div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ["MATCHED", enrichmentPreview.matched],
              ["ENRICHABLE", enrichmentPreview.enrichable],
              ["UNCHANGED", enrichmentPreview.unchanged],
              ["FIELDS / REVIEW", enrichmentPreview.fields_to_add],
              ["CONFLICTS", enrichmentPreview.conflicts],
              ["NOT FOUND", enrichmentPreview.not_found],
            ].map(([label, value]) => <div key={label} className="border border-[var(--line)] bg-[#101721] p-4"><p className="source-eyebrow">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></div>)}
          </div>
          {enrichmentPreview.not_found > 0 && <p className="mt-3 text-xs text-amber-200">{enrichmentPreview.not_found} records did not match an existing slug and will be skipped. Enrichment never creates firearms.</p>}
          <div className="mt-5 space-y-3">
            {enrichmentPreview.rows.map((row) => <article key={row.row + ":" + row.slug} className="border border-[var(--line)] bg-[#101721] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">{row.name}</p><p className="mt-1 font-mono text-[9px] text-[var(--muted)]">{row.slug}</p></div><span className={"border px-2 py-1 text-[9px] uppercase tracking-wider " + (row.status === "enrichable" ? "border-emerald-400/30 text-emerald-300" : row.status === "unchanged" ? "border-[var(--line)] text-[var(--muted)]" : "border-amber-400/30 text-amber-200")}>{row.status.replace("_", " ")}</span></div>
              {row.changes.length > 0 && <div className="mt-4 space-y-2">
                {row.changes.map((change, index) => <div key={change.field + index} className="grid gap-2 border-t border-[var(--line)] pt-2 text-[10px] sm:grid-cols-[150px_1fr_1fr_120px]">
                  <span className="font-mono text-[var(--accent-2)]">{change.field}</span>
                  <span className="text-[var(--muted)]">Existing: {displayValue(change.existing_value)}</span>
                  <span>Incoming: {displayValue(change.incoming_value)}</span>
                  <span className={change.action === "fill_missing" || change.action === "link_source" ? "text-emerald-300" : change.action === "stage_for_review" || change.action === "preserve_conflict" ? "text-amber-200" : "text-[var(--muted)]"}>{change.action.replaceAll("_", " ")}</span>
                </div>)}
              </div>}
              {row.messages.map((message) => <p key={message} className="mt-2 text-[10px] text-amber-200">{message}</p>)}
            </article>)}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-[11px] leading-5 text-[var(--muted)]">Only empty fields on draft records are filled. Missing fields on published records are staged for editorial review. Conflicting values are preserved in the revision log; sources remain unverified. Publication status is never changed.</p>
            <button onClick={applyEnrichment} disabled={busy || !enrichmentPreview.can_enrich || Boolean(enrichmentResult)} className={primary}><Database size={14} />{busy ? "APPLYING…" : enrichmentResult ? "ENRICHMENT SAVED" : "APPLY SAFE ENRICHMENT"}</button>
          </div>
        </section>}

        {enrichmentResult && <section className="mt-8 border border-emerald-400/25 bg-emerald-400/5 p-5">
          <div className="flex items-center gap-2 text-emerald-300"><Check size={18} /><strong className="text-sm">Enrichment complete</strong></div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ["RECORDS UPDATED", enrichmentResult.updated_count],
              ["FIELDS ADDED", enrichmentResult.fields_added],
              ["STAGED FOR REVIEW", enrichmentResult.staged_for_review],
              ["CONFLICTS PRESERVED", enrichmentResult.conflicts_preserved],
              ["SOURCES LINKED", enrichmentResult.sources_linked],
            ].map(([label, value]) => <div key={label}><p className="source-eyebrow">{label}</p><p className="mt-1 text-2xl tabular-nums">{value}</p></div>)}
          </div>
          <p className="mt-3 text-xs text-[var(--muted)]">Publication statuses remain unchanged. All source assertions remain unverified for editorial review.</p>
          <Link href="/admin" className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--accent-2)]">OPEN ADMIN CATALOGUE <ArrowLeft size={13} className="rotate-180" /></Link>
        </section>}

        {result && <section className="mt-8 border border-emerald-400/25 bg-emerald-400/5 p-5">
          <div className="flex items-center gap-2 text-emerald-300"><Check size={18} /><strong className="text-sm">Bulk import complete</strong></div>
          <p className="mt-3 text-2xl font-semibold tabular-nums">{result.imported_count} records imported</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{result.skipped_count} duplicates or invalid records skipped. Publication status: draft.</p>
          <Link href="/admin" className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--accent-2)]">OPEN ADMIN CATALOGUE <ArrowLeft size={13} className="rotate-180" /></Link>
        </section>}
      </div>
      <footer className="border-t border-[var(--line)] px-5 py-5 text-center text-[10px] tracking-widest text-[var(--muted)]">RECOILLAB DATA IMPORT WORKSPACE · INTERNAL USE</footer>
    </main>
  );
}
