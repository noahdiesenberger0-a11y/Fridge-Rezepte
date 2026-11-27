"use client";

import { useActionState, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { createHousehold, joinHousehold, leaveHousehold, type FormState } from "./actions";

type T = Dictionary["household"];

export function CreateHouseholdForm({ t, errorText }: { t: T; errorText: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createHousehold, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-semibold">{t.createTitle}</h2>
      <input className="input" name="name" placeholder={t.namePlaceholder} maxLength={60} required />
      {state?.error && <p role="alert" className="text-sm text-danger">{errorText}</p>}
      <button className="btn-primary w-full" disabled={pending}>{t.create}</button>
    </form>
  );
}

export function JoinHouseholdForm({ t, errorText }: { t: T; errorText: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinHousehold, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-semibold">{t.joinTitle}</h2>
      <input
        className="input text-center text-lg font-semibold uppercase tracking-[0.2em]"
        name="code"
        placeholder={t.codePlaceholder}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={12}
        required
      />
      {state?.error && (
        <p role="alert" className="text-sm text-danger">{state.error === "invalidCode" ? t.invalidCode : errorText}</p>
      )}
      <button className="btn-secondary w-full" disabled={pending}>{t.join}</button>
    </form>
  );
}

export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-secondary"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ text: value });
          else await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Share sheet dismissed: nothing to do.
        }
      }}
    >
      {copied ? done : label}
    </button>
  );
}

export function LeaveButton({ label, confirmText }: { label: string; confirmText: string }) {
  return (
    <form
      action={leaveHousehold}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      <button className="btn-danger w-full">{label}</button>
    </form>
  );
}
