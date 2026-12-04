"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminAuth, hashPassword, passwordPolicyError } from "@/lib/security";
import { notifyDriverNewJob } from "@/lib/push";
import { parseLatLng } from "@/lib/geo";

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
  const rows = await prisma.driver.findMany({ where: { deletedAt: null }, orderBy: { code: "asc" } });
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
/**
 * Delete a driver account. Without jobs it is removed for real. With jobs it needs force=true:
 * the account is hidden and locked (login code / phone freed for reuse) but past jobs keep the driver's name.
 */
export async function deleteDriverAction(driverId: string, force = false): Promise<Result<{ deleted: boolean; jobs: number }>> {
  const denied = await guard();
  if (denied) return denied;
  const driver = await prisma.driver.findUnique({ where: { id: driverId } });
  if (!driver || driver.deletedAt) return { success: true, data: { deleted: true, jobs: 0 } };
  const jobs = await prisma.job.count({ where: { driverId } });
  if (jobs === 0) {
    const seals = await prisma.jobSeal.count({ where: { driverId } });
    if (seals === 0) {
      await prisma.driver.delete({ where: { id: driverId } });
      return { success: true, data: { deleted: true, jobs: 0 } };
    }
  }
  if (!force) return { success: true, data: { deleted: false, jobs } };
  const tag = `~DEL${Date.now().toString(36).toUpperCase()}`;
  await prisma.driver.update({
    where: { id: driverId },
    data: {
      deletedAt: new Date(),
      isActive: false,
      code: driver.code + tag,
      phone: driver.phone + tag,
      passwordHash: "!deleted",
      pushToken: null,
      deviceId: null,
    },
  });
  return { success: true, data: { deleted: true, jobs } };
}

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
  /** Number of drop points (1 = plain origin → destination job). */
  dropCount: number;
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
      _count: { select: { locations: true, stops: { where: { kind: "drop" } } } },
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
      dropCount: j._count.stops,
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

/** One point typed in the job form: a saved place name (gets its pin) or any free text (no pin). */
export type StopInput = { name: string; plannedAt?: string };

