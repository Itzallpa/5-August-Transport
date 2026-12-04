"use client";

import Swal from "sweetalert2";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Phone, Truck, XCircle, Navigation } from "lucide-react";
import { tripAction, cancelStopAction, type TripData, type StopRow } from "@/app/actions/driver-ops-actions";
import { loadLeaflet, TRUCK_SVG, type LeafletNS } from "@/components/admin/FleetMap";

/*
 * Trip page: one job with all its points, like a dispatcher's trip screen.
 * Header (driver · vehicle · trip), counters per point state, a timeline on the left and the map on the right.
 */

type StopState = "completed" | "cancelled" | "delayed" | "ongoing" | "waiting";

const STATE: Record<StopState, { label: string; color: string }> = {
  ongoing: { label: "กำลังดำเนินการ", color: "#2563eb" },
  completed: { label: "เสร็จแล้ว", color: "#16a34a" },
  cancelled: { label: "ยกเลิก", color: "#9ca3af" },
  waiting: { label: "รอ", color: "#475569" },
  delayed: { label: "ล่าช้า", color: "#d97706" },
};
const TABS: ("all" | StopState)[] = ["all", "ongoing", "completed", "cancelled", "waiting", "delayed"];

const JOB_STATUS: Record<string, { label: string; cls: string }> = {
  assigned: { label: "รอเริ่ม", cls: "bg-stone-100 text-stone-700" },
  started: { label: "กำลังวิ่ง", cls: "bg-blue-50 text-blue-700" },
  arrived: { label: "ถึงปลายทาง", cls: "bg-amber-50 text-amber-700" },
  completed: { label: "ปิดงาน", cls: "bg-emerald-50 text-emerald-700" },
  cancelled: { label: "ยกเลิก", cls: "bg-red-50 text-red-700" },
};

/** Exclusive state of one point, so the counters add up to "all". */
function stopState(st: StopRow, jobStatus: string, now: number): StopState {
  if (st.status === "completed") return "completed";
  if (st.status === "cancelled" || jobStatus === "cancelled") return "cancelled";
  if (st.status === "waiting" && st.plannedAt && now > Date.parse(st.plannedAt)) return "delayed";
  if (st.status === "arrived" || jobStatus === "started" || jobStatus === "arrived") return "ongoing";
  if (jobStatus === "completed") return "completed";
  return "waiting";
}

const tf = (v: string | number | null, withDate = true) =>
  v === null
    ? "-"
    : new Date(v).toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok",
        ...(withDate ? { day: "numeric", month: "short" } : {}),
        hour: "2-digit",
        minute: "2-digit",
      });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function km(points: { lat: number; lng: number }[]) {
  let m = 0;
  const r = (d: number) => (d * Math.PI) / 180;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
    m += 2 * 6371000 * Math.asin(Math.sqrt(h));
  }
  return Math.round(m / 100) / 10;
}

function badgeHtml(st: StopRow, state: StopState, focused: boolean) {
  const c = STATE[state].color;
  const ring = focused ? "box-shadow:0 0 0 3px rgba(211,47,47,.45);" : "";
  if (st.kind === "pickup") {
    return `<div style="width:22px;height:22px;border-radius:50%;background:#fff;border:5px solid #16a34a;${ring}"></div>`;
  }
  return `<div style="min-width:26px;height:26px;padding:0 4px;border-radius:5px;background:${c};color:#fff;font:600 13px/26px system-ui,sans-serif;
    text-align:center;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);${ring}">${st.seq}</div>`;
}

