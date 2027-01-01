const { prisma } = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");
const { toBudget } = require("../utils/serialize");
const { getSpentThisMonth } = require("../utils/spending");
const { parseAmount, parseInteger } = require("../utils/validate");

const parseThresholds = (thresholds) => {
  if (!Array.isArray(thresholds)) {
    throw new AppError("Thresholds must be a list of percentages", 400);
  }
  return thresholds.map((t) => parseInteger(t, "threshold", 1, 1000));
};

const findOwnBudget = async (id, userId) => {
  const budget = await prisma.budget.findFirst({ where: { id, userId } });
  if (!budget) throw new AppError("Budget not found", 404);
  return budget;
};

// ─────────────────────────────────────────
// @route   GET /api/v1/budget
// @access  Private
// ─────────────────────────────────────────
const getBudgets = asyncHandler(async (req, res) => {
  const now = new Date();

  const budgets = await prisma.budget.findMany({
    where: {
      userId: req.user.id,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    },
    include: { category: true },
  });

  // for each budget calculate spent amount
  const budgetsWithSpent = await Promise.all(
    budgets.map(async (budget) => {
      const spent = await getSpentThisMonth(req.user.id, budget.categoryId, now);
      const limit = Number(budget.monthlyLimit);

      return {
        ...toBudget(budget),
        spent,
        remaining: Math.round((limit - spent) * 100) / 100,
        percentage: Math.round((spent / limit) * 100),
      };
    }),
  );

  res.status(200).json({ success: true, data: budgetsWithSpent });
});

// ─────────────────────────────────────────
// @route   POST /api/v1/budget
// @access  Private
// ─────────────────────────────────────────
const createBudget = asyncHandler(async (req, res) => {
  const { categoryId, monthlyLimit, month, year, thresholds } = req.body;
  const now = new Date();

  const data = {
    userId: req.user.id,
    categoryId: categoryId ? String(categoryId) : null,
    monthlyLimit: parseAmount(monthlyLimit, "Monthly limit"),
    month: month ? parseInteger(month, "month", 1, 12) : now.getMonth() + 1,
    year: year ? parseInteger(year, "year", 2000, 9999) : now.getFullYear(),
    ...(thresholds && { thresholds: parseThresholds(thresholds) }),
  };

  if (data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, userId: req.user.id },
    });
    if (!category) throw new AppError("Category not found", 404);
  }

  // check if budget already exists for this month
  const existing = await prisma.budget.findFirst({
    where: {
      userId: data.userId,
      categoryId: data.categoryId,
      month: data.month,
      year: data.year,
    },
  });
  if (existing) {
    throw new AppError(
      "Budget already exists for this month. Use update instead.",
      400,
    );
  }

  const budget = await prisma.budget.create({ data });

  res.status(201).json({
    success: true,
    message: "Budget created successfully",
    data: toBudget(budget),
  });
});

// ─────────────────────────────────────────
// @route   PUT /api/v1/budget/:id
// @access  Private
// ─────────────────────────────────────────
const updateBudget = asyncHandler(async (req, res) => {
  const { monthlyLimit, thresholds } = req.body;
  const budget = await findOwnBudget(req.params.id, req.user.id);

  const updated = await prisma.budget.update({
    where: { id: budget.id },
    data: {
      ...(monthlyLimit !== undefined && {
        monthlyLimit: parseAmount(monthlyLimit, "Monthly limit"),
      }),
      ...(thresholds !== undefined && {
        thresholds: parseThresholds(thresholds),
      }),
      notifiedThresholds: [], // reset notifications on limit change
    },
  });

  res.status(200).json({
    success: true,
    message: "Budget updated successfully",
    data: toBudget(updated),
  });
});

// ─────────────────────────────────────────
// @route   DELETE /api/v1/budget/:id
// @access  Private
// ─────────────────────────────────────────
const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await findOwnBudget(req.params.id, req.user.id);
  await prisma.budget.delete({ where: { id: budget.id } });

  res.status(200).json({
    success: true,
    message: "Budget deleted successfully",
  });
});

module.exports = { getBudgets, createBudget, updateBudget, deleteBudget };
