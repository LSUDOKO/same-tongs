import type { CSSProperties } from "react";

/** Phones get a smaller copy of the picture. The outline for the powder uses the same file as the picture. */
const small = (art: string) => art.replace("/art/", "/art/s/");

/** A picture that can sit under a blacklight. The powder is painted inside the picture's own outline. */
export function Sprite({ art, initials = "", delay = 0 }: { art: string | null; initials?: string; delay?: number }) {
  if (!art) return <span className="sprite"><span className="blank">{initials}</span></span>;
  return (
    <span className="sprite" style={{ "--art": `url(${art})`, "--art-s": `url(${small(art)})`, "--delay": `${delay}s` } as CSSProperties}>
      {/* Small, already-sized WebP: the image optimizer would cost compute for nothing. `loading` comes before `src`, or React fetches the big one before it sees <picture>. */}
      <picture><source media="(max-width: 600px)" srcSet={small(art)} /><img loading="lazy" src={art} alt="" draggable={false} /></picture>
      <i className="uv" />
      <i className="powder" />
    </span>
  );
}
