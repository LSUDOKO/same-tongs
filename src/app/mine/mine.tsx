"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Brand } from "@/components/Logo";
import { SignIn } from "@/components/SignIn";
import type { Kitchen } from "@/engine/kitchen";
import { SAMPLE } from "@/engine/sample";
import { STARTER, STARTS, type Start } from "@/engine/starts";
import { backend } from "@/lib/backend";
import { readKept } from "@/lib/use-kitchen";
import { useSession } from "@/lib/use-session";

type Row = { id: string; name: string; updated_at: string; revision: number; cards: { confirmed_at: string; revision: number }[] };

export function Mine() {
  const router = useRouter();
  const { session, refresh } = useSession();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [say, setSay] = useState("");
  const signedIn = session.state === "in";
  // Kitchens this visitor drew before they had an account. Read only after the sign-in check, so never on the server.
  const kept = session.state !== "checking" ? (Object.keys(STARTS) as Start[]).flatMap((s) => { const k = readKept(s); return k ? [{ start: s, ...k }] : []; }) : [];

  const load = useCallback(async () => {
    const { data, error } = await backend()!
      .from("kitchens").select("id, name, updated_at, revision, cards(confirmed_at, revision)").order("updated_at", { ascending: false });
    if (error) setSay("We could not load your kitchens. Reload to try again.");
    else setRows(data as unknown as Row[]);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() sets state only after the request returns
    if (signedIn) void load();
  }, [signedIn, load]);

  const create = async (name: string, doc: Kitchen) => {
    const { data, error } = await backend()!.from("kitchens").insert({ name, doc }).select("id").single();
    if (error) return setSay(rows && rows.length >= 20 ? "One account holds 20 kitchens. Delete one first." : "That did not save. Try again.");
    router.push(`/kitchen?id=${data.id}`);
  };
  const duplicate = async (row: Row) => {
    const { data, error } = await backend()!.from("kitchens").select("doc").eq("id", row.id).single();
    if (error) return setSay("That did not work. Try again.");
    await create(`Copy of ${row.name}`.slice(0, 60), data.doc as Kitchen);
  };
  const remove = async (row: Row) => {
    if (!confirm(`Delete ${row.name}? Its cards and checks go with it. This cannot be undone.`)) return;
    const { error } = await backend()!.from("kitchens").delete().eq("id", row.id);
    if (error) return setSay("That did not work. Try again.");
    setRows((r) => r && r.filter((e) => e.id !== row.id));
  };

  return (
    <div className="lights">
      <header className="bar glass">
        <Brand />
        <div className="row">
          <Link className="btn quiet small" href="/kitchen">Sample cafe</Link>
          {signedIn && <button type="button" className="btn quiet small" onClick={async () => { await backend()!.auth.signOut(); setRows(null); refresh(); }}>Sign out</button>}
        </div>
      </header>
      <main style={{ width: "min(100% - 24px, 1000px)", margin: "clamp(24px, 6vw, 72px) auto 80px", display: "grid", gap: 24, justifyItems: signedIn ? "stretch" : "center" }}>
        {session.state === "checking" && <p role="status">Checking sign-in</p>}
        {session.state === "unreachable" && (
          <div className="panel glass stack" style={{ maxWidth: 480 }}>
            <h1 style={{ fontSize: "2rem" }}>We cannot reach accounts right now</h1>
            <p>You can still draw a kitchen without one. It stays in this browser.</p>
            <Link className="btn solid" href="/start">Draw a kitchen without an account</Link>
          </div>
        )}
        {session.state === "out" && (
          <div className="row" style={{ justifyContent: "center", gap: 40, alignItems: "end" }}>
            <div className="stack" style={{ maxWidth: 440 }}>
              {kept.length > 0 && <p className="notice">{kept.map((k) => k.name).join(" and ")} stays in this browser. Once you are in, you can copy it to your account.</p>}
              <SignIn onDone={refresh} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized */}
            <img className="hide-small" src="/art/meera.webp" alt="" width={230} height={506} />
          </div>
        )}
        {signedIn && (
          <>
            <div className="row spread-apart">
              <h1 style={{ fontSize: "clamp(2.2rem, 5vw, 3.4rem)" }}>My kitchens</h1>
              <div className="row">
                <button type="button" className="btn solid" onClick={() => create("My kitchen", STARTER)}>Draw a new kitchen</button>
                <button type="button" className="btn quiet" onClick={() => create("Copy of the sample cafe", readKept("sample")?.doc ?? SAMPLE)}>Copy the sample</button>
              </div>
            </div>
            {kept.map((k) => (
              <div key={k.start} className="notice row spread-apart">
                <p>You drew <b>{k.name}</b> in this browser.</p>
                <button type="button" className="btn ink small" onClick={() => create(k.name, k.doc)}>Copy {k.name} to my account</button>
              </div>
            ))}
            {say && <p role="alert" className="error">{say}</p>}
            {rows === null && !say && <p role="status">Fetching your kitchens</p>}
            {rows?.length === 0 && <p className="panel glass">Nothing here yet. Start with the tools on your bench, then add the dishes that share them.</p>}
            <ul className="list">
              {rows?.map((r) => {
                const card = [...r.cards].sort((a, b) => b.confirmed_at.localeCompare(a.confirmed_at))[0];
                return (
                  <li key={r.id} className="panel glass row spread-apart">
                    <div>
                      <h2 style={{ fontSize: "1.4rem" }}><Link href={`/kitchen?id=${r.id}`}>{r.name}</Link></h2>
                      <p className="fine">{!card ? "No card confirmed yet" : card.revision === r.revision ? "Card is up to date" : "Card is out of date"}</p>
                    </div>
                    <div className="row">
                      <Link className="btn ink small" href={`/kitchen?id=${r.id}`} aria-label={`Open ${r.name}`}>Open</Link>
                      <button type="button" className="btn quiet small" onClick={() => duplicate(r)} aria-label={`Copy ${r.name}`}>Copy</button>
                      <button type="button" className="btn quiet small" onClick={() => remove(r)} aria-label={`Delete ${r.name}`}>Delete</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
