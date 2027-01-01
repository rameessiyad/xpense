const { prisma } = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");
const { toCategory } = require("../utils/serialize");
const { requireText } = require("../utils/validate");
const DEFAULT_CATEGORIES = require("../config/default-categories");

const findEditableCategory = async (id, userId, action) => {
  const category = await prisma.category.findFirst({ where: { id, userId } });
  if (!category) throw new AppError("Category not found", 404);
  if (category.isDefault) {
    throw new AppError(`Default categories cannot be ${action}`, 400);
  }
  return category;
};

const assertNameAvailable = async (userId, name, ignoreId) => {
  const existing = await prisma.category.findFirst({ where: { userId, name } });
  if (existing && existing.id !== ignoreId) {
    throw new AppError("Category with this name already exists", 400);
  }
};

// only these fields can be set by the client
const pickFields = ({ icon, group }) => ({
  ...(icon && { icon: String(icon) }),
  ...(group && { group: String(group) }),
});

// ─────────────────────────────────────────
// @route   GET /api/v1/category
// @access  Private
// ─────────────────────────────────────────
const getCategories = asyncHandler(async (req, res) => {
  const categories = await prisma.category.findMany({
    where: { userId: req.user.id },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });

  res.status(200).json({
    success: true,
    count: categories.length,
    data: categories.map(toCategory),
  });
});

// ─────────────────────────────────────────
// @route   POST /api/v1/category
// @access  Private
// ─────────────────────────────────────────
const createCategory = asyncHandler(async (req, res) => {
  const name = requireText(req.body.name, "Name");
  await assertNameAvailable(req.user.id, name);

  const category = await prisma.category.create({
    data: { userId: req.user.id, name, ...pickFields(req.body) },
  });

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: toCategory(category),
  });
});

// ─────────────────────────────────────────
// @route   PUT /api/v1/category/:id
// @access  Private
// ─────────────────────────────────────────
const updateCategory = asyncHandler(async (req, res) => {
  const category = await findEditableCategory(
    req.params.id,
    req.user.id,
    "edited",
  );

  const data = pickFields(req.body);
  if (req.body.name !== undefined) {
    data.name = requireText(req.body.name, "Name");
    await assertNameAvailable(req.user.id, data.name, category.id);
  }

  const updated = await prisma.category.update({
    where: { id: category.id },
    data,
  });

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: toCategory(updated),
  });
});

// ─────────────────────────────────────────
// @route   DELETE /api/v1/category/:id
// @access  Private
// ─────────────────────────────────────────
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await findEditableCategory(
    req.params.id,
    req.user.id,
    "deleted",
  );

  const used = await prisma.transaction.count({
    where: { categoryId: category.id },
  });
  if (used > 0) {
    throw new AppError("Category has expenses and cannot be deleted", 400);
  }

  // its budgets are removed with it
  await prisma.category.delete({ where: { id: category.id } });

  res.status(200).json({
    success: true,
    message: "Category deleted successfully",
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
