import { getProfile } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { logout } from "@/app/login/actions";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const [{ t }, profile] = await Promise.all([getDictionary(), getProfile()]);
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold">{t.profile.title}</h1>
      <ProfileForm
        t={t.profile}
        common={t.common}
        nameLabel={t.auth.displayName}
        profile={{
          display_name: profile?.display_name ?? "",
          locale: profile?.locale ?? "de",
          diet: profile?.diet ?? "omnivore",
          allergies: profile?.allergies ?? [],
          dislikes: (profile?.dislikes ?? []).join(", "),
        }}
      />
      <form action={logout}>
        <button className="btn-secondary w-full">{t.auth.logout}</button>
      </form>
    </main>
  );
}
