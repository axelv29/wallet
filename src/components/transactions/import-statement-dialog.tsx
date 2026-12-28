"use client";

import { useState } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogCard,
  DialogCardBody,
  DialogCardError,
  DialogCardFooter,
  DialogCardHeader,
} from "@/components/ui/dialog-card";
import { FormField, FormSection, SwitchRow } from "@/components/ui/form-layout";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { formatAmount } from "@/lib/local/adapters";
import { readStatementRows } from "@/lib/local/xlsx-reader";
import {
  IMPORT_SAMPLES,
  getImportSample,
  type ImportSampleId,
} from "@/lib/local/import-samples";
import {
  IMPORT_FIELDS,
  autoMapColumns,
  buildImportCandidates,
  commitStatementImport,
  parseCsv,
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

  const accountOptions = activeAccounts.map((item) => ({
    value: item.id,
    label: `${item.name} · ${item.currency}`,
  }));
  const dateFormatOptions = [
    { value: "auto", label: "Automático" },
    { value: "dd/mm/yyyy", label: "dd/mm/yyyy" },
    { value: "dd/mm/yy", label: "dd/mm/yy" },
    { value: "mm/dd/yyyy", label: "mm/dd/yyyy" },
    { value: "yyyy-mm-dd", label: "yyyy-mm-dd" },
  ];
  const numberFormatOptions = [
    { value: "auto", label: "Automático" },
    { value: "es", label: "1.234,56" },
    { value: "en", label: "1,234.56" },
  ];
  const fieldOptions = IMPORT_FIELDS.map((field) => ({
    value: field.value,
    label: field.label,
  }));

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

  function loadSample(id: ImportSampleId) {
    const sample = getImportSample(id);
    const rows = parseCsv(sample.csv);
    setError(null);
    setRawRows(rows);
    setFileName(sample.fileName);
    const split = splitStatementRows(rows, hasHeader);
    setMapping(autoMapColumns(split.headers));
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
      <DialogCard className="sm:max-w-4xl">
        <DialogCardHeader
          title="Importar extracto CSV / Excel"
          description="Importación determinista local: elegí el archivo, mapeá las columnas, revisá la vista previa y confirmá. Los duplicados se omiten por hash."
        />
        {error ? <DialogCardError>{error}</DialogCardError> : null}

        <DialogCardBody>
          <FormSection title="Archivo">
            <FormField
              label="Archivo CSV, TSV, XLS o XLSX"
              htmlFor="statement-file"
              hint="Formatos soportados: .csv, .tsv, .xls y .xlsx."
            >
              <Input
                id="statement-file"
                type="file"
                accept=".csv,.tsv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                disabled={busy}
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </FormField>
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
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground text-xs">
                ¿No tenés un archivo a mano? Probá con un ejemplo:
              </span>
              {IMPORT_SAMPLES.map((sample) => (
                <Button
                  key={sample.id}
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={busy}
                  onClick={() => loadSample(sample.id)}
                >
                  {sample.label}
                </Button>
              ))}
            </div>
          </FormSection>

          {rawRows.length > 0 ? (
            <>
              <FormSection title="Opciones">
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField label="Cuenta destino" htmlFor="statement-account">
                    <SelectMenu
                      id="statement-account"
                      value={accountId}
                      onChange={setAccountId}
                      options={accountOptions}
                      placeholder="Elegí cuenta"
                    />
                  </FormField>
                  <FormField
                    label="Formato de fecha"
                    htmlFor="statement-date-format"
                  >
                    <SelectMenu
                      id="statement-date-format"
                      value={dateFormat}
                      onChange={(value) =>
                        setDateFormat(value as StatementDateFormat)
                      }
                      options={dateFormatOptions}
                    />
                  </FormField>
                  <FormField
                    label="Formato de números"
                    htmlFor="statement-number-format"
                  >
                    <SelectMenu
                      id="statement-number-format"
                      value={numberFormat}
                      onChange={(value) =>
                        setNumberFormat(value as StatementNumberFormat)
                      }
                      options={numberFormatOptions}
                    />
                  </FormField>
                </div>
                <SwitchRow
                  id="statement-header"
                  label="Primera fila es encabezado"
                  hint="Si la primera fila contiene los nombres de las columnas, se usa como encabezado."
                  checked={hasHeader}
                  onCheckedChange={changeHasHeader}
                />
              </FormSection>

              {parsed.headers.length > 0 ? (
                <FormSection
                  title="Mapeo de columnas"
                  hint="Asigná a qué campo del movimiento corresponde cada columna del archivo."
                >
                  <div className="border-border/60 overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[600px] text-xs">
                      <thead>
                        <tr>
                          {parsed.headers.map((header, index) => (
                            <th
                              key={`${header}-${index}`}
                              className="bg-muted/40 border-border/60 min-w-36 border-r border-b p-2 text-left align-top font-medium last:border-r-0"
                            >
                              <div className="mb-1.5 max-w-40 truncate">
                                {header}
                              </div>
                              <SelectMenu
                                value={mapping[index] ?? "ignore"}
                                onChange={(value) =>
                                  setMapping((current) => ({
                                    ...current,
                                    [index]: value as ImportField,
                                  }))
                                }
                                options={fieldOptions}
                                className="h-7 px-2"
                              />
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
                                className="text-muted-foreground border-border/60 max-w-40 truncate border-r px-2 py-1 last:border-r-0"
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
                </FormSection>
              ) : null}

              <FormSection title="Vista previa">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-muted-foreground text-xs">
                    {built.candidates.length} movimiento(s) listo(s)
                    {built.issues.length > 0
                      ? ` · ${built.issues.length} fila(s) omitida(s)`
                      : ""}
                  </p>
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
                  <div className="border-border/60 max-h-64 overflow-y-auto rounded-lg border">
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
              </FormSection>
            </>
          ) : null}
        </DialogCardBody>

        <DialogCardFooter>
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
        </DialogCardFooter>
      </DialogCard>
    </Dialog>
  );
}
