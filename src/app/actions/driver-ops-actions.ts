"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminAuth, hashPassword, passwordPolicyError } from "@/lib/security";
import { notifyDriverNewJob } from "@/lib/push";

// Admin side of the driver app: driver accounts, jobs, live positions, route history, seals.

type Result<T = undefined> = { success: true; data: T } | { success: false; error: string };

async function guard() {
  const auth = await requireAdminAuth();
  return auth.authorized ? null : ({ success: false, error: auth.error || "Unauthorized" } as const);
}

function uniqueError(e: unknown, msg: string): string | null {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" ? msg : null;
}

// ------------------------------------------------------------------ drivers
export type DriverRow = {
  id: string;
  code: string;
  name: string;
  phone: string;
  plateNumber: string | null;
  vehicleType: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  position: string | null;
  startDate: string | null; // YYYY-MM-DD
  licenseType: string | null;
  licenseNumber: string | null;
  licenseExpiry: string | null; // YYYY-MM-DD
  emergencyContact: string | null;
};

const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
function parseYmd(v: string | undefined | null): Date | null | "invalid" {
  const s = (v || "").trim();
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "invalid";
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? "invalid" : d;
}

export async function listDriversAction(): Promise<Result<DriverRow[]>> {
  const denied = await guard();
  if (denied) return denied;
  const rows = await prisma.driver.findMany({ orderBy: { code: "asc" } });
  return {
    success: true,
    data: rows.map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      phone: d.phone,
      plateNumber: d.plateNumber,
      vehicleType: d.vehicleType,
      isActive: d.isActive,
      lastLoginAt: d.lastLoginAt?.toISOString() ?? null,
      position: d.position,
      startDate: ymd(d.startDate),
      licenseType: d.licenseType,
      licenseNumber: d.licenseNumber,
      licenseExpiry: ymd(d.licenseExpiry),
      emergencyContact: d.emergencyContact,
    })),
  };
}

export async function createDriverAction(input: {
  code: string;
  name: string;
  phone: string;
  password: string;
  plateNumber?: string;
  vehicleType?: string;
}): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;

  const code = input.code.trim().toUpperCase();
  const name = input.name.trim();
  const phone = input.phone.replace(/\D/g, "");
  if (!/^[A-Z0-9_-]{2,20}$/.test(code)) return { success: false, error: "รหัสคนขับใช้ได้เฉพาะ A-Z, 0-9 (2–20 ตัว)" };
  if (!name) return { success: false, error: "กรุณากรอกชื่อคนขับ" };
  if (!/^0\d{8,9}$/.test(phone)) return { success: false, error: "เบอร์โทรไม่ถูกต้อง" };
  const pwErr = passwordPolicyError(input.password);
  if (pwErr) return { success: false, error: pwErr };

  try {
    await prisma.driver.create({
      data: {
        code,
        name,
        phone,
        passwordHash: await hashPassword(input.password),
        plateNumber: input.plateNumber?.trim() || null,
        vehicleType: input.vehicleType?.trim() || null,
      },
    });
    return { success: true, data: undefined };
  } catch (e) {
    return { success: false, error: uniqueError(e, "รหัสคนขับหรือเบอร์โทรนี้มีอยู่แล้ว") ?? "บันทึกไม่สำเร็จ" };
  }
}

export type DriverProfileInput = {
  name: string;
  phone: string;
  plateNumber?: string;
  vehicleType?: string;
  position?: string;
  startDate?: string;
  licenseType?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
  emergencyContact?: string;
};

