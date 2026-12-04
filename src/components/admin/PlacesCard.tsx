"use client";

import Swal from "sweetalert2";
import { useState } from "react";
import { MapPinned, Plus, Pencil, EyeOff, Eye } from "lucide-react";
import { savePlaceAction, setPlaceActiveAction, type PlaceRow } from "@/app/actions/driver-ops-actions";

const input = "w-full px-3 py-2 rounded-md border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-200";
const btn = "inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors";

/**
 * Saved places (DC, hub, customer sites) with a pin. Picking one in the job form puts the point on the map,
 * lets the system mark "arrived" from GPS, and flags late arrivals.
 */
export default function PlacesCard({ places, onChanged }: { places: PlaceRow[]; onChanged: () => void }) {
  const [edit, setEdit] = useState<PlaceRow | "new" | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const list = places.filter((p) => showHidden || p.isActive);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await savePlaceAction({
      id: edit && edit !== "new" ? edit.id : undefined,
      name: String(f.get("name") ?? ""),
      coords: String(f.get("coords") ?? ""),
      address: String(f.get("address") ?? ""),
      radiusM: Number(f.get("radiusM") || 300),
    });
    if (!r.success) return Swal.fire("บันทึกไม่สำเร็จ", r.error, "error");
    setEdit(null);
    onChanged();
  }

  async function toggle(p: PlaceRow) {
    await setPlaceActiveAction(p.id, !p.isActive);
    onChanged();
  }

  const current = edit && edit !== "new" ? edit : null;

  return (
    <div className="p-5 rounded-md bg-white border border-stone-200">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h4 className="font-medium text-stone-900 flex items-center gap-2"><MapPinned className="w-4 h-4 text-[#D32F2F]" /> สถานที่ (จุดรับ-ส่ง) ({places.filter((p) => p.isActive).length})</h4>
          <p className="text-xs text-stone-500 mt-0.5">บันทึกครั้งเดียว แล้วเลือกตอนสร้างงาน ระบบจะปักหมุดบนแผนที่และรู้เองเมื่อรถถึง</p>
        </div>
        <div className="flex gap-2">
          {places.some((p) => !p.isActive) && (
            <button onClick={() => setShowHidden((v) => !v)} className={`${btn} text-stone-600 hover:bg-stone-50`}>
              {showHidden ? "ซ่อนที่ปิดใช้" : "แสดงที่ปิดใช้"}
            </button>
          )}
          <button onClick={() => setEdit("new")} className={`${btn} border border-stone-300 text-stone-700 hover:bg-stone-50`}>
            <Plus className="w-4 h-4" /> เพิ่มสถานที่
          </button>
        </div>
      </div>

      {edit && (
        <form key={current?.id ?? "new"} onSubmit={submit} className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4 p-3 rounded-md bg-stone-50 border border-stone-200">
          <label className="text-xs text-stone-600 space-y-1">
            <span>ชื่อ *</span>
            <input name="name" required defaultValue={current?.name} placeholder="เช่น SOCN, Hub ชลบุรี" className={input} />
          </label>
          <label className="text-xs text-stone-600 space-y-1 md:col-span-2">
            <span>พิกัด หรือ ลิงก์ Google Maps *</span>
            <input
              name="coords"
              required
              defaultValue={current ? `${current.lat}, ${current.lng}` : ""}
              placeholder="13.7563, 100.5018  หรือวางลิงก์ Google Maps"
              className={input}
            />
          </label>
          <label className="text-xs text-stone-600 space-y-1">
            <span>รัศมีถือว่า &quot;ถึงแล้ว&quot; (เมตร)</span>
            <input name="radiusM" type="number" min={50} max={5000} step={50} defaultValue={current?.radiusM ?? 300} className={input} />
          </label>
          <label className="text-xs text-stone-600 space-y-1 md:col-span-3">
            <span>ที่อยู่ / หมายเหตุ</span>
            <input name="address" defaultValue={current?.address ?? ""} placeholder="ไม่บังคับ" className={input} />
          </label>
          <div className="flex items-end justify-end gap-2">
            <button type="button" onClick={() => setEdit(null)} className={`${btn} text-stone-600 hover:bg-white`}>ยกเลิก</button>
            <button type="submit" className={`${btn} bg-[#D32F2F] hover:bg-red-700 text-white`}>บันทึก</button>
          </div>
          <p className="md:col-span-4 text-xs text-stone-500">
            วิธีเอาพิกัด: เปิด Google Maps → กดค้างที่จุด → ตัวเลขพิกัดจะขึ้นด้านบน แตะเพื่อคัดลอก แล้ววางที่นี่
          </p>
        </form>
      )}

      {list.length === 0 ? (
        <p className="text-sm text-stone-500">ยังไม่มีสถานที่ กด &quot;เพิ่มสถานที่&quot; เพื่อเริ่ม</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-stone-500 border-b border-stone-200">
              <tr><th className="py-2 pr-3">ชื่อ</th><th className="pr-3">พิกัด</th><th className="pr-3">รัศมี</th><th className="pr-3">ที่อยู่</th><th /></tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={`border-b border-stone-100 ${p.isActive ? "" : "opacity-50"}`}>
                  <td className="py-2 pr-3 font-medium text-stone-900">{p.name}</td>
                  <td className="pr-3">
                    <a href={`https://www.google.com/maps?q=${p.lat},${p.lng}`} target="_blank" rel="noreferrer" className="text-stone-600 hover:text-[#D32F2F] hover:underline">
                      {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                    </a>
                  </td>
                  <td className="pr-3 text-stone-600">{p.radiusM} ม.</td>
                  <td className="pr-3 text-stone-500 text-xs">{p.address || "-"}</td>
                  <td className="text-right whitespace-nowrap">
                    <button onClick={() => setEdit(p)} className={`${btn} text-stone-600 hover:bg-stone-50`} aria-label={`แก้ไข ${p.name}`}><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => toggle(p)} className={`${btn} text-stone-600 hover:bg-stone-50`} aria-label={p.isActive ? `ปิดใช้ ${p.name}` : `เปิดใช้ ${p.name}`} title={p.isActive ? "ปิดใช้ (ไม่แสดงตอนสร้างงาน)" : "เปิดใช้"}>
                      {p.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
