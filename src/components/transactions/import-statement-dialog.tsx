"use client";

import { useState } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatAmount } from "@/lib/local/adapters";
import { readStatementRows } from "@/lib/local/xlsx-reader";
import {
  IMPORT_FIELDS,
  autoMapColumns,
  buildImportCandidates,
  commitStatementImport,
  splitStatementRows,
  type ImportField,
  type StatementDateFormat,
  type StatementNumberFormat,
} from "@/lib/local/import-statement";
import { useWallet } from "@/lib/local/wallet-provider";
import { cn } from "cn";

export function ImportStatementDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, update } = useWallet();
  const activeAccounts = data.accounts.filter((account) => !account.archivedAt);
  const [fileName, setFileName] = useState("");
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [mapping, setMapping] = useState<Record<number, ImportField>>({});
  const [accountId, setAccountId] = useState(activeAccounts[0]?.id ?? "");
  const [dateFormat, setDateFormat] = useState<StatementDateFormat>("auto");
  const [numberFormat, setNumberFormat] =
    useState<StatementNumberFormat>("auto");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parsed = splitStatementRows(rawRows, hasHeader);
  const account = activeAccounts.find((a) => a.id === accountId);
  const built =
    account && parsed.dataRows.length > 0
      ? buildImportCandidates(parsed.dataRows, mapping, {
          accountId: account.id,
          accountCurrency: account.currency,
          dateFormat,
          numberFormat,
        })
      : { candidates: [], issues: [] };

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const { rows } = await readStatementRows(file);
      if (rows.length === 0) {
        setRawRows([]);
        setError("El archivo está vacío o no se pudo leer.");
        return;
      }
      setFileName(file.name);
      setRawRows(rows);
      const split = splitStatementRows(rows, hasHeader);
      setMapping(autoMapColumns(split.headers));
    } catch (err) {
      setRawRows([]);
      setError(
        err instanceof Error
          ? `No se pudo leer el archivo: ${err.message}`
          : "No se pudo leer el archivo."
      );
    } finally {
      setBusy(false);
    }
  }

  function changeHasHeader(value: boolean) {
    setHasHeader(value);
    if (rawRows.length > 0) {
      const split = splitStatementRows(rawRows, value);
      setMapping(autoMapColumns(split.headers));
    }
  }

  function confirmImport() {
    if (built.candidates.length === 0) return;
    const result = commitStatementImport(data, built.candidates);
    update(() => result.data);
    if (result.imported === 0) {
      toast.info(
        `No se importaron movimientos nuevos (${result.skipped} duplicados omitidos).`
      );
    } else {
      toast.success(
        `Importados ${result.imported} movimientos${result.skipped > 0 ? ` · ${result.skipped} duplicados omitidos` : ""}.`
      );
    }
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Importar extracto CSV / Excel</DialogTitle>
          <DialogDescription>
            Importación determinista local: elegí el archivo, mapeá las
            columnas, revisá la vista previa y confirmá. Los duplicados se
            omiten por hash.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="statement-file">Archivo CSV, TSV, XLS o XLSX</Label>
            <Input
              id="statement-file"
              type="file"
              accept=".csv,.tsv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={busy}
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            {fileName ? (
              <p className="text-muted-foreground text-xs">
                {fileName} · {rawRows.length} filas leídas
              </p>
            ) : null}
            {busy ? (
              <p className="text-muted-foreground text-xs">
                Leyendo archivo...
              </p>
            ) : null}
          </div>

          {rawRows.length > 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="grid gap-2">
                  <Label>Cuenta destino</Label>
                  <Select
                    value={accountId}
                    onValueChange={(value) => setAccountId(value)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Elegí cuenta" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeAccounts.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} · {item.currency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Formato de fecha</Label>
                  <Select
                    value={dateFormat}
                    onValueChange={(value) =>
                      setDateFormat(value as StatementDateFormat)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Automático</SelectItem>
                      <SelectItem value="dd/mm/yyyy">dd/mm/yyyy</SelectItem>
                      <SelectItem value="dd/mm/yy">dd/mm/yy</SelectItem>
                      <SelectItem value="mm/dd/yyyy">mm/dd/yyyy</SelectItem>
                      <SelectItem value="yyyy-mm-dd">yyyy-mm-dd</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Formato de números</Label>
                  <Select
                    value={numberFormat}
                    onValueChange={(value) =>
                      setNumberFormat(value as StatementNumberFormat)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Automático</SelectItem>
                      <SelectItem value="es">1.234,56</SelectItem>
                      <SelectItem value="en">1,234.56</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
                  <Label htmlFor="statement-header">
                    Primera fila es encabezado
                  </Label>
                  <Switch
                    id="statement-header"
                    checked={hasHeader}
                    onCheckedChange={changeHasHeader}
                  />
                </div>
              </div>

              {parsed.headers.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <Label>Mapeo de columnas</Label>
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[600px] text-xs">
                      <thead>
                        <tr>
                          {parsed.headers.map((header, index) => (
                            <th
                              key={`${header}-${index}`}
                              className="bg-muted/40 min-w-36 border-r border-b p-2 text-left align-top font-medium last:border-r-0"
                            >
                              <div className="mb-1.5 max-w-40 truncate">
                                {header}
                              </div>
                              <Select
                                value={mapping[index] ?? "ignore"}
                                onValueChange={(value) =>
                                  setMapping((current) => ({
                                    ...current,
                                    [index]: value as ImportField,
                                  }))
                                }
                              >
                                <SelectTrigger className="h-7 w-full text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {IMPORT_FIELDS.map((field) => (
                                    <SelectItem
                                      key={field.value}
                                      value={field.value}
                                    >
                                      {field.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {parsed.dataRows.slice(0, 4).map((row, r) => (
                          <tr key={r} className="border-b last:border-b-0">
                            {parsed.headers.map((_, c) => (
                              <td
                                key={c}
                                className="text-muted-foreground max-w-40 truncate border-r px-2 py-1 last:border-r-0"
                                title={row[c]}
                              >
                                {row[c]}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Label>Vista previa</Label>
                  <span className="text-muted-foreground text-xs">
                    {built.candidates.length} movimiento(s) listo(s)
                    {built.issues.length > 0
                      ? ` · ${built.issues.length} fila(s) omitida(s)`
                      : ""}
                  </span>
                </div>
                {!account ? (
                  <p className="text-warning text-xs">
                    Creá o elegí una cuenta destino para importar.
                  </p>
                ) : null}
                {built.issues.length > 0 ? (
                  <ul className="text-warning list-inside list-disc text-xs">
                    {built.issues.slice(0, 4).map((issue) => (
                      <li key={issue.row}>
                        Fila {issue.row}: {issue.message}
                      </li>
                    ))}
                    {built.issues.length > 4 ? (
                      <li>… y {built.issues.length - 4} más.</li>
                    ) : null}
                  </ul>
                ) : null}
                {built.candidates.length > 0 && account ? (
                  <div className="max-h-64 overflow-y-auto rounded-lg border">
                    <table className="w-full min-w-[600px] text-xs">
                      <thead className="bg-muted/40 sticky top-0">
                        <tr>
                          <th className="p-2 text-left font-medium">Fecha</th>
                          <th className="p-2 text-left font-medium">
                            Beneficiario
                          </th>
                          <th className="p-2 text-left font-medium">
                            Categoría
                          </th>
                          <th className="p-2 text-right font-medium">Monto</th>
                          <th className="p-2 text-left font-medium">Detalle</th>
                        </tr>
                      </thead>
                      <tbody>
                        {built.candidates.slice(0, 60).map((tx) => (
                          <tr key={tx.id} className="border-t">
                            <td className="p-2 whitespace-nowrap tabular-nums">
                              {tx.date}
                            </td>
                            <td className="max-w-44 truncate p-2">
                              {tx.payee}
                            </td>
                            <td className="max-w-36 truncate p-2">
                              {tx.categoryName}
                            </td>
                            <td
                              className={cn(
                                "p-2 text-right whitespace-nowrap tabular-nums",
                                tx.amountMinor >= 0 && "text-success"
                              )}
                            >
                              {formatAmount(
                                tx.amountMinor,
                                data.settings,
                                account.currency
                              )}
                            </td>
                            <td className="text-muted-foreground max-w-56 truncate p-2">
                              {[
                                tx.tags.length
                                  ? tx.tags.map((t) => `#${t}`).join(" ")
                                  : "",
                                tx.installmentCount
                                  ? `${tx.installmentIndex}/${tx.installmentCount}`
                                  : "",
                                tx.notes,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {built.candidates.length > 60 ? (
                      <p className="text-muted-foreground border-t p-2 text-center text-xs">
                        … y {built.candidates.length - 60} movimientos más.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={confirmImport}
            disabled={busy || !account || built.candidates.length === 0}
          >
            {built.candidates.length > 0 ? (
              <Upload className="size-4" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
            Importar{" "}
            {built.candidates.length > 0
              ? `${built.candidates.length} movimiento(s)`
              : "movimientos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
