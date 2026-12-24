import "dotenv/config";
import { defineConfig as orm, prisma7Schema, postgres17, postgresDriver } from "@prisma/orm-postgres/config";
import { defineConfig } from "@prisma/composer/config";
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control";
import { nextjsBuild } from "@prisma/composer/nextjs/control";
import { definePrismaConfig } from "prisma/config";

export default definePrismaConfig({
  orm: orm({
    contract: prisma7Schema("prisma/schema.prisma", {
      requiredCapabilities: [...postgres17, ...postgresDriver],
    }),
    output: "src/prisma",
    // Dipakai perintah database seperti `npm run db:migrate`.
    db: { connection: process.env.DATABASE_URL },
  }),
  deploy: defineConfig({
    entry: "./module.mjs",
    extensions: [prismaCloud(), nextjsBuild()],
    state: prismaState(),
  }),
});
