"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Plus, RefreshCw, Save } from "lucide-react";
import * as API from "@/lib/api/admin";

const field = "w-full rounded-lg border border-[var(--line)] bg-[#111412] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]";
const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2.5 text-xs transition hover:border-[var(--accent)] disabled:opacity-50";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[#111] disabled:opacity-50";

type Draft = {
  title: string;
  date_precision: API.AdminHistoricalEvent["date_precision"];
  event_date: string;
  year: string;
  date_display: string;
  description: string;
  editorial_notes: string;
  firearm_ids: string[];
  source_ids: string[];
};
const emptyDraft = (): Draft => ({
  title: "", date_precision: "year_only", event_date: "", year: "", date_display: "",
  description: "", editorial_notes: "", firearm_ids: [], source_ids: [],
});

export default function HistoricalEventsAdminPage() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<API.AdminUser | null>(null);
  const [events, setEvents] = useState<API.AdminHistoricalEvent[]>([]);
  const [firearms, setFirearms] = useState<API.AdminFirearm[]>([]);
  const [sources, setSources] = useState<API.AdminSource[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async (t: string) => {
    const [me, eventRows, firearmRows, sourceRows] = await Promise.all([
      API.me(t), API.historicalEvents(t), API.firearms(t), API.sources(t),
    ]);
    setUser(me); setEvents(eventRows); setFirearms(firearmRows); setSources(sourceRows);
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("recoillab_admin_token");
    if (saved) {
      setToken(saved);
      refresh(saved).catch(() => {
        sessionStorage.removeItem("recoillab_admin_token");
        setToken("");
        setError("Your administrator session expired. Sign in from the Admin workspace first.");
      });
    }
  }, [refresh]);

  function editEvent(event: API.AdminHistoricalEvent) {
    setEditingId(event.id);
    setDraft({
      title: event.title,
      date_precision: event.date_precision,
      event_date: event.event_date ?? "",
      year: event.year == null ? "" : String(event.year),
      date_display: event.date_display ?? "",
      description: event.description ?? "",
      editorial_notes: event.editorial_notes ?? "",
      firearm_ids: event.firearm_ids.map(String),
      source_ids: event.source_ids.map(String),
    });
    setNotice("");
    setError("");
  }

  function resetForm() { setEditingId(null); setDraft(emptyDraft()); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const payload: Record<string, unknown> = {
      title: draft.title,
      date_precision: draft.date_precision,
      event_date: draft.event_date || null,
      year: draft.year ? Number(draft.year) : null,
      date_display: draft.date_display || null,
      description: draft.description || null,
      editorial_notes: draft.editorial_notes || null,
      firearm_ids: draft.firearm_ids.map(Number),
      source_ids: draft.source_ids.map(Number),
    };
    try {
      if (editingId === null) await API.createHistoricalEvent(token, payload);
      else await API.updateHistoricalEvent(token, editingId, payload);
      await refresh(token);
      resetForm();
      setNotice(editingId === null ? "Historical event created." : "Historical event updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save historical event.");
    } finally { setBusy(false); }
  }

  if (!token || !user) return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="max-w-md rounded-2xl border border-[var(--line)] bg-[#171918] p-8">
        <p className="eyebrow">RecoilLab / Editorial workspace</p>
        <h1 className="editorial-serif mt-3 text-3xl">Administrator sign-in required</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Sign in through the main Admin workspace, then return here. This page shares the same tab session.</p>
        <Link href="/admin" className={primary + " mt-6"}>Open Admin sign in</Link>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[#101111]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4">
          <Link href="/admin" className="inline-flex items-center gap-2 text-xs text-[var(--muted)]"><ArrowLeft size={14}/> Admin workspace</Link>
          <span className="text-xs text-[var(--accent)]">{user.full_name} · {user.role}</span>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(360px,.9fr)] lg:px-10">
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">RecoilLab / M06</p><h1 className="editorial-serif mt-2 text-4xl">Historical events</h1><p className="mt-2 text-sm text-[var(--muted)]">Document dates carefully. Keep uncertainty visible.</p></div>
            <button className={button} onClick={() => refresh(token).then(() => setNotice("Events refreshed.")).catch(e => setError(e.message))}><RefreshCw size={14}/> Refresh</button>
          </div>
          {error && <p className="mt-5 rounded-lg border border-red-500/30 p-3 text-sm text-red-200">{error}</p>}
          {notice && <p className="mt-5 rounded-lg border border-emerald-500/30 p-3 text-sm text-emerald-200">{notice}</p>}
          <div className="mt-7 space-y-3">
            {events.map(event => <article key={event.id} className="rounded-xl border border-[var(--line)] bg-[#171918] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-mono text-xs text-[var(--accent)]">{event.date_display || event.event_date || event.year || "Date not recorded"} · {event.date_precision.replace("_", " ")}</p><h2 className="mt-2 text-lg font-semibold">{event.title}</h2></div>
                <button className={button} onClick={() => editEvent(event)}>Edit</button>
              </div>
              {event.description && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[var(--muted)]">{event.description}</p>}
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[var(--muted)]">
                <span>{event.firearm_ids.length} linked firearm(s)</span><span>·</span><span>{event.source_ids.length} source(s)</span>
              </div>
            </article>)}
            {!events.length && <div className="rounded-xl border border-dashed border-[var(--line)] p-8 text-sm text-[var(--muted)]">No historical events have been entered yet.</div>}
          </div>
        </section>
        <aside className="h-fit rounded-xl border border-[var(--line)] bg-[#171918] p-5 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-3"><div><p className="eyebrow">{editingId === null ? "New record" : "Editing event #" + editingId}</p><h2 className="editorial-serif mt-1 text-2xl">{editingId === null ? "Add event" : "Update event"}</h2></div><CalendarDays size={20} className="text-[var(--accent)]"/></div>
          <form onSubmit={save} className="mt-5 space-y-4">
            <label className="block text-xs text-[var(--muted)]">Event title<input required minLength={3} maxLength={240} value={draft.title} onChange={e => setDraft({...draft,title:e.target.value})} className={field+" mt-2"}/></label>
            <label className="block text-xs text-[var(--muted)]">Date precision<select value={draft.date_precision} onChange={e => setDraft({...draft,date_precision:e.target.value as Draft["date_precision"]})} className={field+" mt-2"}><option value="exact_day">Exact day</option><option value="year_only">Year only</option><option value="approximate">Approximate</option><option value="disputed">Disputed</option></select></label>
            {draft.date_precision === "exact_day" && <label className="block text-xs text-[var(--muted)]">Event date<input required type="date" value={draft.event_date} onChange={e => setDraft({...draft,event_date:e.target.value,year:e.target.value.slice(0,4)})} className={field+" mt-2"}/></label>}
            {(draft.date_precision === "year_only" || draft.date_precision === "approximate" || draft.date_precision === "disputed") && <label className="block text-xs text-[var(--muted)]">Year (if known)<input type="number" min="1000" max="2200" value={draft.year} onChange={e => setDraft({...draft,year:e.target.value})} className={field+" mt-2"}/></label>}
            {(draft.date_precision === "approximate" || draft.date_precision === "disputed") && <label className="block text-xs text-[var(--muted)]">Date wording<input required maxLength={120} placeholder="circa 1985 / 1984–1986 (disputed)" value={draft.date_display} onChange={e => setDraft({...draft,date_display:e.target.value})} className={field+" mt-2"}/></label>}
            <label className="block text-xs text-[var(--muted)]">Description<textarea rows={4} maxLength={12000} value={draft.description} onChange={e => setDraft({...draft,description:e.target.value})} className={field+" mt-2"}/></label>
            <label className="block text-xs text-[var(--muted)]">Internal editorial notes<textarea rows={3} maxLength={8000} value={draft.editorial_notes} onChange={e => setDraft({...draft,editorial_notes:e.target.value})} className={field+" mt-2"}/></label>
            <label className="block text-xs text-[var(--muted)]">Related firearm records<select multiple value={draft.firearm_ids} onChange={e => setDraft({...draft,firearm_ids:Array.from(e.target.selectedOptions,o=>o.value)})} className={field+" mt-2 min-h-32"}>{firearms.map(f => <option key={f.id} value={f.id}>{f.name} · {f.publication_status}</option>)}</select><span className="mt-1 block text-[10px]">Use Ctrl to select multiple records.</span></label>
            <label className="block text-xs text-[var(--muted)]">Research sources<select multiple value={draft.source_ids} onChange={e => setDraft({...draft,source_ids:Array.from(e.target.selectedOptions,o=>o.value)})} className={field+" mt-2 min-h-28"}>{sources.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
            <div className="flex gap-2"><button disabled={busy} className={primary+" flex-1"}><Save size={14}/>{busy ? "Saving…" : editingId === null ? "Create event" : "Save changes"}</button><button type="button" className={button} onClick={resetForm}>Clear</button></div>
          </form>
        </aside>
      </div>
    </main>
  );
}
