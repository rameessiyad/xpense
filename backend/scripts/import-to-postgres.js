// Imports a backups/mongo-*.json export into an EMPTY PostgreSQL database.
// Usage: node scripts/import-to-postgres.js [backup-file]
// Everything runs in one database transaction: it all succeeds or nothing does.
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const { prisma } = require("../src/config/db");
const DEFAULT_CATEGORIES = require("../src/config/default-categories");

const latestBackup = () => {
  const dir = path.join(__dirname, "..", "backups");
  const files = fs.readdirSync(dir).filter((f) => /^mongo-.*\.json$/.test(f));
  if (!files.length) throw new Error("No backup found in backups/");
  return path.join(dir, files.sort().at(-1));
};

const dates = (doc) => ({
  ...(doc.createdAt && { createdAt: new Date(doc.createdAt) }),
  ...(doc.updatedAt && { updatedAt: new Date(doc.updatedAt) }),
});

(async () => {
  const file = process.argv[2] || latestBackup();
  const dump = JSON.parse(fs.readFileSync(file, "utf8"));
  console.log(`Importing ${path.basename(file)}`);

  if ((await prisma.user.count()) > 0) {
    throw new Error("The target database already has users. Nothing imported.");
  }

  // the app tracks expenses only, so income records stay in the backup file
  const isExpense = (doc) => doc.type !== "Income";
  const incomeCategoryIds = new Set(
    dump.categories.filter((c) => !isExpense(c)).map((c) => c._id),
  );
  const categories = dump.categories.filter(isExpense);
  const transactions = dump.transactions.filter(
    (t) => isExpense(t) && !incomeCategoryIds.has(t.categoryId),
  );
  const budgets = dump.budgets.filter(
    (b) => !incomeCategoryIds.has(b.categoryId),
  );

  // accounts without any category cannot add an expense, so give them the defaults
  const withCategories = new Set(categories.map((c) => c.userId));
  const seeded = dump.users
    .filter((u) => !withCategories.has(u._id))
    .flatMap((u) => DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: u._id })));

  await prisma.$transaction(async (tx) => {
    await tx.user.createMany({
      data: dump.users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        password: u.password, // bcrypt hash, copied unchanged
        currency: u.currency,
        ...dates(u),
      })),
    });
    await tx.category.createMany({
      data: [
        ...categories.map((c) => ({
          id: c._id,
          userId: c.userId,
          name: c.name,
          icon: c.icon,
          group: c.group,
          isDefault: c.isDefault,
          ...dates(c),
        })),
        ...seeded,
      ],
    });
    await tx.transaction.createMany({
      data: transactions.map((t) => ({
        id: t._id,
        userId: t.userId,
        categoryId: t.categoryId,
        amount: t.amount,
        note: t.note || null,
        date: new Date(t.date),
        ...dates(t),
      })),
    });
    await tx.budget.createMany({
      data: budgets.map((b) => ({
        id: b._id,
        userId: b.userId,
        categoryId: b.categoryId,
        monthlyLimit: b.monthlyLimit,
        month: Number(b.month),
        year: b.year,
        thresholds: b.thresholds,
        notifiedThresholds: b.notifiedThresholds,
        ...dates(b),
      })),
    });
  });

  console.log({
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    "default categories added": seeded.length,
    transactions: await prisma.transaction.count(),
    budgets: await prisma.budget.count(),
    "income records skipped":
      dump.categories.length -
      categories.length +
      (dump.transactions.length - transactions.length) +
      (dump.budgets.length - budgets.length),
  });
})()
  .catch((err) => {
    console.error("Import failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
