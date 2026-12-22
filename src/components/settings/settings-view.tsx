"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GeneralSettings } from "./general-settings";
import { ListsManager } from "./lists-manager";
import { AppearanceSettings, SystemSettings } from "./system-settings";

export function SettingsView() {
  return (
    <Tabs defaultValue="general" className="space-y-6">
      <TabsList className="flex w-full flex-wrap">
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="lists">Listas</TabsTrigger>
        <TabsTrigger value="appearance">Apariencia</TabsTrigger>
        <TabsTrigger value="system">Datos y respaldo</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <GeneralSettings />
      </TabsContent>
      <TabsContent value="lists">
        <ListsManager />
      </TabsContent>
      <TabsContent value="appearance">
        <AppearanceSettings />
      </TabsContent>
      <TabsContent value="system">
        <SystemSettings />
      </TabsContent>
    </Tabs>
  );
}
