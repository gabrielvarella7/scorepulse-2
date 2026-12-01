/**
 * Seeds demo data when the database has no editais.
 * Safe for hosted first boot; skips when data already exists.
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("seed-if-empty: DATABASE_URL unset, skip");
    return;
  }

  // Use compiled Prisma client from dependencies
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const count = await prisma.edital.count();
    if (count > 0) {
      console.log(`seed-if-empty: ${count} edital(is) already present, skip`);
      return;
    }
  } catch (err) {
    console.warn("seed-if-empty: count failed, skip", err);
    await prisma.$disconnect();
    return;
  }
  await prisma.$disconnect();

  // Reuse prisma/seed.ts via tsx when available
  const { spawnSync } = await import("node:child_process");
  const result = spawnSync(
    "npx",
    ["tsx", "prisma/seed.ts"],
    { stdio: "inherit", env: process.env },
  );
  if (result.status !== 0) {
    console.warn("seed-if-empty: seed exited", result.status);
    process.exitCode = result.status ?? 1;
  }
}

main().catch((err) => {
  console.warn("seed-if-empty: failed", err);
  process.exitCode = 1;
});
