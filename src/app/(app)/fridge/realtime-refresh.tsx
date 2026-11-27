"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Refreshes the page when someone else in the household changes the fridge. */
export function RealtimeRefresh({ householdId }: { householdId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`pantry:${householdId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pantry_items", filter: `household_id=eq.${householdId}` },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, router]);

  return null;
}
