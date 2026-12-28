"use client";

import { useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Download, RotateCcw, Trash2, Undo2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  downloadBackup,
  importV1Backup,
  type ImportMode,
  type ImportReport,
} from "@/lib/local/backup";
import { useWallet } from "@/lib/local/wallet-provider";
import { isSupabaseConfigured } from "@/server/supabase/config";
import { SettingsSection } from "./settings-section";

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const options = [
    { value: "system", label: "Según el sistema" },
    { value: "light", label: "Claro" },
    { value: "dark", label: "Oscuro" },
  ];

  return (
    <SettingsSection title="Apariencia" description="Tema visual.">
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="bg-card shadow-card hover:shadow-raised has-[:checked]:bg-accent has-[:checked]:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-[transform,box-shadow,background-color] hover:-translate-y-0.5"
          >
            <input
              type="radio"
              name="theme"
              value={option.value}
              checked={(theme ?? "system") === option.value}
              onChange={() => setTheme(option.value)}
              className="accent-primary"
            />
            {option.label}
          </label>
        ))}
      </div>
    </SettingsSection>
  );
}

export function SystemSettings() {
  const { data, replace, reset, demoMode, enterDemoMode, exitDemoMode } =
    useWallet();
  const inputRef = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [mode, setMode] = useState<ImportMode>("replace");
  const [fileError, setFileError] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  async function onFileChange(file: File | undefined) {
    if (!file) return;
    setFileError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      setReport(importV1Backup(parsed, mode, data));
    } catch (err) {
      setReport(null);
      setFileError(
        err instanceof Error ? err.message : "No se pudo leer el archivo."
      );
    }
  }

  async function confirmImport() {
    if (!report) return;
    await replace(report.data);
    toast.success(
      `Importados ${report.stats.accounts} cuentas y ${report.stats.transactions} movimientos.`
    );
    setReport(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <>
      <SettingsSection
        title="Respaldo"
        description="Exportá o importá tus datos."
        hint={
          <>
            Exportá todo o un rango de fechas, o importá un backup de Wallet v1
            o Mango v2. Los datos se guardan en este navegador (IndexedDB) y
            podrán subirse a Supabase cuando se habilite la sincronización.
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="backup-from">Desde (opcional)</Label>
              <Input
                id="backup-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="backup-to">Hasta (opcional)</Label>
              <Input
                id="backup-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              downloadBackup(data, { from: from || null, to: to || null });
              toast.success("Backup descargado.");
            }}
          >
            <Download className="mr-2 size-4" /> Exportar JSON
          </Button>

          <div className="space-y-2 border-t pt-4">
            <Label htmlFor="backup-upload">Importar backup</Label>
            <Input
              id="backup-upload"
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => onFileChange(e.target.files?.[0])}
            />
            {fileError && (
              <p className="text-destructive text-sm">{fileError}</p>
            )}
            {report && (
              <div className="bg-muted/40 space-y-3 rounded-lg p-3">
                <p className="text-sm font-medium">Vista previa</p>
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <Stat label="Cuentas" value={report.stats.accounts} />
                  <Stat label="Movimientos" value={report.stats.transactions} />
                  <Stat label="Categorías" value={report.stats.categories} />
                  <Stat label="Etiquetas" value={report.stats.tags} />
                </div>
                {report.stats.skippedTransactions > 0 && (
                  <p className="text-warning text-sm">
                    {report.stats.skippedTransactions} movimientos omitidos o
                    duplicados.
                  </p>
                )}
                {report.warnings.length > 0 && (
                  <ul className="text-muted-foreground list-inside list-disc text-xs">
                    {report.warnings.slice(0, 4).map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-wrap gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="import-mode"
                      checked={mode === "replace"}
                      onChange={() => setMode("replace")}
                      className="accent-primary"
                    />
                    Reemplazar datos actuales
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="import-mode"
                      checked={mode === "merge"}
                      onChange={() => setMode("merge")}
                      className="accent-primary"
                    />
                    Combinar (dedupicar)
                  </label>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={confirmImport}>
                    <Upload className="mr-1 size-4" /> Confirmar importación
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setReport(null)}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Datos locales"
        description={
          demoMode
            ? "Sandbox en memoria: los cambios no se guardan."
            : `${data.accounts.length} cuentas · ${data.transactions.length} movimientos.`
        }
        hint={
          demoMode
            ? "Estás probando la cuenta de ejemplo: podés crear, editar y borrar todo lo que quieras. Los cambios no se guardan y se descartan al volver a tus cuentas."
            : isSupabaseConfigured()
              ? "Supabase configurado (sincronización en etapa final)."
              : "Modo local activo. Sincronización con Supabase prevista para una etapa final."
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            {demoMode ? (
              <span className="bg-warning-soft text-foreground rounded px-1.5 py-0.5 text-xs font-medium">
                Modo ejemplo
              </span>
            ) : (
              <span>Modo local</span>
            )}
            <span>
              {data.accounts.length} cuentas · {data.transactions.length}{" "}
              movimientos
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {demoMode ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await reset();
                    toast.success("Cuenta de ejemplo reiniciada.");
                  }}
                >
                  <RotateCcw className="mr-1 size-4" /> Reiniciar ejemplo
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={exitDemoMode}
                >
                  <Undo2 className="mr-1 size-4" /> Volver a mis cuentas
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={enterDemoMode}
                >
                  Probar cuenta de ejemplo
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                >
                  <Trash2 className="mr-1 size-4" /> Borrar datos locales
                </Button>
              </>
            )}
          </div>
        </div>
      </SettingsSection>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogCard className="sm:max-w-sm">
          <DialogCardHeader
            title="¿Borrar todos los datos locales?"
            description="Se eliminarán cuentas, movimientos y listas de este navegador. Exportá un backup antes si querés conservarlos."
          />
          <DialogCardBody className="text-muted-foreground py-4 text-xs leading-relaxed">
            Se eliminarán cuentas, movimientos y listas de este navegador.
            Exportá un backup antes si querés conservarlos.
          </DialogCardBody>
          <DialogCardFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmReset(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                await reset();
                setConfirmReset(false);
                toast.success("Datos locales reiniciados.");
              }}
            >
              Borrar todo
            </Button>
          </DialogCardFooter>
        </DialogCard>
      </Dialog>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-card shadow-card rounded-lg border px-2 py-1">
      <p className="text-base font-semibold tabular-nums">{value}</p>
      <p className="text-muted-foreground text-xs">{label}</p>
    </div>
  );
}
