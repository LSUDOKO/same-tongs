import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Logo";
import { STARTS, type Start } from "@/engine/starts";

export const metadata: Metadata = {
  title: "Draw your kitchen",
  description: "Start from a made-up sandwich bar or food truck, or from an empty bench. No account needed.",
};

const CARDS: { start: Start; title: string; art: string[]; go: string }[] = [
  { start: "sandwich", title: "Sandwich bar", art: ["t-board", "wrap", "t-pan"], go: "Start from the sandwich bar" },
  { start: "truck", title: "Food truck", art: ["t-tongs", "chips", "t-grill"], go: "Start from the food truck" },
  { start: "empty", title: "An empty bench", art: ["t-knife", "t-tray", "t-cloth"], go: "Start from an empty bench" },
];

export default function Page() {
  return (
    <div className="lights">
      <header className="bar glass">
        <Brand />
        <nav className="row" aria-label="Account"><Link className="btn quiet small hide-small" href="/kitchen">Sample cafe</Link><Link className="btn quiet small" href="/mine">Sign in</Link></nav>
      </header>
      <main className="starts">
        <div className="stack" style={{ maxWidth: 640 }}>
          <h1 style={{ fontSize: "clamp(2.2rem, 6vw, 3.6rem)" }}>Which kitchen is most like yours?</h1>
          <p>Open one, press an allergen, and see where it goes. Then change the tools and dishes until the kitchen is yours. No account needed.</p>
        </div>
        <ul className="start-cards">
          {CARDS.map(({ start, title, art, go }) => {
            const { doc, about } = STARTS[start];
            const dishes = doc.jobs.filter((j) => j.phase === "dish").length;
            return (
              <li key={start} className="panel glass stack">
                {/* eslint-disable-next-line @next/next/no-img-element -- already sized */}
                <div className="start-art" aria-hidden="true">{art.map((a) => <img key={a} src={`/art/s/${a}.webp`} alt="" width={96} height={96} loading="lazy" />)}</div>
                <h2 style={{ fontSize: "1.5rem" }}>{title}</h2>
                <p>{about}</p>
                <p className="fine">{dishes ? `Made-up example: ${doc.items.length} tools, ${dishes} dishes.` : `${doc.items.length} tools, ready to move or delete.`}</p>
                <Link className={`btn ${dishes ? "solid" : "quiet"}`} href={`/kitchen?start=${start}`}>{go}</Link>
              </li>
            );
          })}
        </ul>
        <p className="fine">Your drawing stays in this browser, so opening the same one again brings your changes back. An account keeps it on every device and lets you share cards.</p>
      </main>
    </div>
  );
}
