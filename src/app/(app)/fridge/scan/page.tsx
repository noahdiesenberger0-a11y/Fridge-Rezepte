import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { Scanner } from "./scanner";

export default async function ScanPage() {
  const { t } = await getDictionary();
  return (
    <main className="space-y-4">
      <header className="flex items-center gap-3">
        <Link href="/fridge" className="btn-secondary min-h-10 px-3" aria-label={t.common.back}>←</Link>
        <h1 className="text-2xl font-bold">{t.scan.title}</h1>
      </header>
      <Scanner t={t.scan} fridge={t.fridge} units={t.units} common={t.common} />
    </main>
  );
}
