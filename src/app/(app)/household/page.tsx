import { getHousehold, requireUser } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { createInvite } from "./actions";
import { CopyButton, CreateHouseholdForm, JoinHouseholdForm, LeaveButton } from "./forms";

export default async function HouseholdPage() {
  const { t } = await getDictionary();
  const household = await getHousehold();

  if (!household) {
    return (
      <main className="space-y-4">
        <header>
          <h1 className="text-2xl font-bold">{t.household.noneTitle}</h1>
          <p className="mt-1 text-muted">{t.household.noneText}</p>
        </header>
        <CreateHouseholdForm t={t.household} errorText={t.common.error} />
        <JoinHouseholdForm t={t.household} errorText={t.common.error} />
      </main>
    );
  }

  const { supabase, user } = await requireUser();
  const [{ data: members }, { data: invite }] = await Promise.all([
    supabase.from("household_members").select("user_id, role, joined_at").eq("household_id", household.id).order("joined_at"),
    supabase
      .from("household_invites")
      .select("code, expires_at")
      .eq("household_id", household.id)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = await supabase.from("profiles").select("id, display_name").in("id", ids);
  const nameOf = (id: string) => profiles?.find((p) => p.id === id)?.display_name ?? "?";

  return (
    <main className="space-y-4">
      <header>
        <p className="text-sm text-muted">{t.household.title}</p>
        <h1 className="text-2xl font-bold">{household.name}</h1>
      </header>

      <section className="card">
        <h2 className="mb-3 font-semibold">{t.household.members}</h2>
        <ul className="divide-y divide-border">
          {(members ?? []).map((m) => (
            <li key={m.user_id} className="flex items-center justify-between py-2.5">
              <span>
                {nameOf(m.user_id)}
                {m.user_id === user.id && <span className="text-muted"> ({t.household.you})</span>}
              </span>
              {m.role === "owner" && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{t.household.owner}</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t.household.inviteTitle}</h2>
        {invite ? (
          <>
            <p className="text-sm text-muted">{t.household.inviteText}</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-xl bg-surface-2 px-3 py-3 text-center text-xl font-bold tracking-[0.2em]">
                {invite.code}
              </code>
              <CopyButton value={invite.code} label={t.household.copy} done={t.household.copied} />
            </div>
          </>
        ) : null}
        <form action={createInvite}>
          <button className={invite ? "btn-secondary w-full" : "btn-primary w-full"}>{t.household.newCode}</button>
        </form>
      </section>

      <LeaveButton label={t.household.leave} confirmText={t.household.leaveConfirm} />
    </main>
  );
}