/** Edit a driver's details and the profile shown in the app (start date → length of service, licence, ...). */
export async function updateDriverProfileAction(driverId: string, input: DriverProfileInput): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;

  const name = input.name.trim();
  const phone = input.phone.replace(/\D/g, "");
  if (!name) return { success: false, error: "กรุณากรอกชื่อคนขับ" };
  if (!/^0\d{8,9}$/.test(phone)) return { success: false, error: "เบอร์โทรไม่ถูกต้อง" };
  const startDate = parseYmd(input.startDate);
  const licenseExpiry = parseYmd(input.licenseExpiry);
  if (startDate === "invalid") return { success: false, error: "วันเริ่มงานไม่ถูกต้อง" };
  if (licenseExpiry === "invalid") return { success: false, error: "วันหมดอายุใบขับขี่ไม่ถูกต้อง" };
  if (startDate && startDate.getTime() > Date.now()) return { success: false, error: "วันเริ่มงานต้องไม่เกินวันนี้" };

  const opt = (v?: string) => v?.trim() || null;
  try {
    await prisma.driver.update({
      where: { id: driverId },
      data: {
        name,
        phone,
        plateNumber: opt(input.plateNumber),
        vehicleType: opt(input.vehicleType),
        position: opt(input.position),
        startDate,
        licenseType: opt(input.licenseType),
        licenseNumber: opt(input.licenseNumber),
        licenseExpiry,
        emergencyContact: opt(input.emergencyContact),
      },
    });
    return { success: true, data: undefined };
  } catch (e) {
    return { success: false, error: uniqueError(e, "เบอร์โทรนี้มีคนขับคนอื่นใช้แล้ว") ?? "บันทึกไม่สำเร็จ" };
  }
}

export async function setDriverActiveAction(driverId: string, isActive: boolean): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;
  await prisma.driver.update({ where: { id: driverId }, data: { isActive } });
  return { success: true, data: undefined };
}

/** Changing the password also invalidates every token the driver's phones hold. */
export async function resetDriverPasswordAction(driverId: string, password: string): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;
  const pwErr = passwordPolicyError(password);
  if (pwErr) return { success: false, error: pwErr };
  await prisma.driver.update({ where: { id: driverId }, data: { passwordHash: await hashPassword(password) } });
  return { success: true, data: undefined };
}

// ------------------------------------------------------------------ jobs
export type SealRow = {
  id: string;
  sealNumber: string;
  sealType: string;
  photoUrl: string;
  recordedAt: string;
  lat: number | null;
  lng: number | null;
};

export type JobRow = {
  id: string;
  jobNo: string;
  customer: string;
  origin: string;
  destination: string;
  plannedStart: string | null;
  plateNumber: string | null;
  status: string;
  note: string | null;
  driver: { id: string; code: string; name: string } | null;
  startedAt: string | null;
  arrivedAt: string | null;
  completedAt: string | null;
  seals: SealRow[];
  pointCount: number;
};

/**
 * status: "open" (default) = jobs still in progress only; finished/cancelled jobs drop off the list
 * but stay in the database. "recent" = in progress + anything touched in the last `days`.
 * "all" or a specific status = history.
 */
export async function listJobsAction(filter?: { status?: string; days?: number }): Promise<Result<JobRow[]>> {
  const denied = await guard();
  if (denied) return denied;

  const since = new Date(Date.now() - (filter?.days ?? 14) * 24 * 60 * 60 * 1000);
  const OPEN = ["assigned", "started", "arrived"];
  const status = filter?.status || "open";
  const where: Prisma.JobWhereInput =
    status === "open"
      ? { status: { in: OPEN } }
      : status === "recent"
        ? { OR: [{ status: { in: OPEN } }, { updatedAt: { gte: since } }] }
        : status === "all"
          ? {}
          : { status };

  const jobs = await prisma.job.findMany({
    where,
    include: {
      driver: { select: { id: true, code: true, name: true } },
      seals: { orderBy: { recordedAt: "asc" } },
      _count: { select: { locations: true } },
    },
    orderBy: [{ plannedStart: "desc" }, { createdAt: "desc" }],
    take: 300,
  });

  return {
    success: true,
    data: jobs.map((j) => ({
      id: j.id,
      jobNo: j.jobNo,
      customer: j.customer,
      origin: j.origin,
      destination: j.destination,
      plannedStart: j.plannedStart?.toISOString() ?? null,
      plateNumber: j.plateNumber,
      status: j.status,
      note: j.note,
      driver: j.driver,
      startedAt: j.startedAt?.toISOString() ?? null,
      arrivedAt: j.arrivedAt?.toISOString() ?? null,
      completedAt: j.completedAt?.toISOString() ?? null,
      seals: j.seals.map((s) => ({
        id: s.id,
        sealNumber: s.sealNumber,
        sealType: s.sealType,
        photoUrl: s.photoUrl,
        recordedAt: s.recordedAt.toISOString(),
        lat: s.lat,
        lng: s.lng,
      })),
      pointCount: j._count.locations,
    })),
  };
}

