import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// ------------------------------------------------------------------
// Session secret
// ------------------------------------------------------------------
// Production MUST set SESSION_SECRET (32+ random chars). There is no hard-coded
// fallback: a secret that lives in the source code lets anyone forge admin sessions.
// In development a random per-process secret is used if none is set.
const g = globalThis as Record<string, unknown>;
if (!g.__devSessionSecret) g.__devSessionSecret = crypto.randomBytes(32).toString("hex");
const devSecret = g.__devSessionSecret as string;

function getSessionSecret(): string | null {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") return devSecret;
  console.error(
    "[security] SESSION_SECRET is missing or shorter than 32 characters. Admin login is disabled until it is set."
  );
  return null;
}

export const SESSION_COOKIE = "admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

/** Cookie options shared by login / password change. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

// ------------------------------------------------------------------
// Passwords
// ------------------------------------------------------------------
export const MIN_PASSWORD_LENGTH = 8;

/** Returns an error message if the password is too weak, otherwise null. */
export function passwordPolicyError(password: string): string | null {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return `รหัสผ่านต้องมีความยาวอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`;
  }
  if (password.length > 128) return "รหัสผ่านยาวเกินไป";
  const common = ["admin123", "password", "12345678", "123456789", "qwerty123", "11111111"];
  if (common.includes(password.toLowerCase())) return "รหัสผ่านนี้คาดเดาง่ายเกินไป กรุณาตั้งรหัสใหม่";
  return null;
}

/**
 * Hash a password using scrypt with a unique cryptographically random salt.
 * Format: "salt_hex:hash_hex"
 */
export async function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString("hex")}`);
    });
  });
}

function safeEqualStrings(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/**
 * Verify a plaintext password against a stored hash.
 * Legacy plain-text rows are still accepted (constant-time) so they can be
 * upgraded to scrypt on the next successful login.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !password) return false;

  if (storedHash.includes(":")) {
    const [salt, key] = storedHash.split(":");
    return new Promise((resolve) => {
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) return resolve(false);
        const keyBuffer = Buffer.from(key, "hex");
        if (keyBuffer.length !== derivedKey.length) return resolve(false);
        resolve(crypto.timingSafeEqual(derivedKey, keyBuffer));
      });
    });
  }

  return safeEqualStrings(password, storedHash);
}

// ------------------------------------------------------------------
// Session tokens
// ------------------------------------------------------------------
// Format: "v2.<userId>.<expiresAtUnix>.<hmac>"
// The HMAC also covers a fingerprint of the password hash, so changing a
// password immediately invalidates every other session of that user.
function passwordFingerprint(passwordHash: string): string {
  return crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 32);
}

function signPayload(secret: string, userId: string, exp: number, pwHash: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`v2.${userId}.${exp}.${passwordFingerprint(pwHash)}`)
    .digest("hex");
}

/** Create a signed, expiring session token. Returns null if no secret is configured. */
export function signSessionToken(user: { id: string; passwordHash: string }): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  return `v2.${user.id}.${exp}.${signPayload(secret, user.id, exp, user.passwordHash)}`;
}

/** Parse a token's shape (no trust implied). */
function parseSessionToken(token: string): { userId: string; exp: number; sig: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v2") return null;
  const [, userId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || !/^[0-9a-f]{64}$/.test(sig)) return null;
  return { userId, exp, sig };
}

/**
 * Authorize an admin request from cookies.
 * Checks token shape, expiry, signature (incl. password fingerprint) and that the user still exists.
 */
export async function requireAdminAuth() {
  const deny = (error: string) => ({ authorized: false as const, user: null, error });

  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return deny("กรุณาเข้าสู่ระบบก่อนดำเนินการ (Unauthorized)");

  const parsed = parseSessionToken(raw);
  if (!parsed) return deny("เซสชันไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่ (Invalid Session)");
  if (parsed.exp < Math.floor(Date.now() / 1000)) {
    return deny("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่ (Session Expired)");
  }

  const secret = getSessionSecret();
  if (!secret) return deny("ระบบยังไม่ได้ตั้งค่า SESSION_SECRET");

  const user = await prisma.adminUser.findUnique({
    where: { id: parsed.userId },
    select: { id: true, username: true, role: true, passwordHash: true },
  });
  if (!user) return deny("เซสชันไม่ถูกต้องหรือหมดอายุ (Invalid Session)");

  const expected = Buffer.from(signPayload(secret, user.id, parsed.exp, user.passwordHash), "hex");
  const given = Buffer.from(parsed.sig, "hex");
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
    return deny("เซสชันไม่ถูกต้องหรือหมดอายุ (Invalid Session)");
  }

  return {
    authorized: true as const,
    user: { id: user.id, username: user.username, role: user.role },
    error: null,
  };
}

/** Roles allowed to manage other admin accounts. */
export function canManageUsers(role: string | null | undefined): boolean {
  const r = (role || "").toUpperCase();
  return r === "SUPERADMIN" || r === "ADMIN";
}

/** Best-effort client IP for rate limiting (behind a proxy / Cloudflare). */
export function clientIpFrom(h: { get(name: string): string | null }): string {
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown-ip"
  );
}

/**
 * In-memory sliding window rate limiter
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit: number = 20,
  windowMs: number = 60 * 1000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  record.count += 1;
  return { allowed: true, remaining: limit - record.count };
}

// Clean up old rate limit records every 5 minutes safely
if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, val] of rateLimitMap.entries()) {
      if (now > val.resetAt) rateLimitMap.delete(key);
    }
  }, 5 * 60 * 1000);
  (timer as { unref?: () => void }).unref?.();
}

// Re-export anti-scraping functions from dedicated edge-compatible module
export {
  INTERNAL_CLIENT_HEADER,
  isScraperUserAgent,
  isAllowedOrigin,
  validateAntiScraping,
} from "./anti-scraping";


