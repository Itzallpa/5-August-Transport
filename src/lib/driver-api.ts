import crypto from "crypto";
import { NextResponse } from "next/server";
import type { Driver, Job, JobSeal, JobStop } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ------------------------------------------------------------------
// Shared helpers for the driver Android app API (/api/driver/*).
// Contract: every response is { success: true, data } or { success: false, error }.
// ------------------------------------------------------------------

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status, headers: { "Cache-Control": "no-store" } });
}

// ------------------------------------------------------------------
// Bearer tokens
// ------------------------------------------------------------------
// Format: "drv1.<driverId>.<expUnix>.<hmac>". The HMAC also covers a fingerprint
// of the password hash and the "drv" audience, so:
//  - an admin session cookie can never be used as a driver token (and vice versa)
//  - resetting a driver's password logs out every phone of that driver.
// 30 days so a night shift never gets logged out mid-route.
export const DRIVER_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;

const g = globalThis as Record<string, unknown>;
if (!g.__devDriverSecret) g.__devDriverSecret = crypto.randomBytes(32).toString("hex");

function secret(): string | null {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") return g.__devDriverSecret as string;
  console.error("[driver-api] SESSION_SECRET is missing or shorter than 32 characters. Driver login is disabled.");
  return null;
}

function sign(key: string, driverId: string, exp: number, passwordHash: string) {
  const fp = crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 32);
  return crypto.createHmac("sha256", key).update(`drv1.${driverId}.${exp}.${fp}`).digest("hex");
}

export function signDriverToken(driver: Pick<Driver, "id" | "passwordHash">): string | null {
  const key = secret();
  if (!key) return null;
  const exp = Math.floor(Date.now() / 1000) + DRIVER_TOKEN_TTL_SECONDS;
  return `drv1.${driver.id}.${exp}.${sign(key, driver.id, exp, driver.passwordHash)}`;
}

/**
 * Authenticate a driver from the Authorization header.
 * Returns the driver, or a ready-made 401 response the route should return as-is
 * (401 makes the app go back to login and stop tracking).
 */
export async function requireDriver(
  request: Request
): Promise<{ driver: Driver; response: null } | { driver: null; response: NextResponse }> {
  const deny = (msg = "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่") => ({ driver: null, response: fail(msg, 401) });

  const header = request.headers.get("authorization") || "";
  const m = /^Bearer\s+(\S+)$/i.exec(header);
  if (!m) return deny("กรุณาเข้าสู่ระบบ");

  const parts = m[1].split(".");
  if (parts.length !== 4 || parts[0] !== "drv1") return deny();
  const [, driverId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!driverId || !Number.isFinite(exp) || !/^[0-9a-f]{64}$/.test(sig)) return deny();
  if (exp < Math.floor(Date.now() / 1000)) return deny();

  const key = secret();
  if (!key) return { driver: null, response: fail("ระบบยังไม่พร้อมใช้งาน กรุณาติดต่อเจ้าหน้าที่", 503) };

  const driver = await prisma.driver.findUnique({ where: { id: driverId } });
  if (!driver) return deny();

  const expected = Buffer.from(sign(key, driver.id, exp, driver.passwordHash), "hex");
  const given = Buffer.from(sig, "hex");
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return deny();
  if (!driver.isActive) return deny("บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อเจ้าหน้าที่");

  return { driver, response: null };
}

// ------------------------------------------------------------------
// Job status flow
// ------------------------------------------------------------------
export const JOB_STATUSES = ["assigned", "started", "arrived", "completed", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/** Allowed forward moves for the driver. Cancelling is an office decision, not the driver's. */
export const NEXT_STATUS: Record<string, string | undefined> = {
  assigned: "started",
  started: "arrived",
  arrived: "completed",
};

export const STATUS_LABEL_TH: Record<string, string> = {
  assigned: "รอเริ่มงาน",
  started: "กำลังวิ่งงาน",
  arrived: "ถึงปลายทาง",
  completed: "ปิดงานแล้ว",
  cancelled: "ยกเลิก",
};

// ------------------------------------------------------------------
// Serializers (the exact JSON shape the app's Models.kt expects)
// ------------------------------------------------------------------
export function publicUrl(request: Request, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base =
    process.env.PUBLIC_BASE_URL ||
    (() => {
      const h = request.headers;
      const host = h.get("x-forwarded-host") || h.get("host");
      const proto = h.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
      return host ? `${proto}://${host}` : new URL(request.url).origin;
    })();
  return `${base.replace(/\/$/, "")}${path}`;
}

const dateOnly = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export function serializeDriver(d: Driver) {
  return {
    id: d.id,
    code: d.code,
    name: d.name,
    phone: d.phone,
    plateNumber: d.plateNumber,
    vehicleType: d.vehicleType,
    position: d.position,
    startDate: dateOnly(d.startDate), // "YYYY-MM-DD"; the app computes years/months/days of service
    licenseType: d.licenseType,
    licenseNumber: d.licenseNumber,
    licenseExpiry: dateOnly(d.licenseExpiry),
    emergencyContact: d.emergencyContact,
  };
}

export function serializeSeal(request: Request, s: JobSeal) {
  return {
    id: s.id,
    sealNumber: s.sealNumber,
    sealType: s.sealType,
    photoUrl: publicUrl(request, s.photoUrl),
    recordedAt: s.recordedAt.toISOString(),
    lat: s.lat,
    lng: s.lng,
    note: s.note,
  };
}

export const STOP_STATUSES = ["waiting", "arrived", "completed", "cancelled"] as const;

export function serializeStop(st: JobStop) {
  return {
    id: st.id,
    seq: st.seq,
    kind: st.kind,
    name: st.name,
    lat: st.lat,
    lng: st.lng,
    plannedAt: st.plannedAt ? st.plannedAt.toISOString() : null,
    status: st.status,
    arrivedAt: st.arrivedAt ? st.arrivedAt.toISOString() : null,
    completedAt: st.completedAt ? st.completedAt.toISOString() : null,
    note: st.note,
  };
}

/** Prisma include for everything serializeJob needs. */
export const JOB_INCLUDE = {
  seals: { orderBy: { recordedAt: "asc" as const } },
  stops: { orderBy: { seq: "asc" as const } },
};

export function serializeJob(request: Request, j: Job & { seals?: JobSeal[]; stops?: JobStop[] }) {
  return {
    id: j.id,
    jobNo: j.jobNo,
    customer: j.customer,
    origin: j.origin,
    destination: j.destination,
    plannedStart: j.plannedStart ? j.plannedStart.toISOString() : null,
    plateNumber: j.plateNumber,
    status: j.status,
    note: j.note,
    seals: (j.seals ?? []).map((s) => serializeSeal(request, s)),
    stops: (j.stops ?? []).map(serializeStop),
  };
}

// ------------------------------------------------------------------
// Input parsing
// ------------------------------------------------------------------
export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function validLatLng(lat: number | null, lng: number | null): boolean {
  return lat !== null && lng !== null && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/** Device epoch ms → Date. Rejects garbage and clocks wildly in the future. */
export function deviceTime(v: unknown): Date | null {
  const n = num(v);
  if (n === null) return null;
  const MIN = Date.UTC(2020, 0, 1);
  const MAX = Date.now() + 24 * 60 * 60 * 1000;
  if (n < MIN || n > MAX) return null;
  return new Date(Math.trunc(n));
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
