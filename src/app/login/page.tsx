import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AuthForm } from "./auth-form";

export default async function LoginPage() {
  if (!isSupabaseConfigured()) redirect("/setup");
  const { t } = await getDictionary();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" width={72} height={72} className="mx-auto mb-4 rounded-2xl" />
        <h1 className="text-3xl font-bold">{t.app.name}</h1>
        <p className="mt-1 text-muted">{t.app.tagline}</p>
      </div>
      <AuthForm t={t.auth} errorText={t.common.error} />
    </main>
  );
}
