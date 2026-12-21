import type { Metadata } from "next";
import { GlobeIcon, MoonStarIcon, TagsIcon } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Ajustes",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-8">
      <PageHeader title="Ajustes" description="Preferencias de la app" />

      <Card>
        <CardContent className="flex flex-col gap-4">
          <section className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <MoonStarIcon className="text-muted-foreground mt-0.5 size-4" />
              <div>
                <p className="text-sm font-medium">Tema</p>
                <p className="text-muted-foreground text-xs">
                  Claro, oscuro o según el sistema
                </p>
              </div>
            </div>
            <ThemeToggle />
          </section>
          <Separator />
          <section className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <GlobeIcon className="text-muted-foreground mt-0.5 size-4" />
              <div>
                <p className="text-sm font-medium">Moneda</p>
                <p className="text-muted-foreground text-xs">
                  Moneda principal para totales y reportes
                </p>
              </div>
            </div>
            <Badge variant="secondary">Próximamente</Badge>
          </section>
          <Separator />
          <section className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <TagsIcon className="text-muted-foreground mt-0.5 size-4" />
              <div>
                <p className="text-sm font-medium">Categorías y etiquetas</p>
                <p className="text-muted-foreground text-xs">
                  Nombres, íconos y colores editables
                </p>
              </div>
            </div>
            <Badge variant="secondary">Próximamente</Badge>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
