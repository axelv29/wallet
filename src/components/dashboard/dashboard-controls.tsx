"use client";

import { ChevronLeftIcon, ChevronRightIcon, WalletIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { currentMonth } from "@/lib/local/credit-card";
import type {
  DashboardPeriod,
  DashboardPeriodType,
} from "@/lib/local/dashboard";
import type { LocalAccount } from "@/lib/local/types";
import { periodForDashboardType, shiftPeriodMonth } from "@/lib/shell/period";

export function DashboardControls({
  period,
  accounts,
  selectedAccounts,
  onPeriodChange,
  onToggleAccount,
  onClearAccounts,
}: {
  period: DashboardPeriod;
  accounts: LocalAccount[];
  selectedAccounts: string[];
  onPeriodChange: (period: DashboardPeriod) => void;
  onToggleAccount: (accountId: string, checked: boolean) => void;
  onClearAccounts: () => void;
}) {
  const activeAccounts = accounts.filter((a) => !a.archivedAt);
  const todayMonth = currentMonth();
  const month =
    period.type === "month" ? (period.month ?? todayMonth) : todayMonth;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={period.type}
            onValueChange={(value) =>
              onPeriodChange(
                periodForDashboardType(value as DashboardPeriodType, todayMonth)
              )
            }
          >
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Mes</SelectItem>
              <SelectItem value="3m">Últimos 3 meses</SelectItem>
              <SelectItem value="6m">Últimos 6 meses</SelectItem>
              <SelectItem value="range">Personalizado</SelectItem>
              <SelectItem value="all">Histórico</SelectItem>
            </SelectContent>
          </Select>

          {period.type === "month" ? (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Mes anterior"
                onClick={() =>
                  onPeriodChange(shiftPeriodMonth(period, -1, todayMonth))
                }
              >
                <ChevronLeftIcon />
              </Button>
              <Input
                type="month"
                value={month}
                onChange={(e) => {
                  if (e.target.value) {
                    onPeriodChange({ type: "month", month: e.target.value });
                  }
                }}
                className="w-[150px]"
                aria-label="Mes"
              />
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Mes siguiente"
                onClick={() =>
                  onPeriodChange(shiftPeriodMonth(period, 1, todayMonth))
                }
              >
                <ChevronRightIcon />
              </Button>
            </div>
          ) : null}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <WalletIcon data-icon="inline-start" />
                {selectedAccounts.length === 0
                  ? "Todas las cuentas"
                  : `${selectedAccounts.length} cuenta${selectedAccounts.length === 1 ? "" : "s"}`}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>Filtrar por cuentas</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {activeAccounts.length === 0 ? (
                <DropdownMenuItem disabled>Sin cuentas</DropdownMenuItem>
              ) : (
                activeAccounts.map((account) => {
                  const checked = selectedAccounts.includes(account.id);
                  return (
                    <DropdownMenuCheckboxItem
                      key={account.id}
                      checked={checked}
                      onCheckedChange={(value) =>
                        onToggleAccount(account.id, Boolean(value))
                      }
                    >
                      {account.name}
                    </DropdownMenuCheckboxItem>
                  );
                })
              )}
              {selectedAccounts.length > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={onClearAccounts}>
                    Limpiar filtro de cuentas
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
