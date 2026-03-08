import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const datasourceUrl = process.env.DATABASE_URL || "file:./dev.db";
const adapter = new PrismaBetterSqlite3({
  url: datasourceUrl,
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter });

// 始终缓存全局实例，避免 Docker 频繁重启导致连接数过多
if (process.env.NODE_ENV === "production") {
  globalForPrisma.prisma = prisma;
}
