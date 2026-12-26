"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Brand } from "@/components/Logo";
import { backend } from "@/lib/backend";

export function Reset() {
  const [say, setSay] = useState("");
  const [done, setDone] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const newPassword = String(new FormData(e.currentTarget).get("password"));
    const token = new URLSearchParams(location.search).get("token") ?? "";
    const db = backend();
    if (!db) return setSay("We cannot reach the server.");
    const { error } = await db.auth.resetPassword({ token, newPassword });
    if (error) return setSay("That link has expired or was already used. Ask for a new one.");
    setDone(true);
  };
  return (
    <main className="lights" style={{ display: "grid", placeItems: "center", padding: 24 }}>
      <form className="panel glass stack" onSubmit={submit} style={{ width: "min(100%, 420px)" }}>
        <Brand />
        <h1 style={{ fontSize: "2rem" }}>{done ? "Password changed" : "Choose a new password"}</h1>
        {done ? <Link className="btn solid" href="/mine">Sign in</Link> : (
          <>
            <label className="field">New password<input name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required /></label>
            {say && <p role="alert" className="error">{say}</p>}
            <button className="btn solid">Save it</button>
          </>
        )}
      </form>
    </main>
  );
}
