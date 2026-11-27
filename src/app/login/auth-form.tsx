"use client";

import { useActionState, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { login, signup, type AuthState } from "./actions";

export function AuthForm({ t, errorText }: { t: Dictionary["auth"]; errorText: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(login, null);
  const [signupState, signupAction, signupPending] = useActionState<AuthState, FormData>(signup, null);

  const isSignup = mode === "signup";
  const state = isSignup ? signupState : loginState;
  const pending = isSignup ? signupPending : loginPending;

  if (isSignup && signupState?.info === "checkEmail") {
    return <p className="card text-center">{t.checkEmail}</p>;
  }

  return (
    <form action={isSignup ? signupAction : loginAction} className="card space-y-4">
      <h2 className="text-xl font-semibold">{isSignup ? t.signupTitle : t.loginTitle}</h2>

      {isSignup && (
        <div>
          <label className="label" htmlFor="display_name">{t.displayName}</label>
          <input className="input" id="display_name" name="display_name" autoComplete="given-name" maxLength={60} required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">{t.email}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.password}</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          minLength={isSignup ? 8 : undefined}
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
        />
        {isSignup && <p className="mt-1 text-xs text-muted">{t.passwordHint}</p>}
      </div>

      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error === "invalid" ? t.invalidCredentials : state.message ?? errorText}
        </p>
      )}

      <button className="btn-primary w-full" disabled={pending}>
        {isSignup ? t.signup : t.login}
      </button>
      <button
        type="button"
        className="w-full text-center text-sm font-medium text-accent"
        onClick={() => setMode(isSignup ? "login" : "signup")}
      >
        {isSignup ? t.toLogin : t.toSignup}
      </button>
    </form>
  );
}
