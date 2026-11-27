import Link from "next/link";
import { requireHousehold, requireUser, type PantryItem } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { format } from "@/lib/i18n/dictionaries";
import { AddItemForm } from "./add-item-form";
import { PantryList } from "./pantry-list";
import { RealtimeRefresh } from "./realtime-refresh";

export default async function FridgePage() {
  const { t, locale } = await getDictionary();
  const household = await requireHousehold();
  const { supabase } = await requireUser();

  const [{ data: items }, { data: catalog }] = await Promise.all([
    supabase
      .from("pantry_items")
      .select("id, name, quantity, unit, brand, image_url, source, created_at")
      .eq("household_id", household.id)
      .order("created_at", { ascending: false }),
    supabase.from("ingredients").select("name_de, name_en").order(locale === "de" ? "name_de" : "name_en"),
  ]);
  const suggestions = (catalog ?? []).map((c) => (locale === "de" ? c.name_de : c.name_en));
  const list = (items ?? []) as PantryItem[];

  return (
    <main className="space-y-4">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{household.name}</p>
          <h1 className="text-2xl font-bold">{t.fridge.title}</h1>
        </div>
        <span className="pb-1 text-sm text-muted">{format(t.fridge.count, { n: list.length })}</span>
      </header>

      <Link href="/fridge/scan" className="btn-secondary w-full">
        <BarcodeIcon /> {t.fridge.scan}
      </Link>

      <AddItemForm t={t.fridge} units={t.units} common={t.common} suggestions={suggestions} />

      {list.length === 0 ? (
        <p className="card text-center text-muted">{t.fridge.empty}</p>
      ) : (
        <PantryList items={list} locale={locale} t={t.fridge} units={t.units} common={t.common} />
      )}

      <RealtimeRefresh householdId={household.id} />
    </main>
  );
}

function BarcodeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M14 8v8M17 8v8" />
    </svg>
  );
}
