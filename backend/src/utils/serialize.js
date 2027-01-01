// Keeps the response shape the app already expects:
// `_id` instead of `id`, and `categoryId` holding the category when loaded.

const toCategory = ({ id, ...category }) => ({ _id: id, ...category });

const toCategoryRef = (category) => ({
  _id: category.id,
  name: category.name,
  icon: category.icon,
  group: category.group,
});

const toTransaction = ({ id, category, amount, categoryId, ...rest }) => ({
  _id: id,
  ...rest,
  categoryId: category ? toCategoryRef(category) : categoryId,
  amount: Number(amount),
});

const toBudget = ({ id, category, monthlyLimit, categoryId, ...rest }) => ({
  _id: id,
  ...rest,
  categoryId: category ? toCategoryRef(category) : categoryId,
  monthlyLimit: Number(monthlyLimit),
});

// add money values in paise to avoid floating point drift
const sumAmounts = (transactions) =>
  transactions.reduce((sum, t) => sum + Math.round(Number(t.amount) * 100), 0) /
  100;

module.exports = { toCategory, toTransaction, toBudget, sumAmounts };
