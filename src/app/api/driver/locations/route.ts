import { prisma } from "@/lib/prisma";
import { distanceM } from "@/lib/geo";
import { checkRateLimit } from "@/lib/security";
import { ok, fail, readJson, requireDriver, num, validLatLng, deviceTime } from "@/lib/driver-api";

const MAX_POINTS = 100;

/**
 * POST /api/driver/locations  { jobId?, deviceId?, points: [{ lat, lng, timestamp, accuracy?, speed?, bearing?, altitude?, battery? }] }
 *
 * The app deletes its local copy as soon as it gets success:true, so we only answer
 * true after the transaction has committed. Duplicate (driverId, timestamp) points from
 * retries are ignored. Malformed points are dropped (and not counted in `accepted`) so a
 * single bad point can never block the phone's queue forever.
 */
export async function POST(request: Request) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  const driver = auth.driver;

  // ~ one batch every 30 s, plus a burst when the phone uploads its offline backlog.
  const rl = checkRateLimit(`driver-loc:${driver.id}`, 120, 60 * 1000);
  if (!rl.allowed) return fail("ส่งข้อมูลถี่เกินไป ระบบจะลองใหม่อัตโนมัติ", 429);

  const body = await readJson(request);
  if (!body || !Array.isArray(body.points)) return fail("ข้อมูลตำแหน่งไม่ถูกต้อง");
  if (body.points.length > MAX_POINTS) return fail(`ส่งได้ไม่เกิน ${MAX_POINTS} จุดต่อครั้ง`, 413);

  const deviceId = typeof body.deviceId === "string" ? body.deviceId.slice(0, 128) || null : null;

  // Attach to the job only if it really is this driver's job; otherwise keep the point without a job.
  let jobId: string | null = null;
  if (typeof body.jobId === "string" && body.jobId) {
    const job = await prisma.job.findFirst({ where: { id: body.jobId, driverId: driver.id }, select: { id: true } });
    jobId = job?.id ?? null;
  }

  const rows = new Map<bigint, {
    lat: number; lng: number; accuracy: number | null; speed: number | null; bearing: number | null;
    altitude: number | null; battery: number | null; timestamp: bigint;
  }>();
  let accepted = 0;
  for (const p of body.points as unknown[]) {
    if (!p || typeof p !== "object") continue;
    const r = p as Record<string, unknown>;
    const lat = num(r.lat);
    const lng = num(r.lng);
    const t = deviceTime(r.timestamp);
    if (!validLatLng(lat, lng) || !t) continue;
    accepted++;
    const battery = num(r.battery);
    const ts = BigInt(t.getTime());
    rows.set(ts, {
      lat: lat!,
      lng: lng!,
      accuracy: num(r.accuracy),
      speed: num(r.speed),
      bearing: num(r.bearing),
      altitude: num(r.altitude),
      battery: battery === null ? null : Math.max(0, Math.min(100, Math.round(battery))),
      timestamp: ts,
    });
  }

  if (rows.size > 0) {
    try {
      await prisma.$transaction(async (tx) => {
        const existing = await tx.driverLocation.findMany({
          where: { driverId: driver.id, timestamp: { in: [...rows.keys()] } },
          select: { timestamp: true },
        });
        for (const e of existing) rows.delete(e.timestamp);
        if (rows.size === 0) return;
        await tx.driverLocation.createMany({
          data: [...rows.values()].map((r) => ({ ...r, driverId: driver.id, jobId, deviceId })),
        });
      });
    } catch (error) {
      // Most likely a concurrent retry inserted the same points first: let the app retry,
      // the next attempt will see them as duplicates and succeed.
      console.error("[driver/locations] save failed:", error);
      return fail("บันทึกตำแหน่งไม่สำเร็จ ระบบจะลองใหม่อัตโนมัติ", 503);
    }
  }

  if (jobId && rows.size > 0) await autoArrive(jobId, [...rows.values()]);

  return ok({ accepted });
}

/**
 * Marks drop/pickup points as "arrived" when the truck's GPS enters their radius,
 * so arrival times (and delays) are known even if the driver forgets to tap.
 * Never fails the upload.
 */
async function autoArrive(jobId: string, points: { lat: number; lng: number; accuracy: number | null; timestamp: bigint }[]) {
  try {
    const job = await prisma.job.findUnique({ where: { id: jobId }, select: { status: true } });
    if (!job || !["started", "arrived"].includes(job.status)) return;
    const stops = await prisma.jobStop.findMany({
      where: { jobId, status: "waiting", lat: { not: null }, lng: { not: null } },
    });
    if (stops.length === 0) return;
    const good = points
      .filter((p) => p.accuracy === null || p.accuracy <= 100)
      .sort((a, b) => Number(a.timestamp - b.timestamp));
    for (const st of stops) {
      const hit = good.find((p) => distanceM(p.lat, p.lng, st.lat!, st.lng!) <= st.radiusM);
      if (hit) {
        await prisma.jobStop.updateMany({
          where: { id: st.id, status: "waiting" },
          data: { status: "arrived", arrivedAt: new Date(Number(hit.timestamp)) },
        });
      }
    }
  } catch (e) {
    console.error("[driver/locations] auto-arrive failed:", e);
  }
}
