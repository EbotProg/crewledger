import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { fetchWithRetry } from "./fetch-with-retry";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set. See .env.example.");
}

neonConfig.fetchFunction = fetchWithRetry;

export const db = drizzle(neon(databaseUrl), { schema });
