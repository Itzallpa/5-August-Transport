import { prisma } from "@/lib/prisma";
import { fail, ok, readJson, requireDriver } from "@/lib/driver-api";

/** POST /api/driver/push-token { token } — the app registers its FCM token so new jobs can notify the phone. */
export async function POST(request: Request) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  const body = await readJson(request);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token || token.length > 4096) return fail("token ไม่ถูกต้อง");

  // One phone = one driver: drop the token from any other driver who logged in on this phone before.
  await prisma.driver.updateMany({ where: { pushToken: token, NOT: { id: auth.driver.id } }, data: { pushToken: null } });
  await prisma.driver.update({ where: { id: auth.driver.id }, data: { pushToken: token, pushTokenAt: new Date() } });
  return ok({ registered: true });
}

/** DELETE /api/driver/push-token — on logout, stop sending this driver's jobs to the phone. */
export async function DELETE(request: Request) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  await prisma.driver.update({ where: { id: auth.driver.id }, data: { pushToken: null, pushTokenAt: null } });
  return ok({ registered: false });
}
