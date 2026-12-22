import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/server/auth";
import { isSupabaseConfigured } from "@/server/supabase/config";

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (isSupabaseConfigured()) {
    const user = await getCurrentUser();
    if (!user) {
      redirect("/login");
    }
  }

  return <AppShell>{children}</AppShell>;
}
