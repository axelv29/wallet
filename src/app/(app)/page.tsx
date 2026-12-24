import type { Metadata } from "next";

import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Este mes",
};

export default function MonthPage() {
  return (
    <div className="flex w-full flex-col gap-5 p-4 pb-24 md:gap-6 md:p-6 md:pb-8 xl:p-8">
      <DashboardView />
    </div>
  );
}
