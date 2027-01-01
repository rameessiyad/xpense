const { prisma } = require("../config/db");

// total spent by a user since the start of the month, optionally for one category
const getSpentThisMonth = async (userId, categoryId, now = new Date()) => {
  const result = await prisma.transaction.aggregate({
    where: {
      userId,
      ...(categoryId && { categoryId }),
      date: { gte: new Date(now.getFullYear(), now.getMonth(), 1), lte: now },
    },
    _sum: { amount: true },
  });
  return Number(result._sum.amount ?? 0);
};

module.exports = { getSpentThisMonth };
