import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Profile = {
  id: string;
  display_name: string | null;
  locale: "de" | "en";
  diet: "omnivore" | "vegetarian" | "vegan";
  allergies: string[];
  dislikes: string[];
};

export type Household = { id: string; name: string; role: "owner" | "member" };

export type PantryItem = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  brand: string | null;
  image_url: string | null;
  source: "manual" | "barcode" | "photo";
  created_at: string;
};

/** The signed-in user, or a redirect to /login. Cached per request. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, locale, diet, allergies, dislikes")
    .eq("id", user.id)
    .maybeSingle();
  return data as Profile | null;
});

export const getHousehold = cache(async (): Promise<Household | null> => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("household_members")
    .select("role, households (id, name)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data?.households) return null;
  const h = data.households as unknown as { id: string; name: string };
  return { id: h.id, name: h.name, role: data.role as Household["role"] };
});

/** Household of the user, or a redirect to the household setup page. */
export async function requireHousehold() {
  const household = await getHousehold();
  if (!household) redirect("/household");
  return household;
}
