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
import { addMonths } from "@/lib/local/credit-card";
import type { DashboardPeriodType } from "@/lib/local/dashboard";
import type { LocalAccount } from "@/lib/local/types";

export function DashboardControls({
  periodType,
  month,
  accounts,
  selectedAccounts,
  onPeriodTypeChange,
  onMonthChange,
  onToggleAccount,
  onClearAccounts,
}: {
  periodType: DashboardPeriodType;
  month: string;
  accounts: LocalAccount[];
  selectedAccounts: string[];
  onPeriodTypeChange: (value: DashboardPeriodType) => void;
  onMonthChange: (month: string) => void;
  onToggleAccount: (accountId: string, checked: boolean) => void;
  onClearAccounts: () => void;
}) {
  const activeAccounts = accounts.filter((a) => !a.archivedAt);

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={periodType}
            onValueChange={(value) =>
              onPeriodTypeChange(value as DashboardPeriodType)
            }
          >
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Mes</SelectItem>
              <SelectItem value="3m">Últimos 3 meses</SelectItem>
              <SelectItem value="6m">Últimos 6 meses</SelectItem>
              <SelectItem value="all">Histórico</SelectItem>
            </SelectContent>
          </Select>

          {periodType === "month" ? (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Mes anterior"
                onClick={() => onMonthChange(addMonths(month, -1))}
              >
                <ChevronLeftIcon />
              </Button>
              <Input
                type="month"
                value={month}
                onChange={(e) => {
                  if (e.target.value) onMonthChange(e.target.value);
                }}
                className="w-[150px]"
                aria-label="Mes"
              />
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Mes siguiente"
                onClick={() => onMonthChange(addMonths(month, 1))}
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
