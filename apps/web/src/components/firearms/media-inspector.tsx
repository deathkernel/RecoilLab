"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

export type InspectorMedia = {
  id: number;
  title: string;
  asset_url: string;
  alt_text?: string | null;
  creator?: string | null;
  rights_holder?: string | null;
  license_name?: string | null;
  source_url?: string | null;
  attribution?: string | null;
};

const PRIMARY_LIMIT = 6;

export function MediaInspector({ media }: { media: InspectorMedia[] }) {
  const uniqueMedia = useMemo(() => {
    const seen = new Set<string>();
    return media.filter((item) => {
      const key = item.asset_url.trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [media]);

  const primaryMedia = uniqueMedia.slice(0, PRIMARY_LIMIT);
  const archiveMedia = uniqueMedia.slice(PRIMARY_LIMIT);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeMedia = activeIndex === null ? null : uniqueMedia[activeIndex];

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((current) => current === null ? null : (current + 1) % uniqueMedia.length);
      if (event.key === "ArrowLeft") setActiveIndex((current) => current === null ? null : (current - 1 + uniqueMedia.length) % uniqueMedia.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, uniqueMedia.length]);

  if (!uniqueMedia.length) return null;

  const renderTile = (item: InspectorMedia, index: number, compact = false) => (
    <button
      key={item.id}
      type="button"
      className={compact ? "media-inspector__archive-tile" : `media-inspector__tile media-inspector__tile--${index % 6}`}
      onClick={() => setActiveIndex(index)}
      aria-label={`Inspect image: ${item.title}`}
    >
      <span className="media-inspector__image-wrap">
        <Image src={item.asset_url} alt={item.alt_text || item.title} width={1200} height={900} unoptimized loading="lazy" />
        <span className="media-inspector__open"><Maximize2 size={14} /> INSPECT</span>
      </span>
      <span className="media-inspector__caption">
        <strong>{item.title}</strong>
        <small>{item.attribution || item.creator || item.rights_holder || "Creator not recorded"}{item.license_name ? ` · ${item.license_name}` : ""}</small>
      </span>
    </button>
  );

  return (
    <>
      <section className="media-inspector" aria-label="Photograph inspector">
        <div className="media-inspector__heading">
          <div>
            <p className="hud-label">VISUAL RECORD / SELECTED VIEW</p>
            <h2 className="editorial-serif">Photographs & records</h2>
          </div>
          <span className="telemetry">{uniqueMedia.length} UNIQUE IMAGES</span>
        </div>

        <div className="media-inspector__grid">
          {primaryMedia.map((item) => renderTile(item, uniqueMedia.findIndex((entry) => entry.id === item.id)))}
        </div>

        {archiveMedia.length > 0 ? (
          <details className="media-inspector__archive">
            <summary>
              <span>VIEW FULL ARCHIVE</span>
              <span>{archiveMedia.length} ADDITIONAL IMAGES</span>
            </summary>
            <div className="media-inspector__archive-grid">
              {archiveMedia.map((item) => renderTile(item, uniqueMedia.findIndex((entry) => entry.id === item.id), true))}
            </div>
          </details>
        ) : null}
      </section>

      {activeMedia && activeIndex !== null ? (
        <div className="media-inspector__lightbox" role="dialog" aria-modal="true" aria-label="Image inspector" onClick={() => setActiveIndex(null)}>
          <div className="media-inspector__dialog" onClick={(event) => event.stopPropagation()}>
            <div className="media-inspector__dialog-header">
              <div>
                <p className="hud-label">ARCHIVE IMAGE / {String(activeIndex + 1).padStart(2, "0")} OF {String(uniqueMedia.length).padStart(2, "0")}</p>
                <h3>{activeMedia.title}</h3>
              </div>
              <button type="button" onClick={() => setActiveIndex(null)} aria-label="Close image inspector"><X size={20} /></button>
            </div>
            <div className="media-inspector__stage">
              <Image src={activeMedia.asset_url} alt={activeMedia.alt_text || activeMedia.title} width={1800} height={1200} unoptimized priority />
            </div>
            <div className="media-inspector__dialog-footer">
              <span>{activeMedia.attribution || activeMedia.creator || activeMedia.rights_holder || "Creator not recorded"}{activeMedia.license_name ? ` · ${activeMedia.license_name}` : ""}</span>
              <div>
                <button type="button" onClick={() => setActiveIndex((activeIndex - 1 + uniqueMedia.length) % uniqueMedia.length)} aria-label="Previous image"><ChevronLeft size={18} /></button>
                <button type="button" onClick={() => setActiveIndex((activeIndex + 1) % uniqueMedia.length)} aria-label="Next image"><ChevronRight size={18} /></button>
              </div>
            </div>
            {activeMedia.source_url ? <a className="media-inspector__source" href={activeMedia.source_url} target="_blank" rel="noreferrer">OPEN ORIGINAL SOURCE</a> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
