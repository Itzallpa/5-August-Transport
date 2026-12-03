import { prisma } from "@/lib/prisma";
import { ok, requireDriver, serializeJob } from "@/lib/driver-api";

/** GET /api/driver/jobs — open jobs, plus jobs closed within the last 24 hours. */
export async function GET(request: Request) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const jobs = await prisma.job.findMany({
    where: {
      driverId: auth.driver.id,
      OR: [
        { status: { in: ["assigned", "started", "arrived"] } },
        { status: { in: ["completed", "cancelled"] }, updatedAt: { gte: since } },
      ],
    },
    include: { seals: { orderBy: { recordedAt: "asc" } } },
    orderBy: [{ plannedStart: "asc" }, { createdAt: "asc" }],
    take: 200,
  });

  return ok(jobs.map((j) => serializeJob(request, j)));
}
