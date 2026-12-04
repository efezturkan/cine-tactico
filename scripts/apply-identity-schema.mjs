#!/usr/bin/env node
// Kimlik şemasını Neon'a uygular (idempotent). Kullanım: DATABASE_URL_UNPOOLED=... node scripts/apply-identity-schema.mjs
import fs from "node:fs";
import { Pool } from "@neondatabase/serverless";
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL(_UNPOOLED) yok"); process.exit(1); }
const sql = fs.readFileSync(new URL("../src/web/identity/server/schema.sql", import.meta.url), "utf8");
const pool = new Pool({ connectionString: url, max: 1 });
try {
  await pool.query(sql);
  const r = await pool.query("select table_name from information_schema.tables where table_schema='public' order by 1");
  console.log("tablolar:", r.rows.map((x) => x.table_name).join(", "));
} finally { await pool.end(); }
