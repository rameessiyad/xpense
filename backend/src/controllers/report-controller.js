const { prisma } = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const { sumAmounts } = require("../utils/serialize");
const { parseInteger } = require("../utils/validate");

// week of the year, Sunday based, in UTC (days before the first Sunday are 0)
const weekOfYear = (date) => {
  const dayOfYear =
    Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86400000) + 1;
  return Math.floor((dayOfYear + 6 - date.getUTCDay()) / 7);
};

const groupBy = (items, getKey) => {
  const groups = new Map();
  for (const item of items) {
    const key = getKey(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups];
};

// ─────────────────────────────────────────
// @route   GET /api/v1/report/monthly
// @access  Private
// ─────────────────────────────────────────
const getMonthlyReport = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month
    ? parseInteger(req.query.month, "month", 1, 12)
    : now.getMonth() + 1;
  const year = req.query.year
    ? parseInteger(req.query.year, "year", 2000, 9999)
    : now.getFullYear();

  const expenses = await prisma.transaction.findMany({
    where: {
      userId: req.user.id,
      date: { gte: new Date(year, month - 1, 1), lt: new Date(year, month, 1) },
    },
    include: { category: true },
    orderBy: { date: "asc" },
  });

  const totalExpense = sumAmounts(expenses);
  const avgPerDay = Math.round(
    totalExpense / new Date(year, month, 0).getDate(),
  );

  // category group wise breakdown
  const categoryBreakdown = groupBy(expenses, (t) => t.category.group)
    .map(([group, items]) => {
      const amount = sumAmounts(items);
      return {
        group,
        amount,
        count: items.length,
        icon: items[0].category.icon,
        percentage:
          totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  // weekly breakdown
  const weeklyBreakdown = groupBy(expenses, (t) => weekOfYear(t.date)).map(
    ([week, items]) => ({ _id: week, total: sumAmounts(items) }),
  );

  res.status(200).json({
    success: true,
    month,
    year,
    totalExpense,
    totalCount: expenses.length,
    avgPerDay,
    categoryBreakdown,
    weeklyBreakdown,
  });
});

// ─────────────────────────────────────────
// @route   GET /api/v1/report/weekly
// @access  Private
// ─────────────────────────────────────────
const getWeeklyReport = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - 6);
  start.setHours(0, 0, 0, 0);

  const expenses = await prisma.transaction.findMany({
    where: { userId: req.user.id, date: { gte: start, lte: now } },
    orderBy: { date: "asc" },
  });

  const dailyBreakdown = groupBy(expenses, (t) =>
    t.date.toISOString().slice(0, 10),
  ).map(([day, items]) => ({
    _id: day,
    total: sumAmounts(items),
    count: items.length,
  }));

  res.status(200).json({ success: true, dailyBreakdown });
});

module.exports = { getMonthlyReport, getWeeklyReport };
