import { describe, expect, it } from "vitest";

import {
  buildTransactionsHref,
  parseCsvParam,
  parseTransactionInitialFilters,
} from "./transaction-url";

describe("transaction url helpers", () => {
  it("parses a comma separated param trimming and deduplicating values", () => {
    expect(parseCsvParam(undefined)).toEqual([]);
    expect(parseCsvParam("")).toEqual([]);
    expect(parseCsvParam(" a, b ,,a ")).toEqual(["a", "b"]);
  });

  it("parses sidebar, period and search parameters into initial filters", () => {
    expect(
      parseTransactionInitialFilters({
        accountIds: "a1,a2",
        accountTypes: "liquid,credit_card",
        receivables: "1",
        mode: "all",
        sign: "expense",
        includeExcluded: "1",
        q: "cafe",
        day: "2026-12-10",
      })
    ).toEqual({
      accountId: undefined,
      categoryName: undefined,
      tag: undefined,
      search: "cafe",
      day: "2026-12-10",
      month: undefined,
      from: undefined,
      to: undefined,
      mode: "all",
      sign: "expense",
      accountIds: ["a1", "a2"],
      accountTypes: ["liquid", "credit_card"],
      receivablesOnly: true,
      includeExcluded: true,
    });
  });

  it("ignores invalid enum params and builds hrefs", () => {
    expect(
      parseTransactionInitialFilters({ mode: "week", sign: "other" })
    ).not.toHaveProperty("mode");
    expect(parseTransactionInitialFilters({ mode: "week" })).not.toHaveProperty(
      "sign"
    );
    expect(buildTransactionsHref({})).toBe("/transactions");
    expect(buildTransactionsHref({ accountId: "a1" })).toBe(
      "/transactions?accountId=a1"
    );
    expect(
      buildTransactionsHref({
        accountTypes: ["liquid", "credit_card"],
        accountIds: ["a1", "a2"],
      })
    ).toBe(
      "/transactions?accountIds=a1%2Ca2&accountTypes=liquid%2Ccredit_card"
    );
    expect(buildTransactionsHref({ receivablesOnly: true, mode: "all" })).toBe(
      "/transactions?receivables=1&mode=all"
    );
  });
});
