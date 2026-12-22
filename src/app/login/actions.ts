"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/server/supabase/server";

export interface LoginState {
  error: string | null;
}

function getOrigin(headerList: Headers) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    return configured.replace(/\/$/, "");
  }

  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const proto =
    headerList.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "development" ? "http" : "https");

  return host ? `${proto}://${host}` : "http://localhost:3000";
}

export async function signInWithGoogle(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error:
        "Supabase no está configurado todavía. Agregá las variables de entorno para iniciar sesión.",
    };
  }

  const nextRaw = formData.get("next");
  const next =
    typeof nextRaw === "string" &&
    nextRaw.startsWith("/") &&
    !nextRaw.startsWith("//")
      ? nextRaw
      : "/";

  const redirectTo = new URL("/auth/callback", getOrigin(await headers()));
  if (next !== "/") {
    redirectTo.searchParams.set("next", next);
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectTo.toString(),
    },
  });

  if (error || !data.url) {
    return {
      error: "No se pudo iniciar sesión con Google. Intentá de nuevo.",
    };
  }

  redirect(data.url);
}
