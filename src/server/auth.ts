import { createSupabaseServerClient } from "./supabase/server";

export interface CurrentUser {
  id: string;
  email: string | null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) {
    return null;
  }

  const claims = data.claims as Record<string, unknown> | undefined;
  const id = typeof claims?.sub === "string" ? claims.sub : null;
  if (!id) {
    return null;
  }

  const email = typeof claims?.email === "string" ? claims.email : null;
  return { id, email };
}
