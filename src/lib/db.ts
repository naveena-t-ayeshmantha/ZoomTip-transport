import { PrismaClient } from "@prisma/client";

/**
 * One Prisma client for the whole server process (survives dev hot-reloads).
 * DATABASE_URL is a MongoDB Atlas connection string, see .env.example.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
