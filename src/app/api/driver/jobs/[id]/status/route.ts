import { prisma } from "@/lib/prisma";
import {
  ok,
  fail,
  readJson,
  requireDriver,
  serializeJob,
  num,
  validLatLng,
  deviceTime,
  JOB_STATUSES,
  NEXT_STATUS,
  STATUS_LABEL_TH,
  JOB_INCLUDE,
} from "@/lib/driver-api";

const TIME_FIELD: Record<string, "startedAt" | "arrivedAt" | "completedAt"> = {
  started: "startedAt",
  arrived: "arrivedAt",
  completed: "completedAt",
};

/** POST /api/driver/jobs/{id}/status  { status, lat?, lng?, timestamp, note? } */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  const driver = auth.driver;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return fail("ข้อมูลไม่ถูกต้อง");

  const status = typeof body.status === "string" ? body.status : "";
  if (!(JOB_STATUSES as readonly string[]).includes(status)) return fail("สถานะงานไม่ถูกต้อง");

  const lat = num(body.lat);
  const lng = num(body.lng);
  const hasPos = validLatLng(lat, lng);
  const at = deviceTime(body.timestamp) ?? new Date();
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) || null : null;

  const job = await prisma.job.findFirst({ where: { id, driverId: driver.id } });
  if (!job) return fail("ไม่พบงานนี้ หรืองานนี้ไม่ได้มอบหมายให้คุณ", 404);

  // Retry of a request that already went through: answer with the current job.
  if (job.status === status) {
    const current = await prisma.job.findUnique({ where: { id }, include: JOB_INCLUDE });
    return ok(serializeJob(request, current!));
  }

  if (job.status === "cancelled") return fail("งานนี้ถูกยกเลิกแล้ว กรุณาติดต่อเจ้าหน้าที่", 409);
  if (job.status === "completed") return fail("งานนี้ปิดไปแล้ว", 409);

  const expected = NEXT_STATUS[job.status];
  // A job with drop points is closed from "started" directly: each drop already records its own arrival.
  const hasDrops = job.status === "started" && status === "completed" &&
    (await prisma.jobStop.count({ where: { jobId: id, kind: "drop" } })) > 0;
  if (status !== expected && !hasDrops) {
    return fail(
      `ไม่สามารถเปลี่ยนสถานะจาก "${STATUS_LABEL_TH[job.status] ?? job.status}" เป็น "${STATUS_LABEL_TH[status]}" ได้` +
        (expected ? ` (ขั้นถัดไปคือ "${STATUS_LABEL_TH[expected]}")` : ""),
      409
    );
  }

  // Only one in-progress job per driver at a time.
  if (status === "started") {
    const running = await prisma.job.findFirst({
      where: { driverId: driver.id, status: { in: ["started", "arrived"] }, NOT: { id } },
      select: { jobNo: true },
    });
    if (running) return fail(`กรุณาปิดงาน ${running.jobNo} ให้เรียบร้อยก่อนเริ่มงานใหม่`, 409);
  }

  // Conditional update: if two taps race, only the first one moves the status.
  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.job.updateMany({
      where: { id, driverId: driver.id, status: job.status },
      data: { status, [TIME_FIELD[status]]: at },
    });
    if (res.count === 0) return false;
    await tx.jobStatusEvent.create({
      data: {
        jobId: id,
        driverId: driver.id,
        fromStatus: job.status,
        toStatus: status,
        lat: hasPos ? lat : null,
        lng: hasPos ? lng : null,
        note,
        recordedAt: at,
      },
    });
    return true;
  });

  const fresh = await prisma.job.findUnique({ where: { id }, include: JOB_INCLUDE });
  if (!updated && fresh?.status !== status) return fail("สถานะงานมีการเปลี่ยนแปลง กรุณารีเฟรชแล้วลองใหม่", 409);
  return ok(serializeJob(request, fresh!));
}
