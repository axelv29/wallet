import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let client: ReturnType<typeof postgres> | null = null;
let db: ReturnType<typeof drizzle> | null = null;

export function getDb() {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (!client) {
    client = postgres(process.env.DATABASE_URL, {
      prepare: false,
      max: 1,
    });
    db = drizzle(client, { schema });
  }
  return db;
}

export { schema };
