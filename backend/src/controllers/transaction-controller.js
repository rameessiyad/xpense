const { prisma } = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");
const { toTransaction, sumAmounts } = require("../utils/serialize");
const { getSpentThisMonth } = require("../utils/spending");
const {
  parseAmount,
  parseDate,
  parseInteger,
} = require("../utils/validate");

const withCategory = { category: true };

const assertOwnCategory = async (categoryId, userId) => {
  const category = await prisma.category.findFirst({
    where: { id: String(categoryId), userId },
  });
  if (!category) throw new AppError("Category not found", 404);
};

const findOwnTransaction = async (id, userId) => {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: withCategory,
  });
  if (!transaction) throw new AppError("Transaction not found", 404);
  return transaction;
};

// ─────────────────────────────────────────
// helper — check budget threshold after
// every new transaction and notify
// ─────────────────────────────────────────
const checkBudgetThreshold = async (userId) => {
  const now = new Date();

  //get overall monthly budget
  const budget = await prisma.budget.findFirst({
    where: {
      userId,
      categoryId: null,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    },
  });
  if (!budget) return;

  const totalSpent = await getSpentThisMonth(userId, null, now);
  const limit = Number(budget.monthlyLimit);
  const percentage = (totalSpent / limit) * 100;

  // check which thresholds are newly crossed
  const crossed = budget.thresholds.filter(
    (t) => percentage >= t && !budget.notifiedThresholds.includes(t),
  );
  if (crossed.length === 0) return;

  // mark thresholds as notified
  await prisma.budget.update({
    where: { id: budget.id },
    data: { notifiedThresholds: { push: crossed } },
  });

  // TODO: send push notification here via Expo Notifications / FCM
  console.log(
    `🔔 Notification: Only ₹${(limit - totalSpent).toFixed(0)} left to reach your monthly limit`,
  );
};

// ─────────────────────────────────────────
// @route   GET /api/v1/transaction
// @access  Private
// ─────────────────────────────────────────
const getTransactions = asyncHandler(async (req, res) => {
  const { categoryId, startDate, endDate } = req.query;
  const limit = parseInteger(req.query.limit ?? 20, "limit", 1, 1000);
  const page = parseInteger(req.query.page ?? 1, "page", 1, 1000000);

  const where = {
    userId: req.user.id,
    ...(categoryId && { categoryId: String(categoryId) }),
    ...((startDate || endDate) && {
      date: {
        ...(startDate && { gte: parseDate(startDate) }),
        ...(endDate && { lte: parseDate(endDate) }),
      },
    }),
  };

  const [transactions, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      include: withCategory,
      orderBy: { date: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  res.status(200).json({
    success: true,
    count: transactions.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    data: transactions.map(toTransaction),
  });
});

// ─────────────────────────────────────────
// @route   GET /api/v1/transaction/today
// @access  Private
// ─────────────────────────────────────────
const getTodayTransactions = asyncHandler(async (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const transactions = await prisma.transaction.findMany({
    where: { userId: req.user.id, date: { gte: start, lte: end } },
    include: withCategory,
    orderBy: { date: "desc" },
  });

  res.status(200).json({
    success: true,
    todayTotal: sumAmounts(transactions),
    count: transactions.length,
    data: transactions.map(toTransaction),
  });
});

// ─────────────────────────────────────────
// @route   GET /api/v1/transaction/month-to-date
// @access  Private
// ─────────────────────────────────────────
const getMonthToDate = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const transactions = await prisma.transaction.findMany({
    where: { userId: req.user.id, date: { gte: startOfMonth, lte: now } },
    include: withCategory,
    orderBy: { date: "desc" },
  });

  // group by day (already sorted newest first)
  const dayMap = new Map();
  transactions.forEach((t) => {
    const day = t.date.toISOString().slice(0, 10);
    dayMap.set(day, [...(dayMap.get(day) ?? []), t]);
  });
  const dailyBreakdown = [...dayMap].map(([date, items]) => ({
    date,
    total: sumAmounts(items),
  }));

  res.status(200).json({
    success: true,
    monthTotal: sumAmounts(transactions),
    dailyBreakdown,
    data: transactions.map(toTransaction),
  });
});

// ─────────────────────────────────────────
// @route   GET /api/v1/transaction/:id
// @access  Private
// ─────────────────────────────────────────
const getTransaction = asyncHandler(async (req, res) => {
  const transaction = await findOwnTransaction(req.params.id, req.user.id);

  res.status(200).json({ success: true, data: toTransaction(transaction) });
});

// ─────────────────────────────────────────
// @route   POST /api/v1/transaction
// @access  Private
// ─────────────────────────────────────────
const createTransaction = asyncHandler(async (req, res) => {
  const { categoryId, amount, note, date } = req.body;

  if (!categoryId || !amount) {
    throw new AppError("Category and amount are required", 400);
  }
  await assertOwnCategory(categoryId, req.user.id);

  const transaction = await prisma.transaction.create({
    data: {
      userId: req.user.id,
      categoryId: String(categoryId),
      amount: parseAmount(amount),
      note: note ? String(note) : null,
      date: date ? parseDate(date) : new Date(),
    },
    include: withCategory,
  });

  // check budget threshold after every expense
  await checkBudgetThreshold(req.user.id);

  res.status(201).json({
    success: true,
    message: "Transaction added successfully",
    data: toTransaction(transaction),
  });
});

// ─────────────────────────────────────────
// @route   PUT /api/v1/transaction/:id
// @access  Private
// ─────────────────────────────────────────
const updateTransaction = asyncHandler(async (req, res) => {
  const { categoryId, amount, note, date } = req.body;
  const transaction = await findOwnTransaction(req.params.id, req.user.id);

  if (categoryId !== undefined) {
    await assertOwnCategory(categoryId, req.user.id);
  }

  const updated = await prisma.transaction.update({
    where: { id: transaction.id },
    data: {
      ...(categoryId !== undefined && { categoryId: String(categoryId) }),
      ...(amount !== undefined && { amount: parseAmount(amount) }),
      ...(note !== undefined && { note: note ? String(note) : null }),
      ...(date !== undefined && { date: parseDate(date) }),
    },
    include: withCategory,
  });

  res.status(200).json({
    success: true,
    message: "Transaction updated successfully",
    data: toTransaction(updated),
  });
});

// ─────────────────────────────────────────
// @route   DELETE /api/v1/transaction/:id
// @access  Private
// ─────────────────────────────────────────
const deleteTransaction = asyncHandler(async (req, res) => {
  const transaction = await findOwnTransaction(req.params.id, req.user.id);
  await prisma.transaction.delete({ where: { id: transaction.id } });

  res.status(200).json({
    success: true,
    message: "Transaction deleted successfully",
  });
});

module.exports = {
  getTransactions,
  getTodayTransactions,
  getMonthToDate,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
