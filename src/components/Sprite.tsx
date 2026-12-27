import type { CSSProperties } from "react";

/** A picture that can sit under a blacklight. The powder is painted inside the picture's own outline. */
export function Sprite({ art, initials = "", delay = 0 }: { art: string | null; initials?: string; delay?: number }) {
  if (!art) return <span className="sprite"><span className="blank">{initials}</span></span>;
  return (
    <span className="sprite" style={{ "--art": `url(${art})`, "--delay": `${delay}s` } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small, already-sized WebP; the image optimizer would cost compute for nothing */}
      <img src={art} alt="" draggable={false} loading="lazy" />
      <i className="uv" />
      <i className="powder" />
    </span>
  );
}
