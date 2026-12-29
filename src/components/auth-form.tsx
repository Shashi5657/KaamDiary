"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Logo } from "./logo";
import { Button, ErrorNote, IconButton } from "./ui";

const TEXT = {
  "sign-in": { title: "Sign in", button: "Sign in", ask: "New here?", other: "Create an account", href: "/sign-up" },
  "sign-up": { title: "Create your account", button: "Create account", ask: "Already have an account?", other: "Sign in", href: "/sign-in" },
};

function explain(error: { status: number; message?: string }) {
  if (error.status === 429) return "Too many tries. Wait a few seconds, then try again.";
  if (error.status === 403) return "Open KaamDiary at its usual address and try again.";
  if (error.status >= 500 || !error.message) return "The server had a problem. Please try again.";
  return error.message;
}

export function AuthForm({ mode }: { mode: keyof typeof TEXT }) {
  const text = TEXT[mode];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const { error: failed } =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name: email.split("@")[0] });
      if (!failed) return window.location.assign("/"); // a full load, so nothing from another account stays in memory
      setError(explain(failed));
    } catch {
      setError("KaamDiary can't be reached. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-cover px-4 py-10">
      <div className="text-center text-cover-ink">
        <Logo size={40} className="text-white" />
        <p className="mt-2 text-[15px] text-cover-soft">Notes, to-dos and questions for each project.</p>
      </div>
      {/* method="post" keeps the password out of the address bar if someone submits before the page is ready. */}
      <form
        method="post"
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-sheet p-6 shadow-xl"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void submit();
        }}
      >
        <h1 className="text-xl font-semibold">{text.title}</h1>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Email
          <input
            type="email"
            name="email"
            required
            autoFocus
            autoComplete="email"
            className="field font-normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <div className="flex flex-col gap-1.5 text-sm font-medium">
          <label htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              type={shown ? "text" : "password"}
              name="password"
              required
              minLength={mode === "sign-up" ? 8 : undefined}
              maxLength={128}
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
              aria-describedby={mode === "sign-up" ? "password-help" : undefined}
              className="field pr-12 font-normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <IconButton
              label={shown ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-1 -translate-y-1/2"
              onClick={() => setShown(!shown)}
            >
              {shown ? <EyeOff size={18} /> : <Eye size={18} />}
            </IconButton>
          </div>
          {mode === "sign-up" && (
            <p id="password-help" className="font-normal text-soft">
              At least 8 characters.
            </p>
          )}
        </div>
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "One moment…" : text.button}
        </Button>
        <p className="text-center text-sm text-soft">
          {text.ask}{" "}
          <Link href={text.href} className="font-semibold text-jamun underline underline-offset-2">
            {text.other}
          </Link>
        </p>
      </form>
    </main>
  );
}
