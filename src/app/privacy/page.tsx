import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Logo";

export const metadata: Metadata = { title: "What we keep", description: "What Same Tongs stores and who can see it." };

const ANSWERS: [string, string][] = [
  ["Without an account", "Nothing leaves your browser. Changes to the sample cafe, and a kitchen you draw without an account, are kept on your device only."],
  ["With an account", "We keep your email address, a name made from the part before its @, a scrambled form of your password, your kitchens, the cards you confirmed with the first name you typed, and your blacklight checks."],
  ["Who can see a kitchen", "Only the account that drew it. The database enforces this, not the page."],
  ["Who can see a shared card", "Anyone who has its private link. They see the card and the kitchen's name, never the drawing. Stop sharing and the link stops working."],
  ["Guests", "Never type a guest's name or allergy here. The app does not need it and has no place for it."],
  ["Removing things", "Deleting a kitchen deletes its cards and checks for good. You can save the drawing as a file first. The app cannot delete a whole account yet. Ask on the source code page, without writing your email address there, and we will arrange it."],
  ["Tracking", "There are no adverts, no analytics and no third-party scripts. One cookie or token keeps you signed in. The hosting and sign-in services may keep technical logs, such as an internet address and the type of browser."],
];

export default function Page() {
  return (
    <div className="lights">
      <header className="bar glass"><Brand /><Link className="btn quiet small" href="/kitchen">Sample cafe</Link></header>
      <main className="stack" style={{ width: "min(100% - 32px, 720px)", margin: "clamp(24px, 6vw, 72px) auto 80px", gap: 26 }}>
        <h1 style={{ fontSize: "clamp(2.2rem, 6vw, 3.6rem)" }}>What we keep</h1>
        {ANSWERS.map(([q, a]) => <section key={q} className="stack" style={{ gap: 6 }}><h2 style={{ fontSize: "1.3rem" }}>{q}</h2><p>{a}</p></section>)}
      </main>
    </div>
  );
}
