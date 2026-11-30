import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ADMIN_TOKEN_COOKIE, verifyAdminSessionToken } from "@/lib/admin-session";

export const ADMIN_CREDENTIALS_KEY = "admin_credentials";

export interface StoredAdminCredentials {
  email: string;
  passwordHash: string;
  updatedAt?: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const actualBuf = scryptSync(password, salt, 64);
    if (actualBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

export async function getAdminCredentials(): Promise<StoredAdminCredentials | null> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: ADMIN_CREDENTIALS_KEY },
  });

  if (setting?.value) {
    try {
      const parsed = JSON.parse(setting.value) as Partial<StoredAdminCredentials>;
      if (parsed.email && parsed.passwordHash) {
        return {
          email: parsed.email.toLowerCase().trim(),
          passwordHash: parsed.passwordHash,
          updatedAt: parsed.updatedAt,
        };
      }
    } catch {
      // Fall through to env fallback if malformed
    }
  }

  // Optional env-based fallback only if DB row does not exist
  const envEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const envPassword = process.env.ADMIN_PASSWORD;
  if (envEmail && envPassword) {
    return {
      email: envEmail,
      passwordHash: hashPassword(envPassword),
    };
  }

  return null;
}

export async function saveAdminCredentials(
  email: string,
  newPassword?: string
): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await getAdminCredentials();

  let passwordHash = existing?.passwordHash || "";
  if (newPassword && newPassword.length > 0) {
    passwordHash = hashPassword(newPassword);
  }

  if (!passwordHash) {
    throw new Error("Cannot save admin credentials without an existing or new password.");
  }

  const valueString = JSON.stringify({
    email: normalizedEmail,
    passwordHash,
    updatedAt: new Date().toISOString(),
  });

  await prisma.systemSetting.upsert({
    where: { key: ADMIN_CREDENTIALS_KEY },
    update: { value: valueString },
    create: {
      id: ADMIN_CREDENTIALS_KEY,
      key: ADMIN_CREDENTIALS_KEY,
      value: valueString,
    },
  });
}

/**
 * Node.js runtime guard for /api/admin/* route handlers.
 * Always verifies full HMAC signature against runtime env secrets.
 */
export async function requireAdminAuth(): Promise<NextResponse | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value;
  const session = await verifyAdminSessionToken(token);
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Please sign in again." },
      { status: 401 }
    );
  }
  return null;
}
