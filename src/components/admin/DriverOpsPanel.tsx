"use client";

import Swal from "sweetalert2";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Plus, MapPin, Truck, User, Ban, CheckCircle2, KeyRound, Route, XCircle, Loader2, Pencil } from "lucide-react";
import {
  listDriversAction,
  createDriverAction,
  setDriverActiveAction,
  updateDriverProfileAction,
  resetDriverPasswordAction,
  listJobsAction,
  createJobAction,
  cancelJobAction,
  latestPositionsAction,
  jobTrackAction,
  type DriverRow,
  type JobRow,
  type PositionRow,
} from "@/app/actions/driver-ops-actions";
import FleetMap, { vehicleState } from "@/components/admin/FleetMap";

const STATUS_TH: Record<string, { label: string; cls: string }> = {
  assigned: { label: "รอเริ่ม", cls: "bg-stone-100 text-stone-700 border-stone-200" },
  started: { label: "กำลังวิ่ง", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  arrived: { label: "ถึงปลายทาง", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  completed: { label: "ปิดงาน", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "ยกเลิก", cls: "bg-red-50 text-red-700 border-red-200" },
};
const SEAL_TH: Record<string, string> = { origin: "ซีลต้นทาง", destination: "ซีลปลายทาง", other: "อื่น ๆ" };

const fmt = (v: string | number | null) =>
  v === null ? "-" : new Date(v).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "short", timeStyle: "short" });
