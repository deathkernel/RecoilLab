import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Crosshair, Network, ScanSearch } from "lucide-react";
import { HudPanel } from "@/components/ui/hud-panel";

const collections = [
  { code:"01", title:"Handguns", detail:"Pistols and revolvers", href:"/firearms?category=handguns", count:"PISTOLS / REVOLVERS" },
  { code:"02", title:"Rifles", detail:"Shoulder-fired long arms", href:"/firearms?category=rifles", count:"RIFLED LONG ARMS" },
  { code:"03", title:"Shotguns", detail:"Sporting and historical models", href:"/firearms?category=shotguns", count:"SMOOTHBORE ARCHIVE" },
  { code:"04", title:"Historic", detail:"Early mechanisms and milestones", href:"/firearms?category=early-firearms", count:"EARLY FIREARMS" },
];

export default function HomePage() {
  return (
    <main className="game-shell">
      <section className="home-hero">
        <div className="home-hero__grid" />
        <div className="home-hero__content">
          <div className="home-hero__copy">
            <p className="hud-label"><span className="status-pulse"/> SYSTEM / ARCHIVE INDEX / 0001</p>
            <h1>THE MECHANICS<br/>OF <span>HISTORY.</span></h1>
            <p className="home-hero__lede">A research-first educational archive documenting firearm design, mechanical history, manufacturers and source-backed technical records.</p>
            <form action="/search" className="hero-command">
              <ScanSearch size={18}/>
              <input name="q" placeholder="Search model, manufacturer, mechanism or era…" aria-label="Search archive"/>
              <button type="submit">SEARCH <ArrowUpRight size={14}/></button>
            </form>
            <div className="home-hero__meta"><span>REFERENCE / EDUCATION</span><span>HISTORY / DESIGN / EVIDENCE</span></div>
          </div>
          <HudPanel className="hero-console" eyebrow="RECOILLAB / FIELD CONSOLE" title="Research terminal" code="SYS.01">
            <div className="hero-console__mark"><Crosshair size={76} strokeWidth={0.75}/><span>RL</span></div>
            <div className="hero-console__readout"><span>ARCHIVE STATUS</span><strong><i/> OPERATIONAL</strong></div>
            <div className="hero-console__readout"><span>RECORD POLICY</span><strong>REVIEWED SOURCES</strong></div>
            <div className="hero-console__readout"><span>REFERENCE TYPE</span><strong>HISTORICAL / EDUCATIONAL</strong></div>
            <p className="hero-console__disclaimer">Technical values are shown only when supported by a recorded source. Missing values remain unreported.</p>
          </HudPanel>
        </div>
        <div className="home-hero__baseline"><span>RECOILLAB KNOWLEDGE SYSTEM</span><span>01 — 04 / COLLECTIONS</span></div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <div><p className="hud-label">INDEX / COLLECTIONS</p><h2>Explore the archive</h2></div>
          <Link href="/firearms" className="text-link">ALL RECORDS <ArrowRight size={15}/></Link>
        </div>
        <div className="collection-grid">
          {collections.map((item)=>(
            <Link key={item.code} href={item.href} className="collection-tile">
              <span className="collection-tile__code">{item.code} / CLASS</span>
              <span className="collection-tile__symbol"><Crosshair size={34} strokeWidth={0.8}/></span>
              <span className="collection-tile__meta">{item.count}</span>
              <strong>{item.title}</strong>
              <span className="collection-tile__detail">{item.detail}<ArrowUpRight size={15}/></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-tools">
        <div className="home-tools__intro"><p className="hud-label">RESEARCH UTILITIES</p><h2>More than a catalogue.</h2><p>Explore records through context, chronology and documented comparison. The archive prioritises traceable evidence over assumed specifications.</p></div>
        <div className="home-tool-list">
          <Link href="/timeline"><span><BookOpen size={20}/></span><div><strong>Historical timeline</strong><small>Events, dates and documented uncertainty</small></div><ArrowUpRight size={17}/></Link>
          <Link href="/compare"><span><Network size={20}/></span><div><strong>Comparison arena</strong><small>Side-by-side model records and sourced differences</small></div><ArrowUpRight size={17}/></Link>
          <Link href="/manufacturers"><span><Crosshair size={20}/></span><div><strong>Manufacturer index</strong><small>People, organisations and production history</small></div><ArrowUpRight size={17}/></Link>
        </div>
      </section>
      <section className="editorial-standard"><span className="hud-label">EDITORIAL DIRECTIVE / 001</span><div><h2>Evidence over assumption.<br/><em>Context over spectacle.</em></h2><p>RecoilLab is an educational and historical reference. Specifications are model-specific, source-linked and clearly identified when incomplete, approximate or disputed.</p></div></section>
    </main>
  );
}
