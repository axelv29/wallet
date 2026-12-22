CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"type" varchar(20) DEFAULT 'liquid' NOT NULL,
	"currency" varchar(3) DEFAULT 'ARS' NOT NULL,
	"balance_minor" integer DEFAULT 0 NOT NULL,
	"excluded" boolean DEFAULT false NOT NULL,
	"card_closing_day" integer,
	"card_due_day" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"month" varchar(7) NOT NULL,
	"amount_minor" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "budgets_user_category_month_unique" UNIQUE("user_id","category_id","month")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"icon" varchar(60) DEFAULT 'tag' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"color" varchar(20) DEFAULT '#c2410c' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaction_tags" (
	"transaction_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "transaction_tags_pk" UNIQUE("transaction_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"date" text NOT NULL,
	"amount_minor" integer NOT NULL,
	"payee" varchar(200) DEFAULT '' NOT NULL,
	"category_name" varchar(120) DEFAULT 'Sin asignar' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"is_receivable" boolean DEFAULT false NOT NULL,
	"due_date" text,
	"excluded" boolean DEFAULT false NOT NULL,
	"split_group" varchar(80),
	"split_parent_id" uuid,
	"amount_expression" text,
	"external_id" varchar(200),
	"dedupe_hash" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transactions_user_dedupe_hash_unique" UNIQUE("user_id","dedupe_hash")
);
--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_tags" ADD CONSTRAINT "transaction_tags_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_tags" ADD CONSTRAINT "transaction_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_user_id_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "budgets_user_id_idx" ON "budgets" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "budgets_user_month_idx" ON "budgets" USING btree ("user_id","month");--> statement-breakpoint
CREATE INDEX "categories_user_id_idx" ON "categories" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tags_user_id_idx" ON "tags" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transactions_user_id_idx" ON "transactions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transactions_user_date_idx" ON "transactions" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "transactions_user_account_date_idx" ON "transactions" USING btree ("user_id","account_id","date");--> statement-breakpoint
CREATE INDEX "transactions_user_category_date_idx" ON "transactions" USING btree ("user_id","category_name","date");--> statement-breakpoint
CREATE INDEX "transactions_user_dedupe_hash_idx" ON "transactions" USING btree ("user_id","dedupe_hash");

--> statement-breakpoint
ALTER TABLE "accounts" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "accounts_select_own" ON "accounts" FOR SELECT USING ("user_id" = auth.uid());
CREATE POLICY "accounts_insert_own" ON "accounts" FOR INSERT WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "accounts_update_own" ON "accounts" FOR UPDATE USING ("user_id" = auth.uid()) WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "accounts_delete_own" ON "accounts" FOR DELETE USING ("user_id" = auth.uid());

--> statement-breakpoint
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories_select_own" ON "categories" FOR SELECT USING ("user_id" = auth.uid());
CREATE POLICY "categories_insert_own" ON "categories" FOR INSERT WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "categories_update_own" ON "categories" FOR UPDATE USING ("user_id" = auth.uid()) WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "categories_delete_own" ON "categories" FOR DELETE USING ("user_id" = auth.uid());

--> statement-breakpoint
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tags_select_own" ON "tags" FOR SELECT USING ("user_id" = auth.uid());
CREATE POLICY "tags_insert_own" ON "tags" FOR INSERT WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "tags_update_own" ON "tags" FOR UPDATE USING ("user_id" = auth.uid()) WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "tags_delete_own" ON "tags" FOR DELETE USING ("user_id" = auth.uid());

--> statement-breakpoint
ALTER TABLE "transactions" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transactions_select_own" ON "transactions" FOR SELECT USING ("user_id" = auth.uid());
CREATE POLICY "transactions_insert_own" ON "transactions" FOR INSERT WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "transactions_update_own" ON "transactions" FOR UPDATE USING ("user_id" = auth.uid()) WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "transactions_delete_own" ON "transactions" FOR DELETE USING ("user_id" = auth.uid());

--> statement-breakpoint
ALTER TABLE "transaction_tags" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transaction_tags_select_own" ON "transaction_tags" FOR SELECT USING (
  EXISTS (SELECT 1 FROM "transactions" WHERE "transactions"."id" = "transaction_tags"."transaction_id" AND "transactions"."user_id" = auth.uid())
);
CREATE POLICY "transaction_tags_insert_own" ON "transaction_tags" FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM "transactions" WHERE "transactions"."id" = "transaction_tags"."transaction_id" AND "transactions"."user_id" = auth.uid())
);
CREATE POLICY "transaction_tags_update_own" ON "transaction_tags" FOR UPDATE USING (
  EXISTS (SELECT 1 FROM "transactions" WHERE "transactions"."id" = "transaction_tags"."transaction_id" AND "transactions"."user_id" = auth.uid())
);
CREATE POLICY "transaction_tags_delete_own" ON "transaction_tags" FOR DELETE USING (
  EXISTS (SELECT 1 FROM "transactions" WHERE "transactions"."id" = "transaction_tags"."transaction_id" AND "transactions"."user_id" = auth.uid())
);

--> statement-breakpoint
ALTER TABLE "budgets" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "budgets_select_own" ON "budgets" FOR SELECT USING ("user_id" = auth.uid());
CREATE POLICY "budgets_insert_own" ON "budgets" FOR INSERT WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "budgets_update_own" ON "budgets" FOR UPDATE USING ("user_id" = auth.uid()) WITH CHECK ("user_id" = auth.uid());
CREATE POLICY "budgets_delete_own" ON "budgets" FOR DELETE USING ("user_id" = auth.uid());