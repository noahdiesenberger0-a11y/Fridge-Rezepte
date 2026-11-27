"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/data";
import { isLocale } from "@/lib/i18n/dictionaries";
import { LOCALE_COOKIE } from "@/lib/i18n/server";
import { parseList } from "@/lib/text";
import { ALLERGENS, DIETS } from "@/lib/preferences";

export type ProfileState = { ok?: boolean; error?: boolean } | null;

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const { supabase, user } = await requireUser();

  const locale = String(formData.get("locale"));
  const diet = String(formData.get("diet"));
  const allergies = formData.getAll("allergies").map(String).filter((a) => (ALLERGENS as readonly string[]).includes(a));

  const update = {
    display_name: String(formData.get("display_name") ?? "").trim().slice(0, 60) || null,
    locale: isLocale(locale) ? locale : "de",
    diet: (DIETS as readonly string[]).includes(diet) ? diet : "omnivore",
    allergies,
    dislikes: parseList(String(formData.get("dislikes") ?? "")),
  };

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) return { error: true };

  (await cookies()).set(LOCALE_COOKIE, update.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true };
}
