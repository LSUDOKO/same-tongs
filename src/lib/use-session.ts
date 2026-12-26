"use client";

import { useCallback, useEffect, useState } from "react";
import { backend } from "./backend";

export type Session = { state: "checking" | "out" | "unreachable" } | { state: "in"; email: string };

export function useSession() {
  const [session, setSession] = useState<Session>({ state: "checking" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    (async () => {
      const db = backend();
      if (!db) return setSession({ state: "unreachable" });
      const { data, error } = await db.auth.getSession();
      if (!live) return;
      const user = data?.session?.user;
      setSession(user ? { state: "in", email: user.email ?? "" } : error?.status === 0 ? { state: "unreachable" } : { state: "out" });
    })();
    return () => { live = false; };
  }, [tick]);
  return { session, refresh: useCallback(() => setTick((t) => t + 1), []) };
}
