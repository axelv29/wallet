import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const DOMAIN_TABLES = [
  "accounts",
  "categories",
  "tags",
  "transactions",
  "transaction_tags",
  "budgets",
];

const OPERATIONS = ["select", "insert", "update", "delete"];

function loadMigrationSql() {
  const dir = path.resolve(process.cwd(), "drizzle");
  const files = readdirSync(dir).filter((file) => file.endsWith(".sql"));
  return files
    .sort()
    .map((file) => readFileSync(path.join(dir, file), "utf8"))
    .join("\n");
}

describe("migración SQL y RLS", () => {
  const sql = loadMigrationSql();

  it("habilita RLS en todas las tablas de dominio", () => {
    for (const table of DOMAIN_TABLES) {
      expect(sql).toContain(
        `ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`
      );
    }
  });

  it("define políticas CRUD por usuario en cada tabla", () => {
    for (const table of DOMAIN_TABLES) {
      for (const operation of OPERATIONS) {
        expect(sql).toContain(
          `CREATE POLICY "${table}_${operation}_own" ON "${table}"`
        );
      }
    }
  });

  it("todas las políticas restringen al usuario autenticado", () => {
    const policies = sql.match(/CREATE POLICY[\s\S]*?;/g) ?? [];
    expect(policies.length).toBe(DOMAIN_TABLES.length * OPERATIONS.length);
    for (const policy of policies) {
      expect(policy).toContain("auth.uid()");
    }
  });

  it("no crea FK hacia auth.users desde tablas de dominio", () => {
    expect(sql).not.toContain("auth_users");
  });
});
