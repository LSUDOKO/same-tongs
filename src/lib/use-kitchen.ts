"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Kitchen } from "@/engine/kitchen";
import { SAMPLE } from "@/engine/sample";
import { STARTS, type Start } from "@/engine/starts";
import { backend } from "./backend";
import { same } from "./same";

export type Save = "browser" | "saving" | "saved" | "conflict" | "offline";
export type Loaded =
  | { state: "loading" | "missing" | "unreachable" }
  | Ready;
type Ready = { state: "ready"; id: string | null; name: string; doc: Kitchen; past: Kitchen[] };

/** Kitchens that live in this browser: the sample cafe, or one the visitor started without an account. */
export type Local = "sample" | Start;
const key = (which: Local) => `same-tongs:${which}`;
export const baseOf = (which: Local) => (which === "sample" ? { name: "The sample cafe", doc: SAMPLE } : STARTS[which]);
const HISTORY = 60;

/** A kitchen as this visitor left it, or null when they never changed it. */
export function readKept(which: Local): { name: string; doc: Kitchen } | null {
  try {
    const kept = JSON.parse(localStorage.getItem(key(which)) ?? "null");
    // Browsers that saved the sample before kitchens had names hold the bare drawing.
    const doc = Kitchen.safeParse(kept?.doc ?? kept);
    if (!doc.success) return null;
    return { name: typeof kept.name === "string" && kept.name.trim() ? kept.name.slice(0, 60) : baseOf(which).name, doc: doc.data };
  } catch {
    return null;
  }
}

/** The drawing on screen. With no id it is one kept in this browser only. */
export function useKitchen(id: string | null, which: Local = "sample") {
  const [loaded, setLoaded] = useState<Loaded>(() =>
    id ? { state: "loading" } : { state: "ready", id: null, ...(readKept(which) ?? baseOf(which)), past: [] },
  );
  const [save, setSave] = useState<Save>(id ? "saved" : "browser");
  const version = useRef(0);
  const dirty = useRef(false);
  const queue = useRef(Promise.resolve());
  const latest = useRef(loaded);
  /** The write that has not landed yet, and what the last failed one tried to store. */
  const pending = useRef<(() => Promise<void>) | null>(null);
  const tried = useRef<{ name: string; doc: Kitchen } | null>(null);

  useEffect(() => {
    if (!id) return;
    let live = true;
    const db = backend();
    (async () => {
      const answer = db && (await db.from("kitchens").select("id, name, doc, version").eq("id", id).maybeSingle());
      if (!live) return;
      if (!answer || (answer.error && !answer.data)) return setLoaded({ state: "unreachable" });
      const doc = Kitchen.safeParse(answer.data?.doc);
      if (!answer.data || !doc.success) return setLoaded({ state: "missing" });
      version.current = answer.data.version;
      setLoaded({ state: "ready", id, name: answer.data.name, doc: doc.data, past: [] });
    })();
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    latest.current = loaded;
    if (loaded.state !== "ready" || !dirty.current) return;
    if (!loaded.id) {
      try {
        localStorage.setItem(key(which), JSON.stringify({ name: loaded.name, doc: loaded.doc }));
      } catch {
        // A full or blocked store only means the drawing resets on the next visit.
      }
      return;
    }
    const { id: row, name, doc } = loaded;
    // Saves run one after another, so a slow one is never mistaken for another tab's edit.
    const write = async (): Promise<void> => {
      pending.current = null;
      const later = () => {
        tried.current = { name, doc };
        if (latest.current === loaded) pending.current = write;
        setSave("offline");
        // Keep trying this version until it lands or a newer edit takes over.
        retry = setTimeout(() => latest.current === loaded && (queue.current = queue.current.then(write)), 8000);
      };
      const { data, error } = await backend()!
        .from("kitchens").update({ name, doc }).eq("id", row).eq("version", version.current).select("version");
      if (error) return later();
      if (!data.length) {
        // An answer can get lost after the write landed. Then the newer version is our own.
        const { data: stored, error: lost } = await backend()!.from("kitchens").select("name, doc, version").eq("id", row).maybeSingle();
        if (lost) return later();
        const ours = stored && [{ name, doc }, tried.current].some((e) => e && same(e, { name: stored.name, doc: stored.doc }));
        if (!ours || stored.version === version.current) return setSave("conflict");
        version.current = stored.version;
        return write();
      }
      version.current = data[0].version;
      if (latest.current === loaded) setSave("saved");
    };
    let retry: ReturnType<typeof setTimeout>;
    pending.current = write;
    const timer = setTimeout(() => (queue.current = queue.current.then(write)), 700);
    return () => {
      clearTimeout(timer);
      clearTimeout(retry);
    };
  }, [loaded, which]);

  // Going to another page of the app stores the last edit at once instead of dropping it.
  useEffect(() => () => {
    const write = pending.current;
    if (write) queue.current = queue.current.then(write);
  }, []);

  // Leaving with an edit that is not stored yet asks first, instead of losing it quietly.
  useEffect(() => {
    if (save === "saved" || save === "browser") return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [save]);

  const [refused, setRefused] = useState(false);
  /** The one way in for every edit. A drawing that could not be stored or opened again is refused. */
  const put = useCallback((next: (l: Ready) => Ready) => {
    const now = latest.current;
    if (now.state !== "ready") return false;
    const then = next(now);
    if (then === now) return false;
    const fits = Kitchen.safeParse(then.doc).success;
    setRefused(!fits);
    if (!fits) return false;
    dirty.current = true;
    if (id) setSave((s) => (s === "conflict" ? s : "saving"));
    latest.current = then;
    setLoaded(then);
    return true;
  }, [id]);

  const change = useCallback((next: (k: Kitchen) => Kitchen, remember = true) =>
    put((l) => ({ ...l, doc: next(l.doc), past: remember ? [...l.past.slice(1 - HISTORY), l.doc] : l.past })), [put]);
  const undo = useCallback(() => void put((l) => (l.past.length ? { ...l, doc: l.past.at(-1)!, past: l.past.slice(0, -1) } : l)), [put]);
  const rename = useCallback((name: string) => void put((l) => ({ ...l, name })), [put]);

  return { loaded, save, refused, change, undo, rename };
}
