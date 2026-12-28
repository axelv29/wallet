import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CreditCardScheduleDialog } from "./credit-card-schedule-dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { todayIso } from "@/lib/local/credit-card";
import {
  createDefaultData,
  newAccount,
  newTransaction,
} from "@/lib/local/types";

const mocks = vi.hoisted(() => ({
  data: null as import("@/lib/local/types").LocalWalletData | null,
  update: vi.fn(),
}));

vi.mock("@/lib/local/wallet-provider", () => ({
  useWallet: () => ({ data: mocks.data, update: mocks.update }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderDialog() {
  const account = newAccount({
    name: "Visa",
    type: "credit_card",
    customType: null,
    currency: "UYU",
    balanceMinor: 0,
    excluded: false,
    archivedAt: null,
    cardClosingDay: 5,
    cardDueDay: 20,
  });
  const data = createDefaultData();
  data.accounts = [account];
  data.transactions = [
    newTransaction({
      accountId: account.id,
      date: todayIso(),
      amountMinor: -10000,
      payee: "Comercio",
      categoryName: "Otros",
      notes: "",
      tags: [],
      isReceivable: false,
      debtor: null,
      dueDate: null,
      receivableSettledAt: null,
      excluded: false,
      splitGroup: null,
      splitParentId: null,
      closingPeriod: null,
      amountExpression: null,
      installmentIndex: null,
      installmentCount: null,
      dedupeHash: null,
    }),
  ];
  mocks.data = data;

  function Harness() {
    const [open, setOpen] = useState(true);
    return open ? (
      <CreditCardScheduleDialog
        open={open}
        onOpenChange={(next) => setOpen(next)}
        account={account}
      />
    ) : (
      <p>cerrado</p>
    );
  }

  return render(
    <TooltipProvider>
      <Harness />
    </TooltipProvider>
  );
}

describe("CreditCardScheduleDialog", () => {
  beforeEach(() => {
    mocks.update.mockClear();
  });

  it("opens the payment dialog when pressing Pagar", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "Pagar" }));

    expect(screen.getByText(/Pagar ciclo/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Registrar pago" })).toBeTruthy();
  });

  it("registers the payment and returns to the cycles dialog", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "Pagar" }));
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));

    expect(mocks.update).toHaveBeenCalledTimes(1);
    const recipe = mocks.update.mock.calls[0][0] as (
      current: import("@/lib/local/types").LocalWalletData
    ) => import("@/lib/local/types").LocalWalletData;
    const next = recipe(mocks.data!);
    expect(next.transactions).toHaveLength(2);
    expect(
      next.transactions.some(
        (tx) => tx.tags.includes("Pago de tarjeta") && tx.amountMinor > 0
      )
    ).toBe(true);
    expect(
      screen.getByRole("heading", { name: "Ciclos de Visa" })
    ).toBeTruthy();
  });
});
