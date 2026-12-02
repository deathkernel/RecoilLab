import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Clock3, Terminal } from "lucide-react";

import { getTimelineEvents } from "@/lib/api/firearms";

export const metadata = { title: "Chronology Database" };

function eventLabel(eventDate?: string | null, year?: number | null, dateDisplay?: string | null) {
  if (dateDisplay) return dateDisplay;
  if (eventDate) {
    const parsed = new Date(`${eventDate}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
    }
  }
  return year ? String(year) : "Date not recorded";
}

export default async function TimelinePage() {
  const events = await getTimelineEvents();

  return (
    <main className="game-shell min-h-screen">
      <div className="pointer-events-none absolute inset-0 game-grid opacity-30"/>
      <header className="hud-topbar relative z-10">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <Link href="/" className="text-sm font-black tracking-[.2em]">RECOILLAB<span className="text-[var(--accent)]">.</span></Link>
          <Link href="/" className="inline-flex items-center gap-2 text-[.62rem] font-extrabold tracking-[.15em] text-[var(--muted)] hover:text-[var(--accent)]"><ArrowLeft size={13}/> MAIN TERMINAL</Link>
        </div>
      </header>
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 py-16 lg:px-10 lg:py-24">
        <p className="eyebrow flex items-center gap-2"><Terminal size={13}/> RECOILLAB / CHRONOLOGY DATABASE</p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-5xl font-black uppercase tracking-[-.06em] sm:text-7xl">History<br/><span className="text-[var(--accent)]">through time.</span></h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)]">A chronological record of documented historical events, connected to published model dossiers.</p>
          </div>
          <p className="font-mono text-xs text-[var(--muted)]">{events === null ? "—" : `${events.length} EVENTS`}</p>
        </div>

        {events === null ? (
          <div className="mt-10 hud-panel max-w-3xl p-7">
            <Clock3 size={26} className="text-[var(--accent)]"/>
            <h2 className="mt-4 text-lg font-bold uppercase">Timeline unavailable</h2>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">The timeline API could not be reached. Check that the API is running and refresh.</p>
          </div>
        ) : events.length === 0 ? (
          <div className="mt-10 hud-panel max-w-3xl p-7">
            <Clock3 size={26} className="text-[var(--accent)]"/>
            <h2 className="mt-4 text-lg font-bold uppercase">No linked events yet</h2>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">Historical events will appear here once they are added to the database and linked to published model records.</p>
          </div>
        ) : (
          <div className="relative mt-12 max-w-4xl border-l border-[var(--line)] pl-6 sm:pl-10">
            {events.map((event) => (
              <article key={event.id} className="relative border-b border-[var(--line)] py-7 first:pt-0">
                <span className="absolute -left-[calc(1.5rem+5px)] top-2 h-2.5 w-2.5 rounded-full border border-[var(--accent)] bg-[var(--background)] sm:-left-[calc(2.5rem+5px)]"/>
                <p className="font-mono text-xs tracking-[.12em] text-[var(--accent-2)]">{eventLabel(event.event_date, event.year, event.date_display)}</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{event.title}</h2>
                {event.description ? <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-[var(--muted)]">{event.description}</p> : null}
                {event.firearms.length ? (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {event.firearms.map((firearm) => (
                      <Link key={firearm.id} href={`/firearms/${firearm.slug}`} className="inline-flex items-center gap-1 text-xs text-[var(--accent)] transition hover:text-white">{firearm.name}<ArrowUpRight size={12}/></Link>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
