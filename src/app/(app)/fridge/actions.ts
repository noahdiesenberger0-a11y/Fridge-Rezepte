"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHousehold, requireUser } from "@/lib/data";
import { isUnit } from "@/lib/units";
import { isValidBarcode } from "@/lib/openfoodfacts";
import { findIngredient } from "@/lib/ingredients";

export type AddState = { ok?: number; error?: boolean } | null;

function parseAmount(raw: FormDataEntryValue | null) {
  const value = Number(String(raw ?? "").replace(",", "."));
  return Number.isFinite(value) && value > 0 ? Math.round(value * 1000) / 1000 : null;
}

export async function addItem(prev: AddState, formData: FormData): Promise<AddState> {
  const { supabase, user } = await requireUser();
  const household = await requireHousehold();

  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (!name) return { error: true };
  const unit = String(formData.get("unit") ?? "");
  const barcode = String(formData.get("barcode") ?? "");
  const imageUrl = String(formData.get("image_url") ?? "");

  const { data: catalog } = await supabase.from("ingredients").select("id, name_de, name_en");
  const ingredient = findIngredient(name, catalog ?? []);

  const { error } = await supabase.from("pantry_items").insert({
    household_id: household.id,
    ingredient_id: ingredient?.id ?? null,
    name,
    quantity: parseAmount(formData.get("quantity")),
    unit: isUnit(unit) ? unit : null,
    barcode: isValidBarcode(barcode) ? barcode : null,
    brand: String(formData.get("brand") ?? "").trim().slice(0, 80) || null,
    image_url: imageUrl.startsWith("https://images.openfoodfacts.org/") ? imageUrl : null,
    source: barcode ? "barcode" : "manual",
    added_by: user.id,
  });
  if (error) return { error: true };

  revalidatePath("/fridge");
  if (formData.get("then") === "fridge") redirect("/fridge");
  return { ok: (prev?.ok ?? 0) + 1 };
}

export async function updateItem(id: string, formData: FormData) {
  const { supabase } = await requireUser();
  const unit = String(formData.get("unit") ?? "");
  await supabase
    .from("pantry_items")
    .update({ quantity: parseAmount(formData.get("quantity")), unit: isUnit(unit) ? unit : null })
    .eq("id", id);
  revalidatePath("/fridge");
}

export async function deleteItem(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("pantry_items").delete().eq("id", id);
  revalidatePath("/fridge");
}
