import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function SetupPage() {
  if (isSupabaseConfigured()) redirect("/");
  const { t } = await getDictionary();
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="mb-3 text-2xl font-bold">{t.setup.title}</h1>
      <p className="text-muted">{t.setup.text}</p>
    </main>
  );
}
