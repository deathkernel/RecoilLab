import Link from "next/link";
import { ArrowUpRight, Crosshair } from "lucide-react";
import type { FirearmSummary } from "@/lib/api/firearms";
import { HudCard } from "@/components/ui/hud-panel";

function StatLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="firearm-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <span className="firearm-stat__track"><i /></span>
    </div>
  );
}

export function FirearmCard({ firearm, index = 0 }: { firearm: FirearmSummary; index?: number }) {
  const country = firearm.country?.name ?? "COUNTRY UNRECORDED";
  const era = firearm.introduction_year ? String(firearm.introduction_year) : "DATE UNRECORDED";
  const mechanism = firearm.operating_mechanism ?? firearm.action_type ?? "MECHANISM NOT RECORDED";
  return (
    <Link href={`/firearms/${firearm.slug}`} className="group block min-w-0">
      <HudCard index={String(index + 1).padStart(2, "0")} className="firearm-hud-card">
        <div className="firearm-card__top">
          <span className="hud-chip hud-chip--amber">{firearm.category?.name ?? "ARCHIVE RECORD"}</span>
          <span className="firearm-card__id">RL / {String(firearm.id).padStart(4, "0")}</span>
        </div>
        <div className="firearm-card__blueprint" aria-hidden="true">
          <div className="blueprint-rings"><Crosshair size={42} strokeWidth={0.8}/></div>
          <div className="blueprint-wordmark">{firearm.name.slice(0, 1).toUpperCase()}</div>
          <div className="blueprint-caption">REFERENCE PROFILE / {mechanism.toUpperCase()}</div>
          <span className="blueprint-coordinate">FIG. {String(index + 1).padStart(2, "0")}</span>
        </div>
        <div className="firearm-card__identity">
          <div>
            <p className="firearm-card__country">{country} <span>/</span> {era}</p>
            <h2>{firearm.name}</h2>
            <p className="firearm-card__maker">{firearm.manufacturer?.name ?? "Manufacturer not recorded"}</p>
          </div>
          <ArrowUpRight className="firearm-card__arrow" size={19}/>
        </div>
        <div className="firearm-card__stats">
          <StatLine label="MECHANISM" value={mechanism}/>
          <StatLine label="INTRODUCED" value={era}/>
          <StatLine label="RECORD ID" value={String(firearm.id).padStart(5, "0")}/>
        </div>
      </HudCard>
    </Link>
  );
}
