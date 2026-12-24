import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import service, { dbContract } from "./src/lib/service.mjs";

export default appRoot("peaceful-teal-tiger", ({ provision }) => {
  const authSecret = provision(variable.secret({ name: "AUTH_SECRET" })); // Menandatangani sesi login NextAuth.
  const database = provision(
    postgres({
      name: "database",
      contract: dbContract,
      config: "./prisma.config.ts",
      targetRef: "@contract",
    }),
  );
  provision(service, { deps: { db: database }, input: { authSecret } });
});