/** Job numbers look like 5A-YYYYMMDD-NNN (Bangkok date). */
async function nextJobNo(): Promise<string> {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  const prefix = `5A-${d}-`;
  // Take the highest numeric suffix of today. Suffixes that are not plain numbers
  // (e.g. a hand-made "T01" test job, or an old "NaN") are ignored: sorting by jobNo
  // alone would pick them as "last" and parseInt would yield NaN for every new job.
  const today = await prisma.job.findMany({
    where: { jobNo: { startsWith: prefix } },
    select: { jobNo: true },
  });
  const max = today.reduce((m, j) => {
    const suffix = j.jobNo.slice(prefix.length);
    return /^\d+$/.test(suffix) ? Math.max(m, Number(suffix)) : m;
  }, 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export async function createJobAction(input: {
  driverId: string;
  customer: string;
  origin: string;
  destination: string;
  plannedStart?: string; // datetime-local value, Bangkok time
  plateNumber?: string;
  note?: string;
}): Promise<Result<{ jobNo: string }>> {
  const denied = await guard();
  if (denied) return denied;

  const customer = input.customer.trim();
  const origin = input.origin.trim();
  const destination = input.destination.trim();
  if (!customer || !origin || !destination) return { success: false, error: "กรุณากรอกลูกค้า ต้นทาง และปลายทาง" };

  const driver = await prisma.driver.findUnique({ where: { id: input.driverId } });
  if (!driver || !driver.isActive) return { success: false, error: "กรุณาเลือกคนขับที่ใช้งานอยู่" };

  let plannedStart: Date | null = null;
  if (input.plannedStart) {
    // <input type="datetime-local"> has no zone: treat it as Thailand time.
    plannedStart = new Date(`${input.plannedStart}:00+07:00`);
    if (Number.isNaN(plannedStart.getTime())) return { success: false, error: "เวลาเริ่มงานไม่ถูกต้อง" };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const jobNo = await nextJobNo();
    try {
      const job = await prisma.job.create({
        data: {
          jobNo,
          driverId: driver.id,
          customer,
          origin,
          destination,
          plannedStart,
          plateNumber: input.plateNumber?.trim() || driver.plateNumber,
          note: input.note?.trim() || null,
        },
      });
      // Pop a notification on the driver's phone. Never blocks or fails job creation.
      await notifyDriverNewJob(driver, job);
      return { success: true, data: { jobNo } };
    } catch (e) {
      if (!uniqueError(e, "dup")) return { success: false, error: "บันทึกงานไม่สำเร็จ" };
    }
  }
  return { success: false, error: "สร้างเลขงานไม่สำเร็จ กรุณาลองใหม่" };
}

export async function cancelJobAction(jobId: string): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;
  const res = await prisma.job.updateMany({
    where: { id: jobId, status: { notIn: ["completed", "cancelled"] } },
    data: { status: "cancelled", cancelledAt: new Date() },
  });
  return res.count ? { success: true, data: undefined } : { success: false, error: "งานนี้ปิดหรือยกเลิกไปแล้ว" };
}

// ------------------------------------------------------------------ positions
export type PositionRow = {
  driverId: string;
  code: string;
  name: string;
  plateNumber: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  bearing: number | null;
  battery: number | null;
  timestamp: number;
  jobNo: string | null;
  /** Driver has a job in progress (started/arrived) = tracking should be on. false = finished work, app off. */
  onDuty: boolean;
};

/** Latest known position of every active driver. */
export async function latestPositionsAction(): Promise<Result<PositionRow[]>> {
  const denied = await guard();
  if (denied) return denied;

  const drivers = await prisma.driver.findMany({ where: { isActive: true }, select: { id: true, code: true, name: true, plateNumber: true } });
  const rows: PositionRow[] = [];
  for (const d of drivers) {
    const p = await prisma.driverLocation.findFirst({
      where: { driverId: d.id },
      orderBy: { timestamp: "desc" },
      include: { job: { select: { jobNo: true } } },
    });
    if (!p) continue;
    const open = await prisma.job.count({ where: { driverId: d.id, status: { in: ["started", "arrived"] } } });
    rows.push({
      driverId: d.id,
      code: d.code,
      name: d.name,
      plateNumber: d.plateNumber,
      lat: p.lat,
      lng: p.lng,
      speed: p.speed,
      bearing: p.bearing,
      battery: p.battery,
      timestamp: Number(p.timestamp),
      jobNo: p.job?.jobNo ?? null,
      onDuty: open > 0,
    });
  }
  rows.sort((a, b) => b.timestamp - a.timestamp);
  return { success: true, data: rows };
}

/** Route history of one job, ordered by device time (late offline uploads included). */
export async function jobTrackAction(
  jobId: string
): Promise<Result<{ lat: number; lng: number; t: number; speed: number | null }[]>> {
  const denied = await guard();
  if (denied) return denied;
  const pts = await prisma.driverLocation.findMany({
    where: { jobId },
    orderBy: { timestamp: "asc" },
    select: { lat: true, lng: true, timestamp: true, speed: true },
    take: 20000,
  });
  return { success: true, data: pts.map((p) => ({ lat: p.lat, lng: p.lng, t: Number(p.timestamp), speed: p.speed })) };
}

export type TrailRow = {
  driverId: string;
  /** Continuously recorded stretches, drawn as solid lines. */
  segments: [lat: number, lng: number][][];
  /** Stretches with no GPS data (phone asleep, no signal); drawn dashed so they don't look like a driven road. */
  gaps: [[number, number], [number, number]][];
  start: { lat: number; lng: number; t: number } | null;
  end: { lat: number; lng: number; t: number } | null;
};

// No fix for longer than this = the route between the two points is unknown (app records every 10-30 s).
const TRAIL_GAP_MS = 2 * 60 * 1000;
// Fixes less precise than this are cell/Wi-Fi guesses that zig-zag across fields; leave them out of the route.
const TRAIL_MAX_ACCURACY_M = 100;
const TRAIL_MAX_POINTS = 6000;

/** GPS trail of every active driver over the last `hours` hours (for drawing driven routes on the map). */
export async function recentTrailsAction(hours: number): Promise<Result<TrailRow[]>> {
  const denied = await guard();
  if (denied) return denied;

  const h = Math.min(Math.max(Math.round(Number(hours) || 0), 1), 72);
  const since = BigInt(Date.now() - h * 3600 * 1000);
  const drivers = await prisma.driver.findMany({ where: { isActive: true }, select: { id: true } });
  const rows: TrailRow[] = [];
  for (const d of drivers) {
    let pts = await prisma.driverLocation.findMany({
      where: { driverId: d.id, timestamp: { gte: since }, OR: [{ accuracy: null }, { accuracy: { lte: TRAIL_MAX_ACCURACY_M } }] },
      orderBy: { timestamp: "asc" },
      select: { lat: true, lng: true, timestamp: true },
    });
    if (pts.length < 2) continue;
    if (pts.length > TRAIL_MAX_POINTS) {
      const step = Math.ceil(pts.length / TRAIL_MAX_POINTS);
      pts = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
    }
    const segments: [number, number][][] = [];
    const gaps: [[number, number], [number, number]][] = [];
    let cur: [number, number][] = [];
    let prev: [number, number] | null = null;
    let prevT = 0;
    for (const p of pts) {
      const t = Number(p.timestamp);
      const here: [number, number] = [p.lat, p.lng];
      if (prev && t - prevT > TRAIL_GAP_MS) {
        if (cur.length > 1) segments.push(cur);
        gaps.push([prev, here]);
        cur = [];
      }
      cur.push(here);
      prev = here;
      prevT = t;
    }
    if (cur.length > 1) segments.push(cur);
    const first = pts[0];
    const last = pts[pts.length - 1];
    rows.push({
      driverId: d.id,
      segments,
      gaps,
      start: { lat: first.lat, lng: first.lng, t: Number(first.timestamp) },
      end: { lat: last.lat, lng: last.lng, t: Number(last.timestamp) },
    });
  }
  return { success: true, data: rows };
}
