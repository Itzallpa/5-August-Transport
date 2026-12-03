import { prisma } from "@/lib/prisma";
import { verifyPassword, checkRateLimit, clientIpFrom } from "@/lib/security";
import { ok, fail, readJson, signDriverToken, serializeDriver } from "@/lib/driver-api";

// Used when the username does not exist, so a miss costs the same scrypt time as a hit.
const DUMMY_HASH = "00000000000000000000000000000000:" + "0".repeat(128);

/** POST /api/driver/login  { username, password, deviceId? } */
export async function POST(request: Request) {
  const body = await readJson(request);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const deviceId = typeof body?.deviceId === "string" ? body.deviceId.trim().slice(0, 128) || null : null;

  if (!username || !password) return fail("กรุณากรอกรหัสคนขับและรหัสผ่าน");
  if (username.length > 64 || password.length > 128) return fail("รหัสคนขับหรือรหัสผ่านไม่ถูกต้อง", 401);

  const ip = clientIpFrom(request.headers);
  const byIp = checkRateLimit(`driver-login-ip:${ip}`, 20, 10 * 60 * 1000);
  const byUser = checkRateLimit(`driver-login-user:${username.toUpperCase()}`, 8, 10 * 60 * 1000);
  if (!byIp.allowed || !byUser.allowed) {
    return fail("พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอ 10 นาทีแล้วลองใหม่", 429);
  }

  // username = driver code (case-insensitive) or phone number (digits only)
  const phoneDigits = username.replace(/\D/g, "");
  const driver = await prisma.driver.findFirst({
    where: {
      OR: [{ code: username.toUpperCase() }, ...(phoneDigits.length >= 9 ? [{ phone: phoneDigits }] : [])],
    },
  });

  const valid = await verifyPassword(password, driver?.passwordHash ?? DUMMY_HASH);
  if (!driver || !valid) return fail("รหัสคนขับหรือรหัสผ่านไม่ถูกต้อง", 401);
  if (!driver.isActive) return fail("บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อเจ้าหน้าที่", 403);

  const token = signDriverToken(driver);
  if (!token) return fail("ระบบยังไม่พร้อมใช้งาน กรุณาติดต่อเจ้าหน้าที่", 503);

  await prisma.driver.update({
    where: { id: driver.id },
    data: { lastLoginAt: new Date(), ...(deviceId ? { deviceId } : {}) },
  });

  return ok({ token, driver: serializeDriver(driver) });
}