/** <input type="datetime-local"> has no zone: treat it as Thailand time. undefined = invalid. */
function bangkokTime(v?: string): Date | null | undefined {
  if (!v) return null;
  const d = new Date(`${v}:00+07:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function createJobAction(input: {
  driverId: string;
  customer: string;
  /** stops[0] = pickup (origin), the rest = drops in delivery order (at least one). */
  stops: StopInput[];
  plateNumber?: string;
  note?: string;
}): Promise<Result<{ jobNo: string }>> {
  const denied = await guard();
  if (denied) return denied;

  const customer = input.customer.trim();
  const points = input.stops.map((s) => ({ name: s.name.trim().slice(0, 200), plannedAt: s.plannedAt }));
  if (!customer) return { success: false, error: "กรุณากรอกลูกค้า" };
  if (points.length < 2 || points.some((p) => !p.name)) return { success: false, error: "กรุณากรอกจุดรับและจุดส่งอย่างน้อย 1 จุด" };
  if (points.length > 60) return { success: false, error: "จุดส่งได้ไม่เกิน 60 จุดต่องาน" };

  const driver = await prisma.driver.findUnique({ where: { id: input.driverId } });
  if (!driver || !driver.isActive) return { success: false, error: "กรุณาเลือกคนขับที่ใช้งานอยู่" };

  const times = points.map((p) => bangkokTime(p.plannedAt));
  const bad = times.findIndex((t) => t === undefined);
  if (bad >= 0) return { success: false, error: `เวลานัดของจุดที่ ${bad} ไม่ถูกต้อง` };
  const plannedStart = times[0] ?? null;

  // Match names to saved places to get their pins.
  const places = await prisma.place.findMany({ where: { name: { in: points.map((p) => p.name) } } });
  const byName = new Map(places.map((p) => [p.name, p]));
  const stopRows = points.map((p, i) => {
    const place = byName.get(p.name);
    return {
      seq: i,
      kind: i === 0 ? "pickup" : "drop",
      name: p.name,
      placeId: place?.id ?? null,
      lat: place?.lat ?? null,
      lng: place?.lng ?? null,
      radiusM: place?.radiusM ?? 300,
      plannedAt: times[i] ?? null,
    };
  });
  const origin = points[0].name;
  const destination = points.length > 2 ? `${points[points.length - 1].name} (+${points.length - 2} จุด)` : points[1].name;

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
          stops: { create: stopRows },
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

// ------------------------------------------------------------------ saved places

export type PlaceRow = {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  radiusM: number;
  isActive: boolean;
};

export async function listPlacesAction(): Promise<Result<PlaceRow[]>> {
  const denied = await guard();
  if (denied) return denied;
  const rows = await prisma.place.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] });
  return {
    success: true,
    data: rows.map((p) => ({ id: p.id, name: p.name, address: p.address, lat: p.lat, lng: p.lng, radiusM: p.radiusM, isActive: p.isActive })),
  };
}

/** Create (no id) or update a saved place. `coords` = "lat, lng" or a Google Maps link. */
export async function savePlaceAction(input: {
  id?: string;
  name: string;
  coords: string;
  address?: string;
  radiusM?: number;
}): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;
  const name = input.name.trim().slice(0, 120);
  if (!name) return { success: false, error: "กรุณากรอกชื่อสถานที่" };
  const ll = parseLatLng(input.coords);
  if (!ll) {
    return {
      success: false,
      error: "อ่านพิกัดไม่ได้ วางพิกัดแบบ 13.7563, 100.5018 หรือลิงก์ Google Maps แบบเต็ม (ลิงก์ย่อ maps.app.goo.gl ให้เปิดก่อนแล้วคัดลอกลิงก์จากแถบที่อยู่)",
    };
  }
  const radiusM = Math.max(50, Math.min(5000, Math.round(input.radiusM || 300)));
  const data = { name, address: input.address?.trim() || null, lat: ll.lat, lng: ll.lng, radiusM };
  try {
    if (input.id) await prisma.place.update({ where: { id: input.id }, data });
    else await prisma.place.create({ data });
  } catch (e) {
    return { success: false, error: uniqueError(e, "มีสถานที่ชื่อนี้แล้ว") ?? "บันทึกไม่สำเร็จ" };
  }
  return { success: true, data: undefined };
}

/** Hide a place from the job form. Jobs that used it keep their own copy of name and pin. */
export async function setPlaceActiveAction(id: string, isActive: boolean): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;
  await prisma.place.update({ where: { id }, data: { isActive } });
  return { success: true, data: undefined };
}

// ------------------------------------------------------------------ trip view

export type StopRow = {
  id: string;
  seq: number;
  kind: "pickup" | "drop";
  name: string;
  lat: number | null;
  lng: number | null;
  radiusM: number;
  plannedAt: string | null;
  status: string;
  arrivedAt: string | null;
  completedAt: string | null;
};

export type TripData = {
  job: JobRow;
  driver: { id: string; code: string; name: string; phone: string; plateNumber: string | null; vehicleType: string | null } | null;
  stops: StopRow[];
  track: { lat: number; lng: number; t: number; speed: number | null }[];
  /** Latest position of the driver (live truck marker), whatever job it belongs to. */
  position: { lat: number; lng: number; t: number; speed: number | null; bearing: number | null } | null;
};

/** Everything the trip page needs: job, driver, points in order, GPS route, live position. */
export async function tripAction(jobId: string): Promise<Result<TripData>> {
  const denied = await guard();
  if (denied) return denied;

  const j = await prisma.job.findUnique({
    where: { id: jobId },
    include: {
      driver: { select: { id: true, code: true, name: true, phone: true, plateNumber: true, vehicleType: true } },
      seals: { orderBy: { recordedAt: "asc" } },
      stops: { orderBy: { seq: "asc" } },
      _count: { select: { locations: true } },
    },
  });
  if (!j) return { success: false, error: "ไม่พบงานนี้" };

  // Jobs created before multi-drop have no stop rows: show their origin/destination as two pinless points.
  const stops: StopRow[] = j.stops.length
    ? j.stops.map((st) => ({
        id: st.id,
        seq: st.seq,
        kind: st.kind === "pickup" ? "pickup" : "drop",
        name: st.name,
        lat: st.lat,
        lng: st.lng,
        radiusM: st.radiusM,
        plannedAt: st.plannedAt?.toISOString() ?? null,
        status: st.status,
        arrivedAt: st.arrivedAt?.toISOString() ?? null,
        completedAt: st.completedAt?.toISOString() ?? null,
      }))
    : [
        { id: `${j.id}-o`, seq: 0, kind: "pickup", name: j.origin, lat: null, lng: null, radiusM: 300, plannedAt: j.plannedStart?.toISOString() ?? null, status: j.startedAt ? "completed" : "waiting", arrivedAt: j.startedAt?.toISOString() ?? null, completedAt: j.startedAt?.toISOString() ?? null },
        { id: `${j.id}-d`, seq: 1, kind: "drop", name: j.destination, lat: null, lng: null, radiusM: 300, plannedAt: null, status: j.completedAt ? "completed" : j.arrivedAt ? "arrived" : j.status === "cancelled" ? "cancelled" : "waiting", arrivedAt: j.arrivedAt?.toISOString() ?? null, completedAt: j.completedAt?.toISOString() ?? null },
      ];

  const [pts, last] = await Promise.all([
    prisma.driverLocation.findMany({
      where: { jobId, OR: [{ accuracy: null }, { accuracy: { lte: 100 } }] },
      orderBy: { timestamp: "asc" },
      select: { lat: true, lng: true, timestamp: true, speed: true },
      take: 20000,
    }),
    j.driverId
      ? prisma.driverLocation.findFirst({ where: { driverId: j.driverId }, orderBy: { timestamp: "desc" } })
      : Promise.resolve(null),
  ]);

  const job: JobRow = {
    id: j.id,
    jobNo: j.jobNo,
    customer: j.customer,
    origin: j.origin,
    destination: j.destination,
    plannedStart: j.plannedStart?.toISOString() ?? null,
    plateNumber: j.plateNumber,
    status: j.status,
    note: j.note,
    driver: j.driver ? { id: j.driver.id, code: j.driver.code, name: j.driver.name } : null,
    startedAt: j.startedAt?.toISOString() ?? null,
    arrivedAt: j.arrivedAt?.toISOString() ?? null,
    completedAt: j.completedAt?.toISOString() ?? null,
    seals: j.seals.map((s) => ({ id: s.id, sealNumber: s.sealNumber, sealType: s.sealType, photoUrl: s.photoUrl, recordedAt: s.recordedAt.toISOString(), lat: s.lat, lng: s.lng })),
    pointCount: j._count.locations,
    dropCount: stops.filter((st) => st.kind === "drop").length,
  };

  return {
    success: true,
    data: {
      job,
      driver: j.driver,
      stops,
      track: pts.map((p) => ({ lat: p.lat, lng: p.lng, t: Number(p.timestamp), speed: p.speed })),
      position: last ? { lat: last.lat, lng: last.lng, t: Number(last.timestamp), speed: last.speed, bearing: last.bearing } : null,
    },
  };
}

/** Office cancels one drop (customer refused, address closed...). The rest of the trip goes on. */
export async function cancelStopAction(stopId: string): Promise<Result> {
  const denied = await guard();
  if (denied) return denied;
  const res = await prisma.jobStop.updateMany({
    where: { id: stopId, status: { in: ["waiting", "arrived"] } },
    data: { status: "cancelled" },
  });
  return res.count ? { success: true, data: undefined } : { success: false, error: "จุดนี้ปิดไปแล้ว" };
}

