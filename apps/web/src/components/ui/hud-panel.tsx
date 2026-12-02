import type { HTMLAttributes, ReactNode } from "react";

type HudPanelProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  code?: string;
  tone?: "default" | "amber" | "cyan" | "danger";
};

export function HudPanel({
  children, eyebrow, title, code, tone = "default", className = "", ...props
}: HudPanelProps) {
  return (
    <section className={`hud-panel hud-panel--${tone} ${className}`} {...props}>
      {(eyebrow || title || code) && (
        <header className="hud-panel__header">
          <div className="min-w-0">
            {eyebrow ? <p className="hud-label">{eyebrow}</p> : null}
            {title ? <h2 className="hud-panel__title">{title}</h2> : null}
          </div>
          {code ? <span className="hud-coordinate">{code}</span> : null}
        </header>
      )}
      <div className="hud-panel__content">{children}</div>
      <span aria-hidden="true" className="hud-crosshair hud-crosshair--tl" />
      <span aria-hidden="true" className="hud-crosshair hud-crosshair--br" />
    </section>
  );
}

type HudCardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  index?: string;
  className?: string;
};

export function HudCard({ children, index, className = "", ...props }: HudCardProps) {
  return (
    <article className={`hud-card ${className}`} {...props}>
      {index ? <span className="hud-card__index">{index}</span> : null}
      {children}
      <span aria-hidden="true" className="hud-card__corner hud-card__corner--tl" />
      <span aria-hidden="true" className="hud-card__corner hud-card__corner--br" />
    </article>
  );
}
