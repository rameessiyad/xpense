const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const connectDB = async () => {
  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    await prisma.$queryRaw`SELECT 1`;
    console.log("PostgreSQL Connected");
  } catch (error) {
    console.error("PostgreSQL connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = { prisma, connectDB };
