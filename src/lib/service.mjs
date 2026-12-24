import { compute } from "@prisma/composer-prisma-cloud";
import { postgres, dataContract } from "@prisma/composer-prisma-cloud/orm";
import nextjsBuild from "@prisma/composer/nextjs";
import { type } from "arktype";
import { secretString } from "@prisma/composer/arktype";
import contractJson from "../prisma/contract.json" with { type: "json" };

/** Kontrak data hasil `prisma contract emit`, dipakai ujung dependensi dan ujung resource. */
export const dbContract = dataContract(contractJson);

const service = compute({
  name: "web",
  deps: { db: postgres(dbContract) },
  input: type({ authSecret: secretString() }),
  build: nextjsBuild({ module: import.meta.url, appDir: "../.." }),
});

export default service;
