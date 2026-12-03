import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security";
import { ok, fail, requireDriver, serializeSeal, num, validLatLng, deviceTime } from "@/lib/driver-api";

const SEAL_TYPES = ["origin", "destination", "other"];
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function imageExt(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return ".png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return ".webp";
  return null;
}

const text = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
};

/** POST /api/driver/jobs/{id}/seals  multipart: sealNumber, sealType, lat?, lng?, timestamp, note?, photo */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireDriver(request);
  if (auth.response) return auth.response;
  const driver = auth.driver;

  const rl = checkRateLimit(`driver-seal:${driver.id}`, 30, 60 * 1000);
  if (!rl.allowed) return fail("อัปโหลดบ่อยเกินไป กรุณารอสักครู่", 429);

  const { id } = await params;
  const job = await prisma.job.findFirst({ where: { id, driverId: driver.id }, select: { id: true, status: true } });
  if (!job) return fail("ไม่พบงานนี้ หรืองานนี้ไม่ได้มอบหมายให้คุณ", 404);
  if (job.status === "cancelled") return fail("งานนี้ถูกยกเลิกแล้ว ไม่สามารถบันทึกซีลได้", 409);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("ข้อมูลที่ส่งมาไม่ถูกต้อง");
  }

  const sealNumber = text(form, "sealNumber").toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9][A-Z0-9\-\/]{1,39}$/.test(sealNumber)) {
    return fail("เลขซีลไม่ถูกต้อง (ใช้ตัวอักษรภาษาอังกฤษและตัวเลข 2–40 ตัว)");
  }
  const sealType = text(form, "sealType") || "other";
  if (!SEAL_TYPES.includes(sealType)) return fail("ประเภทซีลไม่ถูกต้อง");

  const lat = num(text(form, "lat"));
  const lng = num(text(form, "lng"));
  const hasPos = validLatLng(lat, lng);
  const recordedAt = deviceTime(text(form, "timestamp")) ?? new Date();
  const note = text(form, "note").slice(0, 500) || null;

  const photo = form.get("photo");
  if (!photo || typeof photo === "string") return fail("กรุณาถ่ายรูปซีล");
  if (photo.size > MAX_PHOTO_BYTES) return fail("รูปซีลมีขนาดใหญ่เกินไป (ไม่เกิน 8MB)", 413);
  const buf = Buffer.from(await photo.arrayBuffer());
  const ext = imageExt(buf);
  if (!ext) return fail("ไฟล์รูปไม่ถูกต้อง (รองรับ JPG, PNG, WEBP)");

  const dup = await prisma.jobSeal.findUnique({ where: { jobId_sealNumber: { jobId: id, sealNumber } }, select: { id: true } });
  if (dup) return fail(`เลขซีล ${sealNumber} ถูกบันทึกในงานนี้แล้ว`, 409);

  // Same storage as /api/upload; served by src/app/uploads/[filename]/route.ts.
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  const fileName = `seal_${Date.now()}_${crypto.randomBytes(16).toString("hex")}${ext}`;
  const filePath = path.join(uploadDir, fileName);
  await writeFile(filePath, buf);

  try {
    const seal = await prisma.jobSeal.create({
      data: {
        jobId: id,
        driverId: driver.id,
        sealNumber,
        sealType,
        photoUrl: `/uploads/${fileName}`,
        lat: hasPos ? lat : null,
        lng: hasPos ? lng : null,
        note,
        recordedAt,
      },
    });
    return ok(serializeSeal(request, seal));
  } catch (error) {
    await unlink(filePath).catch(() => {});
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail(`เลขซีล ${sealNumber} ถูกบันทึกในงานนี้แล้ว`, 409);
    }
    console.error("[driver/seals] save failed:", error);
    return fail("บันทึกซีลไม่สำเร็จ กรุณาลองใหม่", 500);
  }
}
