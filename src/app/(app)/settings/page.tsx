import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = {
  title: "Ajustes",
};

export default function SettingsPage() {
  return (
    <div className="flex w-full flex-col gap-5 p-4 pb-24 md:gap-6 md:p-6 md:pb-8 xl:p-8">
      <PageHeader title="Ajustes" />
      <SettingsView />
    </div>
  );
}
