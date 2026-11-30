export const ADMIN_TOKEN_COOKIE = "admin_token";
export const ADMIN_SESSION_FLAG_COOKIE = "admin_session";

function getSessionSecret(): string {
  return (
    process.env.ADMIN_AUTH_SECRET ||
    process.env.DATABASE_URL ||
    "amd-global-admin-session-secret-v1"
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function getHmacKey(usage: KeyUsage): Promise<CryptoKey> {
  const enc = new TextEncoder().encode(getSessionSecret());
  return crypto.subtle.importKey(
    "raw",
    enc,
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage]
  );
}

export async function signAdminSessionToken(
  email: string,
  maxAgeSeconds: number
): Promise<string> {
  const payload = {
    email: email.toLowerCase().trim(),
    exp: Date.now() + maxAgeSeconds * 1000,
  };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const payloadB64 = toBase64Url(payloadBytes);

  const key = await getHmacKey("sign");
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadB64)
  );
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyAdminSessionToken(
  token?: string | null
): Promise<{ email: string; exp: number } | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  try {
    const key = await getHmacKey("verify");
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(payloadB64)
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(payloadB64);
    if (!payloadBytes) return null;

    const decoded = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      email?: unknown;
      exp?: unknown;
    };
    if (
      typeof decoded.email !== "string" ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }

    return { email: decoded.email, exp: decoded.exp };
  } catch {
    return null;
  }
}
