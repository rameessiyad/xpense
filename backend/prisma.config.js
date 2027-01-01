require("dotenv").config({ quiet: true });
const { defineConfig } = require("prisma/config");

module.exports = defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // migrations need a direct (unpooled) connection.
  // Left undefined when unset so that `prisma generate` still works.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
});
