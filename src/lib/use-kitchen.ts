"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Kitchen } from "@/engine/kitchen";
import { SAMPLE } from "@/engine/sample";
import { backend } from "./backend";

export type Save = "browser" | "saving" | "saved" | "conflict" | "offline";
export type Loaded =
  | { state: "loading" | "missing" | "unreachable" }
  | { state: "ready"; id: string | null; name: string; doc: Kitchen; past: Kitchen[] };

const SAMPLE_KEY = "same-tongs:sample";
const HISTORY = 60;

function readSample(): Kitchen {
  try {
    const kept = Kitchen.safeParse(JSON.parse(localStorage.getItem(SAMPLE_KEY) ?? "null"));
    return kept.success ? kept.data : SAMPLE;
  } catch {
    return SAMPLE;
  }
}

/** The drawing on screen. With no id it is the sample cafe, kept in this browser only. */
export function useKitchen(id: string | null) {
  const [loaded, setLoaded] = useState<Loaded>(() =>
    id ? { state: "loading" } : { state: "ready", id: null, name: "The sample cafe", doc: readSample(), past: [] },
  );
  const [save, setSave] = useState<Save>(id ? "saved" : "browser");
  const version = useRef(0);
  const dirty = useRef(false);
  const queue = useRef(Promise.resolve());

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
    if (loaded.state !== "ready" || !dirty.current) return;
    if (!loaded.id) {
      try {
        localStorage.setItem(SAMPLE_KEY, JSON.stringify(loaded.doc));
      } catch {
        // A full or blocked store only means the sample resets on the next visit.
      }
      return;
    }
    const { id: row, name, doc } = loaded;
    // Saves run one after another, so a slow one is never mistaken for another tab's edit.
    const write = async () => {
      setSave("saving");
      const { data, error } = await backend()!
        .from("kitchens").update({ name, doc }).eq("id", row).eq("version", version.current).select("version");
      if (error) return setSave("offline");
      if (!data.length) return setSave("conflict");
      version.current = data[0].version;
      setSave("saved");
    };
    const timer = setTimeout(() => (queue.current = queue.current.then(write)), 700);
    return () => clearTimeout(timer);
  }, [loaded]);

  const change = useCallback((next: (k: Kitchen) => Kitchen, remember = true) => {
    dirty.current = true;
    setLoaded((l) =>
      l.state === "ready" ? { ...l, doc: next(l.doc), past: remember ? [...l.past.slice(1 - HISTORY), l.doc] : l.past } : l,
    );
  }, []);

  const undo = useCallback(() => {
    dirty.current = true;
    setLoaded((l) => (l.state === "ready" && l.past.length ? { ...l, doc: l.past.at(-1)!, past: l.past.slice(0, -1) } : l));
  }, []);

  const rename = useCallback((name: string) => {
    dirty.current = true;
    setLoaded((l) => (l.state === "ready" ? { ...l, name } : l));
  }, []);

  return { loaded, save, change, undo, rename };
}
