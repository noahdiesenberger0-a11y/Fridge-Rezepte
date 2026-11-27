"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { UNITS } from "@/lib/units";
import { addItem, type AddState } from "./actions";

type Props = {
  t: Dictionary["fridge"];
  units: Dictionary["units"];
  common: Dictionary["common"];
  suggestions: string[];
};

export function AddItemForm({ t, units, common, suggestions }: Props) {
  const [state, action, pending] = useActionState<AddState, FormData>(addItem, null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // After a successful add, clear the form and get ready for the next item.
  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      nameRef.current?.focus();
    }
  }, [state?.ok]);

  return (
    <form ref={formRef} action={action} className="card space-y-3">
      <h2 className="font-semibold">{t.addTitle}</h2>
      <div>
        <label className="label" htmlFor="name">{t.name}</label>
        <input
          ref={nameRef}
          className="input"
          id="name"
          name="name"
          list="ingredient-suggestions"
          placeholder={t.namePlaceholder}
          autoComplete="off"
          maxLength={80}
          required
        />
        <datalist id="ingredient-suggestions">
          {suggestions.map((s) => (<option key={s} value={s} />))}
        </datalist>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div>
          <label className="label" htmlFor="quantity">{t.quantity}</label>
          <input className="input" id="quantity" name="quantity" inputMode="decimal" placeholder="1" />
        </div>
        <div>
          <label className="label" htmlFor="unit">{t.unit}</label>
          <select className="input" id="unit" name="unit" defaultValue="pcs">
            {UNITS.map((u) => (<option key={u} value={u}>{units[u]}</option>))}
          </select>
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-danger">{common.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{common.add}</button>
    </form>
  );
}
