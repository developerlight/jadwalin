import "dotenv/config";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "../src/prisma/contract";
import contractJson from "../src/prisma/contract.json";

/** Klien Prisma ORM 8 untuk skrip (seed/demo), membaca DATABASE_URL seperti sebelumnya. */
export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env["DATABASE_URL"]!,
});

export type ScriptDb = typeof db;
