import { PrismaClient } from "@prisma/client";

const RETRYABLE_DB_ERROR_PATTERNS = [
  "kind: Closed",
  "Error in PostgreSQL connection",
  "Connection reset",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "Server has closed the connection",
  "Can't reach database server",
  "prepared statement",
];

const RETRYABLE_PRISMA_CODES = new Set(["P1001", "P1008", "P1017", "P2024"]);

function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const errObj = error as { code?: unknown; message?: unknown };
  if (typeof errObj.code === "string" && RETRYABLE_PRISMA_CODES.has(errObj.code)) {
    return true;
  }
  const msg = typeof errObj.message === "string" ? errObj.message : String(error);
  return RETRYABLE_DB_ERROR_PATTERNS.some((p) => msg.includes(p));
}

function createExtendedPrismaClient() {
  const baseClient = new PrismaClient({
    log: [
      { emit: "stdout", level: "warn" },
      { emit: "event", level: "error" },
    ],
  });

  baseClient.$on("error", (event) => {
    // Neon / PgBouncer routinely closes idle TCP sockets in the background;
    // Prisma and the query retry wrapper below reconnect automatically on the next query.
    if (event.message.includes("Error in PostgreSQL connection: Error { kind: Closed")) {
      return;
    }
    console.error("[Prisma Error]:", event.message);
  });

  return baseClient.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          try {
            return await query(args);
          } catch (error) {
            if (!isTransientDbError(error)) {
              throw error;
            }
            try {
              await baseClient.$disconnect();
            } catch {
              /* ignore disconnect failure */
            }
            await new Promise((resolve) => setTimeout(resolve, 150));
            await baseClient.$connect();
            return await query(args);
          }
        },
      },
    },
  });
}

type ExtendedPrismaClient = ReturnType<typeof createExtendedPrismaClient>;

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined;
};

export const prisma: ExtendedPrismaClient =
  globalForPrisma.prisma ?? createExtendedPrismaClient();

globalForPrisma.prisma = prisma;
