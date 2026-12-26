"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { backend } from "@/lib/backend";

const SAY: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password do not match.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "That email already has an account. Sign in instead.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters.",
  PASSWORD_TOO_LONG: "Use at most 128 characters.",
  INVALID_EMAIL: "Check the email address.",
};
const explain = (e: { code?: string; status?: number }) =>
  SAY[e.code ?? ""] ?? (e.status === 0 ? "We cannot reach the server. Check your connection." : e.status === 429 ? "Too many tries. Wait a minute." : "That did not work. Try again.");

type Mode = "new" | "in" | "forgot";
const COPY: Record<Mode, { title: string; button: string }> = {
  new: { title: "Draw your own kitchen", button: "Create my account" },
  in: { title: "Welcome back", button: "Sign in" },
  forgot: { title: "Get a new password", button: "Email me a link" },
};

export function SignIn({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<Mode>("new");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password") ?? "");
    const { auth } = backend()!;
    setBusy(true);
    setSay(null);
    const { error } =
      mode === "new" ? await auth.signUp.email({ email, password, name: email.split("@")[0] })
      : mode === "in" ? await auth.signIn.email({ email, password })
      : await auth.requestPasswordReset({ email, redirectTo: `${location.origin}/reset` });
    setBusy(false);
    if (error) return setSay({ ok: false, text: explain(error) });
    if (mode === "forgot") return setSay({ ok: true, text: "If that email has an account, a link is on its way." });
    onDone();
  };

  return (
    <form className="panel glass stack" onSubmit={submit} style={{ maxWidth: 440, width: "100%" }}>
      <h1 style={{ fontSize: "2.1rem" }}>{COPY[mode].title}</h1>
      {mode === "new" && <p>Your drawing is private to your account. It is free while we test it. <Link href="/privacy">What we keep</Link></p>}
      <label className="field">Email<input name="email" type="email" autoComplete="email" required /></label>
      {mode !== "forgot" && (
        <label className="field">Password<input name="password" type="password" minLength={8} maxLength={128} autoComplete={mode === "new" ? "new-password" : "current-password"} required /></label>
      )}
      {say && <p role="alert" className={say.ok ? "" : "error"}>{say.text}</p>}
      <button className="btn solid" disabled={busy}>{busy ? "One moment" : COPY[mode].button}</button>
      <div className="row">
        {(["new", "in", "forgot"] as Mode[]).filter((m) => m !== mode).map((m) => (
          <button key={m} type="button" className="btn quiet small" onClick={() => { setMode(m); setSay(null); }}>
            {m === "new" ? "Create an account" : m === "in" ? "Sign in" : "Forgot password"}
          </button>
        ))}
      </div>
    </form>
  );
}