export default function TripView({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const [data, setData] = useState<TripData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [tab, setTab] = useState<"all" | StopState>("all");
  const [sideOpen, setSideOpen] = useState(true);
  const [focus, setFocus] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await tripAction(jobId);
    if (r.success) {
      setData(r.data);
      setError(null);
    } else setError(r.error);
    setNow(Date.now());
  }, [jobId]);

  useEffect(() => {
    let alive = true;
    tripAction(jobId).then((r) => {
      if (!alive) return;
      if (r.success) setData(r.data);
      else setError(r.error);
      setNow(Date.now());
    });
    const t = setInterval(() => alive && load(), 15000);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener("keydown", esc);
    };
  }, [jobId, load, onClose]);

  const states = useMemo(() => {
    const m = new Map<string, StopState>();
    data?.stops.forEach((st) => m.set(st.id, stopState(st, data.job.status, now)));
    return m;
  }, [data, now]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: data?.stops.length ?? 0 };
    for (const s of states.values()) c[s] = (c[s] ?? 0) + 1;
    return c;
  }, [data, states]);

  const visible = useMemo(
    () => (data?.stops ?? []).filter((st) => tab === "all" || states.get(st.id) === tab),
    [data, states, tab],
  );

  async function cancelStop(st: StopRow) {
    const ok = await Swal.fire({
      title: `ยกเลิกจุดที่ ${st.seq}?`,
      text: st.name,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ยกเลิกจุดนี้",
      cancelButtonText: "ปิด",
    });
    if (!ok.isConfirmed) return;
    const r = await cancelStopAction(st.id);
    if (!r.success) Swal.fire("ไม่สำเร็จ", r.error, "error");
    load();
  }

  const job = data?.job;
  const planned = data?.stops.map((s) => s.plannedAt).filter((v): v is string => !!v) ?? [];
  const active = job && ["assigned", "started", "arrived"].includes(job.status);

  return (
    <div className="fixed inset-0 z-[2000] bg-white flex flex-col" role="dialog" aria-label="รายละเอียดทริป">
      {/* Header */}
      <div className="flex flex-wrap items-stretch gap-3 px-4 py-3 border-b border-stone-200">
        <button onClick={onClose} className="self-center w-11 h-11 rounded-full bg-[#D32F2F] hover:bg-red-700 text-white flex items-center justify-center shrink-0" aria-label="กลับ">
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 px-4 py-2 border border-stone-200 rounded-md min-w-[220px]">
          <div className="w-10 h-10 rounded-full bg-stone-200 text-stone-600 flex items-center justify-center font-medium shrink-0">
            {data?.driver?.name.trim().charAt(0) ?? "?"}
          </div>
          <div className="leading-tight">
            <div className="text-stone-900">{data?.driver?.name ?? (data ? "ไม่มีคนขับ" : "…")}</div>
            {data?.driver && (
              <a href={`tel:${data.driver.phone}`} className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
                <Phone className="w-3 h-3" /> {data.driver.code} · {data.driver.phone}
              </a>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 px-4 py-2 border border-stone-200 rounded-md min-w-[200px]">
          <Truck className="w-7 h-7 text-stone-400 shrink-0" />
          <div className="leading-tight">
            <div className="text-stone-900">{job?.plateNumber || data?.driver?.plateNumber || "-"}</div>
            <div className="text-sm text-stone-500">{data?.driver?.vehicleType || "ไม่ระบุประเภทรถ"}</div>
          </div>
        </div>

        <div className="sm:ml-auto flex flex-col justify-center px-4 py-2 border border-stone-200 rounded-md">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#D32F2F] text-white font-medium">{job?.jobNo ?? "…"}</span>
            {job && <span className={`px-2 py-0.5 rounded text-sm ${JOB_STATUS[job.status]?.cls ?? ""}`}>{JOB_STATUS[job.status]?.label ?? job.status}</span>}
            {job && <span className="text-sm text-stone-500">{job.customer}</span>}
          </div>
          <div className="text-sm text-stone-600 mt-1">
            {planned.length ? `${tf(planned[0])} – ${tf(planned[planned.length - 1])}` : `เริ่ม ${tf(job?.plannedStart ?? null)}`}
          </div>
        </div>
      </div>

      {/* Counters */}
      <div className="flex items-end gap-1 px-4 border-b border-stone-200 overflow-x-auto shadow-sm">
        {TABS.map((t) => {
          const on = tab === t;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 pt-2 pb-2 text-left border-b-[3px] transition-colors ${on ? "border-[#D32F2F]" : "border-transparent hover:bg-stone-50"}`}
            >
              <div className={`text-3xl font-semibold leading-none ${on ? "text-stone-900" : "text-stone-400"}`} style={!on && t !== "all" && (counts[t] ?? 0) > 0 ? { color: STATE[t as StopState].color } : undefined}>
                {counts[t] ?? 0}
              </div>
              <div className={`text-sm mt-1 ${on ? "text-stone-900 font-medium" : "text-stone-500"}`}>{t === "all" ? "ทั้งหมด" : STATE[t].label}</div>
            </button>
          );
        })}
        {data && (
          <div className="ml-auto pb-2 text-right text-xs text-stone-500 whitespace-nowrap">
            <div>ระยะตาม GPS {km(data.track)} กม. · {data.track.length} จุด</div>
            <div>
              {data.position ? `ตำแหน่งล่าสุด ${tf(data.position.t)}` : "ยังไม่มีตำแหน่ง"}
              {active && " · อัปเดตทุก 15 วินาที"}
            </div>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        <aside className={`${sideOpen ? "w-80" : "w-11"} shrink-0 border-r border-stone-200 flex flex-col transition-[width] duration-200`}>
          <button onClick={() => setSideOpen((v) => !v)} className="m-2 self-start w-8 h-8 border border-stone-200 rounded flex items-center justify-center text-stone-500 hover:bg-stone-50" aria-label={sideOpen ? "ซ่อนรายการ" : "แสดงรายการ"}>
            {sideOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          {sideOpen && (
            <div className="flex-1 overflow-y-auto px-3 pb-4">
              {!data && !error && <div className="py-10 flex justify-center text-stone-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
              {error && <p className="text-sm text-red-700 p-2">{error}</p>}
              {data && visible.length === 0 && <p className="text-sm text-stone-500 p-2">ไม่มีจุดในหมวดนี้</p>}
              <ol className="relative">
                {visible.map((st, i) => {
                  const state = states.get(st.id)!;
                  const real = !st.id.endsWith("-o") && !st.id.endsWith("-d");
                  return (
                    <li key={st.id} className="relative pl-10 pb-4">
                      {i < visible.length - 1 && <span className="absolute left-[14px] top-7 bottom-0 w-px bg-stone-200" />}
                      <span className="absolute left-0 top-0.5" dangerouslySetInnerHTML={{ __html: badgeHtml(st, state, false) }} />
                      <button onClick={() => setFocus(st.id)} className={`w-full text-left rounded-md px-2 py-1.5 -mx-2 ${focus === st.id ? "bg-red-50" : "hover:bg-stone-50"}`}>
                        <div className="flex items-start gap-2">
                          <span className="font-medium text-stone-900 flex-1">{st.kind === "pickup" ? `รับสินค้า · ${st.name}` : st.name}</span>
                          <span className="text-xs whitespace-nowrap" style={{ color: STATE[state].color }}>{st.status === "arrived" ? "ถึงแล้ว" : STATE[state].label}</span>
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          นัด {tf(st.plannedAt)}
                          {st.arrivedAt && ` · ถึง ${tf(st.arrivedAt, false)}`}
                          {st.completedAt && st.status === "completed" && ` · เสร็จ ${tf(st.completedAt, false)}`}
                        </div>
                        {st.lat === null && <div className="text-xs text-amber-700 mt-0.5">ไม่มีพิกัด (ไม่ได้เลือกจากสถานที่ที่บันทึกไว้)</div>}
                      </button>
                      {real && active && (st.status === "waiting" || st.status === "arrived") && (
                        <button onClick={() => cancelStop(st)} className="absolute right-0 top-8 text-stone-300 hover:text-red-600" aria-label={`ยกเลิกจุดที่ ${st.seq}`} title="ยกเลิกจุดนี้">
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>

              {data && data.job.seals.length > 0 && (
                <div className="mt-2 border-t border-stone-200 pt-3">
                  <div className="text-xs text-stone-500 mb-2">ซีล ({data.job.seals.length})</div>
                  <div className="grid grid-cols-2 gap-2">
                    {data.job.seals.map((s) => (
                      <a key={s.id} href={s.photoUrl} target="_blank" rel="noreferrer" className="block border border-stone-200 rounded overflow-hidden hover:border-[#D32F2F]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={s.photoUrl} alt={`ซีล ${s.sealNumber}`} className="w-full h-20 object-cover bg-stone-100" loading="lazy" />
                        <div className="px-1.5 py-1 text-xs text-stone-700 truncate">{s.sealNumber}</div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {data?.job.note && <p className="mt-3 text-xs text-stone-500 border-t border-stone-200 pt-3">หมายเหตุ: {data.job.note}</p>}
            </div>
          )}
        </aside>

        <div className="flex-1 relative">
          {data && <TripMap data={data} states={states} tab={tab} focus={focus} onFocus={setFocus} live={!!active} />}
        </div>
      </div>
    </div>
  );
}

function TripMap({
  data,
  states,
  tab,
  focus,
  onFocus,
  live,
}: {
  data: TripData;
  states: Map<string, StopState>;
  tab: "all" | StopState;
  focus: string | null;
  onFocus: (id: string) => void;
  live: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletNS>(null);
  const layer = useRef<LeafletNS>(null);
  const markers = useRef(new Map<string, LeafletNS>());
  const fitted = useRef(false);
  const [L, setL] = useState<LeafletNS>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadLeaflet()
      .then((lib) => alive && setL(() => lib))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!L || !el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: true }).setView([13.75, 100.52], 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [L]);

  // Redraw everything on each refresh (a trip has at most a few dozen points).
  useEffect(() => {
    if (!L || !map.current) return;
    const g = layer.current;
    g.clearLayers();
    markers.current.clear();
    const bounds: [number, number][] = [];

    const line = data.track.map((p) => [p.lat, p.lng] as [number, number]);
    if (live && data.position && line.length) line.push([data.position.lat, data.position.lng]);
    if (line.length > 1) {
      L.polyline(line, { color: "#fff", weight: 8, opacity: 0.9 }).addTo(g);
      L.polyline(line, { color: "#2563eb", weight: 4, opacity: 0.9 }).addTo(g);
      bounds.push(...line);
    }

    for (const st of data.stops) {
      if (st.lat === null || st.lng === null) continue;
      const state = states.get(st.id)!;
      if (tab !== "all" && state !== tab) continue;
      const icon = L.divIcon({ className: "", html: badgeHtml(st, state, focus === st.id), iconSize: [26, 26], iconAnchor: [13, 13] });
      const m = L.marker([st.lat, st.lng], { icon, zIndexOffset: st.kind === "pickup" ? 500 : 1000 }).addTo(g);
      m.bindPopup(
        `<b>${st.kind === "pickup" ? "จุดรับ" : `จุดที่ ${st.seq}`}: ${esc(st.name)}</b><br>` +
          `นัด ${tf(st.plannedAt)} · ${st.status === "arrived" ? "ถึงแล้ว" : STATE[state].label}` +
          (st.arrivedAt ? `<br>ถึง ${tf(st.arrivedAt)}` : "") +
          `<br><a href="https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}" target="_blank" rel="noreferrer">เปิดใน Google Maps</a>`,
      );
      m.on("click", () => onFocus(st.id));
      markers.current.set(st.id, m);
      bounds.push([st.lat, st.lng]);
    }

    if (data.position && live) {
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:34px;height:34px;border-radius:50%;background:#D32F2F;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);
          display:flex;align-items:center;justify-content:center">${TRUCK_SVG}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      L.marker([data.position.lat, data.position.lng], { icon, zIndexOffset: 2000 })
        .addTo(g)
        .bindTooltip(`${esc(data.job.plateNumber || data.driver?.name || "")} · ${tf(data.position.t)}`);
      bounds.push([data.position.lat, data.position.lng]);
    }

    if (!fitted.current && bounds.length) {
      fitted.current = true;
      if (bounds.length === 1) map.current.setView(bounds[0], 15);
      else map.current.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
    }
  }, [L, data, states, tab, focus, live, onFocus]);

  useEffect(() => {
    if (!focus || !map.current) return;
    const m = markers.current.get(focus);
    if (m) {
      map.current.setView(m.getLatLng(), Math.max(map.current.getZoom(), 15));
      m.openPopup();
    }
  }, [focus]);

  const pinless = data.stops.every((s) => s.lat === null);
  return (
    <>
      <div ref={el} className="absolute inset-0 bg-stone-100" />
      {!L && !failed && <div className="absolute inset-0 flex items-center justify-center text-stone-400"><Loader2 className="w-6 h-6 animate-spin" /></div>}
      {failed && <div className="absolute inset-0 flex items-center justify-center text-sm text-stone-500">โหลดแผนที่ไม่สำเร็จ ตรวจสอบอินเทอร์เน็ต</div>}
      {L && pinless && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-white/95 border border-stone-200 rounded-md px-3 py-2 text-xs text-stone-600 shadow flex items-center gap-2">
          <Navigation className="w-3.5 h-3.5" /> งานนี้ไม่มีพิกัดของจุดรับ-ส่ง เลือกจุดจาก &quot;สถานที่&quot; ตอนสร้างงานเพื่อให้ปักหมุดบนแผนที่
        </div>
      )}
    </>
  );
}
