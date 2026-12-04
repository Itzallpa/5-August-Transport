import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireDriver, serializeJob, deviceTime, JOB_INCLUDE } from "@/lib/driver-api";

const NEXT: Record<string, string[]> = {
  waiting: ["arrived", "completed"],
  arrived: ["completed"],
};

/** POST /api/driver/jobs/{id}/stops/{stopId}/status  { status: "arrived" | "completed", timestamp } */
export async function POST(request: Request, { params }: { params: Promise<{ id: string; stopId: string }> }) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;

  const { id, stopId } = await params;
  const body = await readJson(request);
  const status = typeof body?.status === "string" ? body.status : "";
  if (status !== "arrived" && status !== "completed") return fail("สถานะจุดส่งไม่ถูกต้อง");
  const at = deviceTime(body?.timestamp) ?? new Date();

  const job = await prisma.job.findFirst({ where: { id, driverId: auth.driver.id }, select: { status: true } });
  if (!job) return fail("ไม่พบงานนี้ หรืองานนี้ไม่ได้มอบหมายให้คุณ", 404);
  if (job.status === "assigned") return fail("กรุณากด \"เริ่มงาน\" ก่อน", 409);
  if (job.status === "cancelled" || job.status === "completed") return fail("งานนี้ปิดไปแล้ว", 409);

  const stop = await prisma.jobStop.findFirst({ where: { id: stopId, jobId: id } });
  if (!stop) return fail("ไม่พบจุดนี้", 404);

  // Retry of a request that already went through (or later step done): answer with the current job.
  const done = stop.status === status || (stop.status === "completed" && status === "arrived");
  if (!done) {
    if (!NEXT[stop.status]?.includes(status)) return fail("จุดนี้ถูกยกเลิกหรือเปลี่ยนสถานะแล้ว กรุณารีเฟรช", 409);
    await prisma.jobStop.updateMany({
      where: { id: stopId, status: stop.status },
      data:
        status === "arrived"
          ? { status, arrivedAt: at }
          : { status, completedAt: at, arrivedAt: stop.arrivedAt ?? at },
    });
  }

  const fresh = await prisma.job.findUnique({ where: { id }, include: JOB_INCLUDE });
  return ok(serializeJob(request, fresh!));
}
