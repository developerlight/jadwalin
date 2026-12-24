import type { PostgresBinding, PostgresContract } from "@prisma/composer-prisma-cloud/orm";
import type { SecretString } from "@prisma/composer";
import type { Contract } from "../prisma/contract";

/** Klien Prisma ORM 8 penuh, terbangun dari kontrak yang di-emit. */
export type Db = PostgresBinding<PostgresContract<Contract>>["client"];

export interface WebService {
  /** Dependensi service: database Prisma ORM. */
  load(): { db: PostgresBinding<PostgresContract<Contract>> };
  /** Masukan service; rahasia berupa kotak yang dibuka dengan .expose(). */
  input(): { authSecret: SecretString };
}

declare const service: WebService;
export default service;

export declare const dbContract: PostgresContract<Contract>;
