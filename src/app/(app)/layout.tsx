import { getDictionary } from "@/lib/i18n/server";
import { BottomNav } from "@/components/bottom-nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getDictionary();
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <div className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">{children}</div>
      <BottomNav labels={t.nav} />
    </div>
  );
}
