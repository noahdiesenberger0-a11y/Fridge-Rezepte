"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { ALLERGENS, DIETS } from "@/lib/preferences";
import { saveProfile, type ProfileState } from "./actions";

type Props = {
  t: Dictionary["profile"];
  common: Dictionary["common"];
  nameLabel: string;
  profile: { display_name: string; locale: string; diet: string; allergies: string[]; dislikes: string };
};

export function ProfileForm({ t, common, nameLabel, profile }: Props) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, null);

  return (
    <form action={action} className="space-y-4">
      <section className="card space-y-4">
        <div>
          <label className="label" htmlFor="display_name">{nameLabel}</label>
          <input className="input" id="display_name" name="display_name" defaultValue={profile.display_name} maxLength={60} />
        </div>
        <fieldset>
          <legend className="label">{t.language}</legend>
          <div className="grid grid-cols-2 gap-2">
            {[["de", "Deutsch"], ["en", "English"]].map(([value, label]) => (
              <Chip key={value} type="radio" name="locale" value={value} defaultChecked={profile.locale === value} label={label} />
            ))}
          </div>
        </fieldset>
      </section>

      <section className="card space-y-4">
        <fieldset>
          <legend className="label">{t.diet}</legend>
          <div className="grid grid-cols-3 gap-2">
            {DIETS.map((d) => (
              <Chip key={d} type="radio" name="diet" value={d} defaultChecked={profile.diet === d} label={t.diets[d]} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">{t.allergies}</legend>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => (
              <Chip key={a} type="checkbox" name="allergies" value={a} defaultChecked={profile.allergies.includes(a)} label={t.allergyOptions[a]} />
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="dislikes">{t.dislikes}</label>
          <input className="input" id="dislikes" name="dislikes" defaultValue={profile.dislikes} placeholder={t.dislikesPlaceholder} />
        </div>
      </section>

      <button className="btn-primary w-full" disabled={pending}>
        {state?.ok && !pending ? `✓ ${common.saved}` : common.save}
      </button>
      {state?.error && <p role="alert" className="text-sm text-danger">{common.error}</p>}
    </form>
  );
}

function Chip(props: { type: "radio" | "checkbox"; name: string; value: string; defaultChecked: boolean; label: string }) {
  return (
    <label className="cursor-pointer">
      <input className="peer sr-only" type={props.type} name={props.name} value={props.value} defaultChecked={props.defaultChecked} />
      <span className="flex min-h-11 items-center justify-center rounded-xl border border-border px-3 text-center text-sm font-medium text-muted transition peer-checked:border-accent peer-checked:bg-accent/10 peer-checked:text-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40">
        {props.label}
      </span>
    </label>
  );
}
