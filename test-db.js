require("dotenv").config();
const { PrismaClient } = require("@prisma/client");

(async () => {
  const prisma = new PrismaClient();
  try {
    const r = await prisma.$queryRaw`SELECT 1 as ok`;
    console.log("DB OK:", r);
  } catch (e) {
    console.error("DB FAIL:", e);
  } finally {
    await prisma.$disconnect();
  }
})();
