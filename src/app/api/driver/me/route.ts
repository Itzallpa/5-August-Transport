import { prisma } from "@/lib/prisma";
import { ok, requireDriver, serializeDriver } from "@/lib/driver-api";

/** GET /api/driver/me — the driver's own profile (entered by admin) plus work stats for the app's profile page. */
export async function GET(request: Request) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  const d = auth.driver;

  // Month boundaries in Thailand time (UTC+7).
  const nowTh = new Date(Date.now() + 7 * 3600 * 1000);
  const monthStart = new Date(Date.UTC(nowTh.getUTCFullYear(), nowTh.getUTCMonth(), 1) - 7 * 3600 * 1000);

  const [completedJobs, completedThisMonth, sealsUploaded] = await Promise.all([
    prisma.job.count({ where: { driverId: d.id, status: "completed" } }),
    prisma.job.count({ where: { driverId: d.id, status: "completed", completedAt: { gte: monthStart } } }),
    prisma.jobSeal.count({ where: { driverId: d.id } }),
  ]);

  return ok({ ...serializeDriver(d), stats: { completedJobs, completedThisMonth, sealsUploaded } });
}