const ago = (ms: number, now: number) => {
  const m = Math.round((now - ms) / 60000);
  return m < 1 ? "เมื่อสักครู่" : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.round(m / 60)} ชม.ที่แล้ว` : `${Math.round(m / 1440)} วันที่แล้ว`;
};
const gmaps = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;

const fetchAll = (statusFilter: string) =>
  Promise.all([
    listDriversAction(),
    listJobsAction({ status: statusFilter }),
    latestPositionsAction(),
  ]);

/** Length of service from a YYYY-MM-DD start date, in Thai: "2 ปี 3 เดือน 5 วัน". */
export function tenure(start: string | null, now = new Date()): string {
  if (!start) return "-";
  const [y, m, d] = start.split("-").map(Number);
  const th = new Date(now.getTime() + 7 * 3600 * 1000); // today in Thailand
  let years = th.getUTCFullYear() - y;
  let months = th.getUTCMonth() + 1 - m;
  let days = th.getUTCDate() - d;
  if (days < 0) {
    months -= 1;
    days += new Date(Date.UTC(th.getUTCFullYear(), th.getUTCMonth(), 0)).getUTCDate(); // days in previous month
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return "-";
  const parts = [years && `${years} ปี`, months && `${months} เดือน`, `${days} วัน`].filter(Boolean);
  return parts.join(" ");
}

const thDate = (ymd: string | null) =>
  ymd ? new Date(`${ymd}T00:00:00Z`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "-";

const input = "w-full px-3 py-2 rounded-md border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-200";
const card = "p-5 rounded-md bg-white border border-stone-200";
const btn = "inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors";

export default function DriverOpsPanel() {
  const [drivers, setDrivers] = useState<DriverRow[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [positions, setPositions] = useState<PositionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(0);
  const [statusFilter, setStatusFilter] = useState("open");
  const [openJob, setOpenJob] = useState<string | null>(null);
  const [track, setTrack] = useState<{ lat: number; lng: number; t: number; speed: number | null }[] | null>(null);
  const [showDriverForm, setShowDriverForm] = useState(false);
  const [showJobForm, setShowJobForm] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);
  const [editDriver, setEditDriver] = useState<DriverRow | null>(null);

  const apply = useCallback((r: Awaited<ReturnType<typeof fetchAll>>) => {
    const [d, j, p] = r;
    if (d.success) setDrivers(d.data);
    if (j.success) setJobs(j.data);
    if (p.success) setPositions(p.data);
    if (!d.success) Swal.fire("โหลดข้อมูลไม่สำเร็จ", d.error, "error");
    setNow(Date.now());
    setLoading(false);
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    return fetchAll(statusFilter).then(apply);
  }, [statusFilter, apply]);

  useEffect(() => {
    let alive = true;
    fetchAll(statusFilter).then((r) => alive && apply(r));
    const t = setInterval(async () => {
      const p = await latestPositionsAction();
      if (p.success) setPositions(p.data);
      setNow(Date.now());
    }, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [statusFilter, apply]);

  async function toggleJob(id: string) {
    if (openJob === id) {
      setOpenJob(null);
      setTrack(null);
      return;
    }
    setOpenJob(id);
    setTrack(null);
    const r = await jobTrackAction(id);
    setTrack(r.success ? r.data : []);
  }

  async function submitDriver(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await createDriverAction({
      code: String(f.get("code")),
      name: String(f.get("name")),
      phone: String(f.get("phone")),
      password: String(f.get("password")),
      plateNumber: String(f.get("plateNumber")),
      vehicleType: String(f.get("vehicleType")),
    });
    if (!r.success) return Swal.fire("เพิ่มคนขับไม่สำเร็จ", r.error, "error");
    setShowDriverForm(false);
    Swal.fire({ icon: "success", title: "เพิ่มคนขับแล้ว", timer: 1400, showConfirmButton: false });
    refresh();
  }

  async function submitJob(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await createJobAction({
      driverId: String(f.get("driverId")),
      customer: String(f.get("customer")),
      origin: String(f.get("origin")),
      destination: String(f.get("destination")),
      plannedStart: String(f.get("plannedStart") || ""),
      plateNumber: String(f.get("plateNumber")),
      note: String(f.get("note")),
    });
    if (!r.success) return Swal.fire("สร้างงานไม่สำเร็จ", r.error, "error");
    setShowJobForm(false);
    Swal.fire({ icon: "success", title: `สร้างงาน ${r.data.jobNo} แล้ว`, timer: 1600, showConfirmButton: false });
    refresh();
  }

  async function resetPassword(d: DriverRow) {
    const { value } = await Swal.fire({
      title: `ตั้งรหัสผ่านใหม่: ${d.code}`,
      text: "มือถือที่ login อยู่จะถูกออกจากระบบทันที",
      input: "password",
      inputPlaceholder: "อย่างน้อย 8 ตัวอักษร",
      showCancelButton: true,
      confirmButtonText: "บันทึก",
      cancelButtonText: "ยกเลิก",
    });
    if (!value) return;
    const r = await resetDriverPasswordAction(d.id, value);
    Swal.fire(r.success ? { icon: "success", title: "เปลี่ยนรหัสผ่านแล้ว" } : { icon: "error", title: "ไม่สำเร็จ", text: r.error });
  }

  async function submitProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editDriver) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    const r = await updateDriverProfileAction(editDriver.id, {
      name: v("name"),
      phone: v("phone"),
      plateNumber: v("plateNumber"),
      vehicleType: v("vehicleType"),
      position: v("position"),
      startDate: v("startDate"),
      licenseType: v("licenseType"),
      licenseNumber: v("licenseNumber"),
      licenseExpiry: v("licenseExpiry"),
      emergencyContact: v("emergencyContact"),
    });
    if (!r.success) {
      Swal.fire("บันทึกไม่สำเร็จ", r.error, "error");
      return;
    }
    setEditDriver(null);
    Swal.fire({ icon: "success", title: "บันทึกข้อมูลคนขับแล้ว", text: "คนขับจะเห็นข้อมูลใหม่ในหน้า \"ข้อมูลของฉัน\" ในแอป", timer: 1800, showConfirmButton: false });
    refresh();
  }

  async function toggleActive(d: DriverRow) {
    const ok = await Swal.fire({
      title: d.isActive ? `ระงับ ${d.name}?` : `เปิดใช้งาน ${d.name}?`,
      text: d.isActive ? "คนขับจะถูกออกจากระบบในแอปทันที" : undefined,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ยืนยัน",
      cancelButtonText: "ยกเลิก",
    });
    if (!ok.isConfirmed) return;
    await setDriverActiveAction(d.id, !d.isActive);
    refresh();
  }

  async function cancelJob(j: JobRow) {
    const ok = await Swal.fire({ title: `ยกเลิกงาน ${j.jobNo}?`, icon: "warning", showCancelButton: true, confirmButtonText: "ยกเลิกงาน", cancelButtonText: "ปิด" });
    if (!ok.isConfirmed) return;
    const r = await cancelJobAction(j.id);
    if (!r.success) Swal.fire("ไม่สำเร็จ", r.error, "error");
    refresh();
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className={`${card} flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div>
          <h3 className="text-lg font-medium text-stone-900">งานคนขับและติดตาม GPS (แอปคนขับ)</h3>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">มอบหมายงาน ดูตำแหน่งล่าสุดของรถ เส้นทางย้อนหลัง และรูปซีลต้นทาง/ปลายทาง</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setShowDriverForm((v) => !v)} className={`${btn} border border-stone-300 text-stone-700 hover:bg-stone-50`}>
            <User className="w-4 h-4" /> เพิ่มคนขับ
          </button>
          <button onClick={() => setShowJobForm((v) => !v)} className={`${btn} bg-[#D32F2F] hover:bg-red-700 text-white`}>
            <Plus className="w-4 h-4" /> มอบหมายงาน
          </button>
          <button onClick={refresh} className={`${btn} border border-stone-300 text-stone-700 hover:bg-stone-50`} aria-label="รีเฟรช">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {showDriverForm && (
        <form onSubmit={submitDriver} className={`${card} grid grid-cols-1 md:grid-cols-3 gap-3`}>
          <h4 className="md:col-span-3 font-medium text-stone-900">เพิ่มบัญชีคนขับ</h4>
          <input name="code" required placeholder="รหัสคนขับ เช่น D0012" className={input} />
          <input name="name" required placeholder="ชื่อ-นามสกุล" className={input} />
          <input name="phone" required placeholder="เบอร์โทร 08xxxxxxxx" className={input} />
          <input name="password" required type="password" minLength={8} placeholder="รหัสผ่าน (อย่างน้อย 8 ตัว)" className={input} autoComplete="new-password" />
          <input name="plateNumber" placeholder="ทะเบียนรถ เช่น 70-1234 ชลบุรี" className={input} />
          <input name="vehicleType" placeholder="ประเภทรถ เช่น 6 ล้อ" className={input} />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowDriverForm(false)} className={`${btn} text-stone-600 hover:bg-stone-50`}>ยกเลิก</button>
            <button type="submit" className={`${btn} bg-emerald-600 hover:bg-emerald-700 text-white`}>บันทึกคนขับ</button>
          </div>
        </form>
      )}

      {showJobForm && (
        <form onSubmit={submitJob} className={`${card} grid grid-cols-1 md:grid-cols-3 gap-3`}>
          <h4 className="md:col-span-3 font-medium text-stone-900">มอบหมายงานใหม่</h4>
          <select name="driverId" required className={input} defaultValue="">
            <option value="" disabled>เลือกคนขับ</option>
            {drivers.filter((d) => d.isActive).map((d) => (
              <option key={d.id} value={d.id}>{d.code} — {d.name}{d.plateNumber ? ` (${d.plateNumber})` : ""}</option>
            ))}
          </select>
          <input name="customer" required placeholder="ลูกค้า เช่น KEX" className={input} />
          <input name="plannedStart" type="datetime-local" className={input} aria-label="เวลาเริ่มงาน" />
          <input name="origin" required placeholder="ต้นทาง" className={input} />
          <input name="destination" required placeholder="ปลายทาง" className={input} />
          <input name="plateNumber" placeholder="ทะเบียน (ว่าง = ใช้ทะเบียนของคนขับ)" className={input} />
          <textarea name="note" placeholder="หมายเหตุถึงคนขับ" className={`${input} md:col-span-3`} rows={2} />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowJobForm(false)} className={`${btn} text-stone-600 hover:bg-stone-50`}>ยกเลิก</button>
            <button type="submit" className={`${btn} bg-[#D32F2F] hover:bg-red-700 text-white`}>สร้างงาน</button>
          </div>
        </form>
      )}

      {/* Latest positions */}
      <div className={card}>
        <h4 className="font-medium text-stone-900 flex items-center gap-2 mb-3"><MapPin className="w-4 h-4 text-[#D32F2F]" /> ตำแหน่งล่าสุดของรถ ({positions.length})</h4>
        <FleetMap positions={positions} now={now} selectedId={selectedDriver} onSelect={setSelectedDriver} />
        {positions.length > 0 && (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-500 border-b border-stone-200">
                <tr><th className="py-2 pr-3">คนขับ</th><th className="pr-3">งาน</th><th className="pr-3">ความเร็ว</th><th className="pr-3">แบต</th><th className="pr-3">อัปเดต</th><th /></tr>
              </thead>
              <tbody>
                {positions.map((p) => {
                  const st = vehicleState(p, now);
                  const sel = selectedDriver === p.driverId;
                  return (
                    <tr
                      key={p.driverId}
                      onClick={() => setSelectedDriver(p.driverId)}
                      className={`border-b border-stone-100 cursor-pointer ${sel ? "bg-red-50" : "hover:bg-stone-50"}`}
                    >
                      <td className="py-2 pr-3">
                        <span className="inline-flex items-center gap-2 text-stone-900">
                          <span className={`w-2.5 h-2.5 rounded-full ${st === "live" ? "bg-[#D32F2F]" : st === "lost" ? "bg-amber-600" : "bg-stone-300"}`} />
                          {p.code} {p.name}
                          {st !== "live" && <span className="text-xs text-stone-500">{st === "off" ? "· ปิดระบบ" : "· ขาดสัญญาณ"}</span>}
                        </span>
                        <div className="text-xs text-stone-500 pl-[18px]">{p.plateNumber || ""}</div>
                      </td>
                      <td className="pr-3 text-xs">{p.jobNo || "-"}</td>
                      <td className="pr-3">{p.speed !== null ? `${Math.round(p.speed)} กม./ชม.` : "-"}</td>
                      <td className="pr-3">{p.battery !== null ? `${p.battery}%` : "-"}</td>
                      <td className={`pr-3 ${st === "lost" ? "text-amber-700" : "text-stone-600"}`}>{ago(p.timestamp, now)}</td>
                      <td className="text-right">
                        <a href={gmaps(p.lat, p.lng)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-xs text-stone-500 hover:text-[#D32F2F] underline-offset-2 hover:underline">
                          Google Maps
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Jobs */}
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h4 className="font-medium text-stone-900 flex items-center gap-2"><Truck className="w-4 h-4 text-[#D32F2F]" /> งาน ({jobs.length})</h4>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${input} w-auto`}>
            <option value="open">งานที่ยังไม่ปิด</option>
            <option value="recent">ยังไม่ปิด + ปิดแล้วใน 14 วัน</option>
            <option value="all">ประวัติทั้งหมด</option>
            <optgroup label="ตามสถานะ">
              {Object.entries(STATUS_TH).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </optgroup>
          </select>
        </div>
        {jobs.length === 0 ? (
          <p className="text-sm text-stone-500">
            {statusFilter === "open" ? "ไม่มีงานค้าง งานที่ปิดแล้วดูได้จาก \"ประวัติทั้งหมด\"" : "ไม่มีงาน"}
          </p>
        ) : (
          <div className="divide-y divide-stone-100">
            {jobs.map((j) => (
              <div key={j.id} className="py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`px-2 py-0.5 rounded border text-xs ${STATUS_TH[j.status]?.cls ?? ""}`}>{STATUS_TH[j.status]?.label ?? j.status}</span>
                  <span className="font-medium text-stone-900">{j.jobNo}</span>
                  <span className="text-sm text-stone-600">{j.customer} · {j.origin} → {j.destination}</span>
                  <span className="text-xs text-stone-500">{j.driver ? `${j.driver.code} ${j.driver.name}` : "ไม่มีคนขับ"} · เริ่ม {fmt(j.plannedStart)}</span>
                  <span className="ml-auto flex gap-2">
                    <button onClick={() => toggleJob(j.id)} className={`${btn} border border-stone-300 text-stone-700 hover:bg-stone-50`}>
                      <Route className="w-4 h-4" /> {openJob === j.id ? "ซ่อน" : `เส้นทาง/ซีล (${j.seals.length})`}
                    </button>
                    {!["completed", "cancelled"].includes(j.status) && (
                      <button onClick={() => cancelJob(j)} className={`${btn} text-red-700 hover:bg-red-50`} aria-label={`ยกเลิกงาน ${j.jobNo}`}>
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </span>
                </div>
                {openJob === j.id && (
                  <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-stone-500 mb-1">
                        เริ่ม {fmt(j.startedAt)} · ถึง {fmt(j.arrivedAt)} · ปิด {fmt(j.completedAt)} · {j.pointCount} จุด GPS
                      </p>
                      {track === null ? (
                        <div className="h-64 flex items-center justify-center text-stone-400"><Loader2 className="w-5 h-5 animate-spin" /></div>
                      ) : (
                        <TrackSketch points={track} />
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 content-start">
                      {j.seals.length === 0 && <p className="text-sm text-stone-500 col-span-2">ยังไม่มีรูปซีล</p>}
                      {j.seals.map((s) => (
                        <a key={s.id} href={s.photoUrl} target="_blank" rel="noreferrer" className="block border border-stone-200 rounded-md overflow-hidden hover:border-[#D32F2F]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={s.photoUrl} alt={`ซีล ${s.sealNumber}`} className="w-full h-32 object-cover bg-stone-100" loading="lazy" />
                          <div className="p-2 text-xs">
                            <div className="font-medium text-stone-900">{s.sealNumber}</div>
                            <div className="text-stone-500">{SEAL_TH[s.sealType] ?? s.sealType} · {fmt(s.recordedAt)}</div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Drivers */}
      <div className={card}>
        <h4 className="font-medium text-stone-900 flex items-center gap-2 mb-3"><User className="w-4 h-4 text-[#D32F2F]" /> บัญชีคนขับ ({drivers.length})</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-stone-500 border-b border-stone-200">
              <tr><th className="py-2 pr-3">รหัส</th><th className="pr-3">ชื่อ</th><th className="pr-3">เบอร์</th><th className="pr-3">รถ</th><th className="pr-3">เริ่มงาน / อายุงาน</th><th className="pr-3">เข้าระบบล่าสุด</th><th /></tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id} className={`border-b border-stone-100 ${d.isActive ? "" : "opacity-50"}`}>
                  <td className="py-2 pr-3 font-medium">{d.code}</td>
                  <td className="pr-3">{d.name}</td>
                  <td className="pr-3">{d.phone}</td>
                  <td className="pr-3">{[d.plateNumber, d.vehicleType].filter(Boolean).join(" · ") || "-"}</td>
                  <td className="pr-3">
                    {d.startDate ? (
                      <>
                        <div>{thDate(d.startDate)}</div>
                        <div className="text-xs text-stone-500">{tenure(d.startDate)}</div>
                      </>
                    ) : (
                      <button onClick={() => setEditDriver(d)} className="text-xs text-[#D32F2F] hover:underline">+ ใส่วันเริ่มงาน</button>
                    )}
                  </td>
                  <td className="pr-3">{fmt(d.lastLoginAt)}</td>
                  <td className="text-right whitespace-nowrap">
                    <button onClick={() => setEditDriver(d)} className={`${btn} text-stone-600 hover:bg-stone-50`} aria-label={`แก้ไขข้อมูล ${d.code}`} title="แก้ไขข้อมูลคนขับ"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => resetPassword(d)} className={`${btn} text-stone-600 hover:bg-stone-50`} aria-label={`ตั้งรหัสผ่านใหม่ ${d.code}`}><KeyRound className="w-4 h-4" /></button>
                    <button onClick={() => toggleActive(d)} className={`${btn} ${d.isActive ? "text-red-700 hover:bg-red-50" : "text-emerald-700 hover:bg-emerald-50"}`} aria-label={d.isActive ? "ระงับ" : "เปิดใช้งาน"}>
                      {d.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editDriver && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setEditDriver(null)}>
          <form
            key={editDriver.id}
            onSubmit={submitProfile}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-md w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 grid gap-3 md:grid-cols-2"
          >
            <h4 className="md:col-span-2 font-medium text-stone-900 flex items-center gap-2">
              <Pencil className="w-4 h-4 text-[#D32F2F]" /> ข้อมูลคนขับ {editDriver.code}
              <span className="text-xs font-normal text-stone-500">(แสดงในหน้า &quot;ข้อมูลของฉัน&quot; ในแอป)</span>
            </h4>
            {[
              { name: "name", label: "ชื่อ-นามสกุล", value: editDriver.name, required: true },
              { name: "phone", label: "เบอร์โทร", value: editDriver.phone, required: true },
              { name: "position", label: "ตำแหน่ง", value: editDriver.position, placeholder: "เช่น พนักงานขับรถหัวลาก" },
              { name: "startDate", label: "วันเริ่มงาน", value: editDriver.startDate, type: "date" },
              { name: "plateNumber", label: "ทะเบียนรถประจำ", value: editDriver.plateNumber },
              { name: "vehicleType", label: "ประเภทรถ", value: editDriver.vehicleType, placeholder: "เช่น หัวลาก 22 ล้อ" },
              { name: "licenseType", label: "ประเภทใบขับขี่", value: editDriver.licenseType, placeholder: "เช่น ท.2, ท.3" },
              { name: "licenseNumber", label: "เลขที่ใบขับขี่", value: editDriver.licenseNumber },
              { name: "licenseExpiry", label: "ใบขับขี่หมดอายุ", value: editDriver.licenseExpiry, type: "date" },
              { name: "emergencyContact", label: "ผู้ติดต่อฉุกเฉิน", value: editDriver.emergencyContact, placeholder: "ชื่อ / ความสัมพันธ์ / เบอร์" },
            ].map((fld) => (
              <label key={fld.name} className="text-xs text-stone-600 space-y-1">
                <span>{fld.label}{fld.required && " *"}</span>
                <input
                  name={fld.name}
                  type={fld.type || "text"}
                  defaultValue={fld.value ?? ""}
                  required={fld.required}
                  placeholder={fld.placeholder}
                  max={fld.name === "startDate" ? new Date().toISOString().slice(0, 10) : undefined}
                  className={input}
                />
              </label>
            ))}
            <div className="md:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditDriver(null)} className={`${btn} text-stone-600 hover:bg-stone-50`}>ยกเลิก</button>
              <button type="submit" className={`${btn} bg-[#D32F2F] hover:bg-red-700 text-white`}>บันทึก</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/** Lightweight route sketch (no map tiles): start = green, end = red. */
function TrackSketch({ points }: { points: { lat: number; lng: number; t: number; speed: number | null }[] }) {
  if (points.length === 0) return <div className="h-64 flex items-center justify-center text-sm text-stone-500 border border-dashed border-stone-200 rounded-md">ยังไม่มีจุด GPS ของงานนี้</div>;
  const W = 600, H = 300, P = 16;
  const lats = points.map((p) => p.lat), lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const span = Math.max(maxLat - minLat, maxLng - minLng, 0.001);
  const x = (lng: number) => P + ((lng - minLng) / span) * (W - 2 * P);
  const y = (lat: number) => H - P - ((lat - minLat) / span) * (H - 2 * P);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(p.lng).toFixed(1)},${y(p.lat).toFixed(1)}`).join(" ");
  const first = points[0], last = points[points.length - 1];
  const dir = `https://www.google.com/maps/dir/${first.lat},${first.lng}/${last.lat},${last.lng}`;
  return (
    <div className="space-y-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-64 rounded-md border border-stone-200 bg-stone-50" role="img" aria-label="เส้นทางย้อนหลัง">
        <path d={d} fill="none" stroke="#D32F2F" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(first.lng)} cy={y(first.lat)} r={6} fill="#059669" />
        <circle cx={x(last.lng)} cy={y(last.lat)} r={6} fill="#D32F2F" stroke="#fff" strokeWidth={2} />
      </svg>
      <p className="text-xs text-stone-500">
        {fmt(first.t)} → {fmt(last.t)} ·{" "}
        <a href={dir} target="_blank" rel="noreferrer" className="underline hover:text-[#D32F2F]">เปิดจุดเริ่ม–จุดล่าสุดใน Google Maps</a>
      </p>
    </div>
  );
}
