import { prisma } from "@/lib/prisma";
import { ok, fail, requireDriver, serializeJob } from "@/lib/driver-api";

/** GET /api/driver/jobs/{id} — one job of the logged-in driver, with all seals. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;

  const { id } = await params;
  const job = await prisma.job.findFirst({
    where: { id, driverId: auth.driver.id },
    include: { seals: { orderBy: { recordedAt: "asc" } } },
  });
  if (!job) return fail("ไม่พบงานนี้ หรืองานนี้ไม่ได้มอบหมายให้คุณ", 404);

  return ok(serializeJob(request, job));
}
