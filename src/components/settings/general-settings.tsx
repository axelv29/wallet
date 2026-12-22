"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { supportedCurrencies, type SupportedCurrency } from "@/config/brand";
import { useWallet } from "@/lib/local/wallet-provider";

const VIEW_PREFS: { key: string; label: string; hint?: string }[] = [
  { key: "showAccountBalances", label: "Mostrar saldos por cuenta" },
  { key: "showClosingRows", label: "Mostrar filas de cierre de tarjeta" },
  { key: "showFutureTxs", label: "Mostrar movimientos futuros" },
  { key: "showColDate", label: "Columna Fecha" },
  { key: "showColAccount", label: "Columna Cuenta" },
  { key: "showColPayee", label: "Columna Beneficiario" },
  { key: "showColInstallment", label: "Columna Cuotas" },
  { key: "showColNotes", label: "Columna Notas" },
  { key: "showColTags", label: "Columna Etiquetas" },
  { key: "showColCategory", label: "Columna Categoría" },
  { key: "showColAmount", label: "Columna Monto" },
];

const CURRENCY_LABELS: Record<SupportedCurrency, string> = {
  UYU: "Peso uruguayo (UYU)",
  ARS: "Peso argentino (ARS)",
  USD: "Dólar estadounidense (USD)",
  EUR: "Euro (EUR)",
};

export function GeneralSettings() {
  const { data, update } = useWallet();
  const { settings, categories } = data;

  function patchSettings(patch: Partial<typeof settings>) {
    update((current) => ({
      ...current,
      settings: { ...current.settings, ...patch },
    }));
  }

  function toggleExcludedCategory(name: string, checked: boolean) {
    const next = checked
      ? [...settings.excludedBalanceCats, name]
      : settings.excludedBalanceCats.filter((c) => c !== name);
    patchSettings({ excludedBalanceCats: next });
  }

  function setRate(currency: SupportedCurrency, value: string) {
    const num = Number(value.replace(",", "."));
    update((current) => {
      const rates = { ...current.settings.rates };
      if (!value.trim() || !Number.isFinite(num) || num <= 0) {
        delete rates[currency];
      } else {
        rates[currency] = num;
      }
      return { ...current, settings: { ...current.settings, rates } };
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Moneda y formato</CardTitle>
          <CardDescription>
            Los montos se guardan siempre en unidades menores enteras
            (centésimos).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Moneda principal</Label>
            <Select
              value={settings.currency}
              onValueChange={(value) =>
                patchSettings({ currency: value as SupportedCurrency })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {supportedCurrencies.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CURRENCY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Estilo de monto</Label>
            <Select
              value={settings.amountStyle}
              onValueChange={(value) =>
                patchSettings({
                  amountStyle: value as typeof settings.amountStyle,
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Completo</SelectItem>
                <SelectItem value="compact">Compacto (1,2 mil)</SelectItem>
                <SelectItem value="no-decimals">Sin decimales</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Decimales</Label>
            <Select
              value={String(settings.decimals)}
              onValueChange={(value) =>
                patchSettings({ decimals: Number(value) as 0 | 2 })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 decimales</SelectItem>
                <SelectItem value="0">0 decimales</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <Label htmlFor="show-symbol">Mostrar símbolo de moneda</Label>
            <Switch
              id="show-symbol"
              checked={settings.showSymbol}
              onCheckedChange={(checked) =>
                patchSettings({ showSymbol: checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tasas de cambio</CardTitle>
          <CardDescription>
            Valor de 1 unidad de cada moneda en {settings.currency}. Se usan
            para totales multi-moneda; sin tasa, esos movimientos se omiten de
            los totales.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {supportedCurrencies
            .filter((c) => c !== settings.currency)
            .map((currency) => (
              <div key={currency} className="space-y-1">
                <Label htmlFor={`rate-${currency}`}>
                  1 {currency} = ? {settings.currency}
                </Label>
                <Input
                  id={`rate-${currency}`}
                  inputMode="decimal"
                  placeholder="Sin tasa"
                  value={settings.rates[currency] ?? ""}
                  onChange={(e) => setRate(currency, e.target.value)}
                />
              </div>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Categorías excluidas del balance</CardTitle>
          <CardDescription>
            Transferencias, pagos y ajustes no cuentan como gasto ni ingreso
            real, salvo que lleven la etiqueta «Pago de tarjeta».
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {categories.map((category) => (
            <label
              key={category.id}
              className="flex items-center gap-2 text-sm"
            >
              <Checkbox
                checked={settings.excludedBalanceCats.includes(category.name)}
                onCheckedChange={(checked) =>
                  toggleExcludedCategory(category.name, checked === true)
                }
              />
              {category.name}
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vista y columnas</CardTitle>
          <CardDescription>
            Personalizá qué se muestra en la tabla y el resumen.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {VIEW_PREFS.map((pref) => (
            <div
              key={pref.key}
              className="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label htmlFor={`pref-${pref.key}`}>{pref.label}</Label>
              <Switch
                id={`pref-${pref.key}`}
                checked={Boolean(settings.viewPrefs[pref.key])}
                onCheckedChange={(checked) =>
                  patchSettings({
                    viewPrefs: { ...settings.viewPrefs, [pref.key]: checked },
                  })
                }
              />
            </div>
          ))}
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                patchSettings({
                  viewPrefs: Object.fromEntries(
                    VIEW_PREFS.map((p) => [p.key, true])
                  ),
                });
                toast.success("Columnas restauradas.");
              }}
            >
              Mostrar todas
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
