"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, requireHousehold } from "@/lib/data";
import { generateInviteCode, normalizeInviteCode } from "@/lib/invite";

export type FormState = { error?: "invalidCode" | "generic" } | null;

export async function createHousehold(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { error: "generic" };
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("create_household", { p_name: name });
  if (error) return { error: "generic" };
  redirect("/fridge");
}

export async function joinHousehold(_prev: FormState, formData: FormData): Promise<FormState> {
  const code = normalizeInviteCode(String(formData.get("code") ?? ""));
  if (code.length < 6) return { error: "invalidCode" };
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("join_household", { p_code: code });
  if (error) return { error: error.message.includes("invalid invite") ? "invalidCode" : "generic" };
  redirect("/fridge");
}

export async function createInvite() {
  const { supabase, user } = await requireUser();
  const household = await requireHousehold();
  // Retry on the very unlikely event of a code collision.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabase.from("household_invites").insert({
      code: generateInviteCode(),
      household_id: household.id,
      created_by: user.id,
    });
    if (!error) break;
  }
  revalidatePath("/household");
}

export async function leaveHousehold() {
  const { supabase } = await requireUser();
  await supabase.rpc("leave_household");
  redirect("/household");
}
