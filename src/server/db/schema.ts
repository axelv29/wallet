import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  index,
  unique,
} from "drizzle-orm/pg-core";

import { DEFAULT_TAG_COLOR } from "../../lib/design/palette";

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    type: varchar("type", { length: 20 }).notNull().default("liquid"),
    currency: varchar("currency", { length: 3 }).notNull().default("UYU"),
    balanceMinor: integer("balance_minor").notNull().default(0),
    excluded: boolean("excluded").notNull().default(false),
    cardClosingDay: integer("card_closing_day"),
    cardDueDay: integer("card_due_day"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (t) => ({
    userIdx: index("accounts_user_id_idx").on(t.userId),
  })
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    icon: varchar("icon", { length: 60 }).notNull().default("tag"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    userIdx: index("categories_user_id_idx").on(t.userId),
  })
);

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    color: varchar("color", { length: 20 })
      .notNull()
      .default(DEFAULT_TAG_COLOR),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    userIdx: index("tags_user_id_idx").on(t.userId),
  })
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "restrict" }),
    date: text("date").notNull(), // YYYY-MM-DD
    amountMinor: integer("amount_minor").notNull(), // negativo = gasto, positivo = ingreso
    payee: varchar("payee", { length: 200 }).notNull().default(""),
    categoryName: varchar("category_name", { length: 120 })
      .notNull()
      .default("Sin asignar"),
    notes: text("notes").notNull().default(""),
    isReceivable: boolean("is_receivable").notNull().default(false),
    dueDate: text("due_date"),
    excluded: boolean("excluded").notNull().default(false),
    splitGroup: varchar("split_group", { length: 80 }),
    splitParentId: uuid("split_parent_id"),
    amountExpression: text("amount_expression"),
    externalId: varchar("external_id", { length: 200 }),
    dedupeHash: varchar("dedupe_hash", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (t) => ({
    userIdx: index("transactions_user_id_idx").on(t.userId),
    userDateIdx: index("transactions_user_date_idx").on(t.userId, t.date),
    userAccountDateIdx: index("transactions_user_account_date_idx").on(
      t.userId,
      t.accountId,
      t.date
    ),
    userCategoryDateIdx: index("transactions_user_category_date_idx").on(
      t.userId,
      t.categoryName,
      t.date
    ),
    userDedupeIdx: index("transactions_user_dedupe_hash_idx").on(
      t.userId,
      t.dedupeHash
    ),
    dedupeUnique: unique("transactions_user_dedupe_hash_unique").on(
      t.userId,
      t.dedupeHash
    ),
  })
);

export const transactionTags = pgTable(
  "transaction_tags",
  {
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pk: unique("transaction_tags_pk").on(t.transactionId, t.tagId),
  })
);

export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
    amountMinor: integer("amount_minor").notNull(), // presupuesto asignado (positivo)
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (t) => ({
    userIdx: index("budgets_user_id_idx").on(t.userId),
    userMonthIdx: index("budgets_user_month_idx").on(t.userId, t.month),
    userCategoryMonthUnique: unique("budgets_user_category_month_unique").on(
      t.userId,
      t.categoryId,
      t.month
    ),
  })
);
