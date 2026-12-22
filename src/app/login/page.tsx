import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { brand } from "@/config/brand";
import { getCurrentUser } from "@/server/auth";
import { isSupabaseConfigured } from "@/server/supabase/config";

import { LoginForm } from "./login-form";

export const metadata = {
  title: "Iniciar sesión",
};

function getSafeNext(next: string | string[] | undefined) {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string | string[] }>;
}) {
  const configured = isSupabaseConfigured();

  if (configured) {
    const user = await getCurrentUser();
    if (user) {
      redirect("/");
    }
  }

  const params = await searchParams;
  const next = getSafeNext(params.next);
  const initialError = params.error
    ? "No se pudo completar el inicio de sesión. Intentá de nuevo."
    : null;

  return (
    <main className="bg-background flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span
            aria-hidden="true"
            className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-xl text-lg font-bold"
          >
            {brand.name.charAt(0)}
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            {brand.name}
          </h1>
          <p className="text-muted-foreground text-sm">{brand.tagline}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Iniciar sesión</CardTitle>
            <CardDescription>
              Ingresá con tu cuenta de Google para acceder a tus movimientos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm
              next={next}
              initialError={initialError}
              configured={configured}
            />
          </CardContent>
        </Card>

        <p className="text-muted-foreground text-center text-xs">
          {brand.description}
        </p>
      </div>
    </main>
  );
}
