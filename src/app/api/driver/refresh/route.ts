import { fail, ok, requireDriver, signDriverToken } from "@/lib/driver-api";

/**
 * POST /api/driver/refresh — swap a still-valid token for a fresh 30-day one.
 * The app calls this about once a day, so a driver who keeps using the app is never logged out
 * (app updates included). A password reset or a deactivated account still ends the session.
 */
export async function POST(request: Request) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  const token = signDriverToken(auth.driver);
  if (!token) return fail("ระบบยังไม่พร้อมใช้งาน กรุณาติดต่อเจ้าหน้าที่", 503);
  return ok({ token });
}
