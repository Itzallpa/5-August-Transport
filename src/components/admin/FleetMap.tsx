"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, LocateFixed, Loader2, Route } from "lucide-react";
import { recentTrailsAction, type PositionRow, type TrailRow } from "@/app/actions/driver-ops-actions";

/*
 * Large live map of every vehicle (Leaflet + OpenStreetMap tiles).
 * Leaflet is loaded once from the unpkg CDN so the project needs no new npm dependency.
 */

// Leaflet's global namespace; typed loosely on purpose (no @types/leaflet in this project).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LeafletNS = any;

const LEAFLET_VERSION = "1.9.4";
let leafletPromise: Promise<LeafletNS> | null = null;

export function loadLeaflet(): Promise<LeafletNS> {
  const w = window as unknown as { L?: LeafletNS };
  if (w.L) return Promise.resolve(w.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;
    js.async = true;
    js.onload = () => resolve(w.L);
    js.onerror = () => {
      leafletPromise = null;
      reject(new Error("load leaflet failed"));
    };
    document.head.appendChild(js);
  });
  return leafletPromise;
}

// Distinct, readable route colours; each vehicle keeps its colour while the page is open.
const TRAIL_COLORS = ["#2563eb", "#16a34a", "#9333ea", "#ea580c", "#0891b2", "#db2777", "#ca8a04", "#4f46e5"];
const TRAIL_OPTIONS = [0, 2, 6, 12, 24] as const; // hours; 0 = off

const LIVE_MS = 10 * 60 * 1000; // older than this = vehicle shown as "no recent signal"

export type VehicleState = "live" | "lost" | "off";
/** live = on a job and reporting; lost = on a job but silent > 10 min (check on it); off = no job in progress, app switched off. */
export function vehicleState(p: PositionRow, now: number): VehicleState {
  if (!p.onDuty) return "off";
  return now - p.timestamp <= LIVE_MS ? "live" : "lost";
}
const STATE_COLOR: Record<VehicleState, string> = { live: "#D32F2F", lost: "#d97706", off: "#a8a29e" };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function ago(ms: number, now: number) {
  const m = Math.round((now - ms) / 60000);
  return m < 1 ? "เมื่อสักครู่" : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.round(m / 60)} ชม.ที่แล้ว` : `${Math.round(m / 1440)} วันที่แล้ว`;
}

// Lucide "truck" glyph, inlined so the marker needs no extra assets.
export const TRUCK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff"
  stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
  <path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
  <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`;

function markerHtml(p: PositionRow, state: VehicleState, selected: boolean) {
  const live = state === "live";
  const color = STATE_COLOR[state];
  const label = esc(p.plateNumber || p.code) + (state === "off" ? " · ปิดระบบ" : state === "lost" ? " · ขาดสัญญาณ" : "");
  // Heading arrow only while actually moving; a parked GPS reports a random bearing.
  const moving = live && p.bearing !== null && (p.speed ?? 0) >= 3;
  const arrow = moving
    ? `<div style="position:absolute;inset:-9px;transform:rotate(${p.bearing}deg)">
         <div style="position:absolute;left:50%;top:0;transform:translateX(-50%);width:0;height:0;
                     border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:9px solid ${color}"></div>
       </div>`
    : "";
  return `
    <div style="display:flex;align-items:center;gap:6px;transform:translate(-18px,-18px);white-space:nowrap;opacity:${state === "off" && !selected ? 0.75 : 1}">
      <div style="position:relative;width:36px;height:36px;flex:none">
        ${arrow}
        <div style="position:absolute;inset:0;border-radius:50%;background:${color};border:3px solid #fff;display:flex;
                    align-items:center;justify-content:center;
                    box-shadow:0 0 0 ${selected ? "5px rgba(211,47,47,.35)" : "1px rgba(0,0,0,.25)"},0 3px 8px rgba(0,0,0,.35)">
          ${TRUCK_SVG}
        </div>
      </div>
      <div style="background:#fff;border:1px solid ${color};color:#1c1917;border-radius:6px;padding:1px 6px;
                  font:600 12px/18px system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.2)">${label}</div>
    </div>`;
}

function popupHtml(p: PositionRow, now: number, trail: "shown" | "hidden" | "none") {
  const gmaps = `https://www.google.com/maps?q=${p.lat},${p.lng}`;
  return `
    <div style="font:13px/1.5 system-ui,sans-serif;min-width:180px">
      <div style="font-weight:600">${esc(p.code)} ${esc(p.name)}</div>
      ${p.plateNumber ? `<div style="color:#78716c">ทะเบียน ${esc(p.plateNumber)}</div>` : ""}
      <div>งาน: ${esc(p.jobNo || "-")}</div>
      <div>ความเร็ว: ${p.speed !== null ? Math.round(p.speed) + " กม./ชม." : "-"} · แบต ${p.battery !== null ? p.battery + "%" : "-"}</div>
      ${p.onDuty ? "" : `<div style="color:#78716c">ปิดระบบแล้ว (ไม่มีงานที่กำลังวิ่ง) · ตำแหน่งสุดท้าย</div>`}
      <div style="color:${p.onDuty && now - p.timestamp > LIVE_MS ? "#b45309" : "#57534e"}">อัปเดต ${ago(p.timestamp, now)}</div>
      ${trail === "none" ? "" : `<div style="color:#2563eb">${trail === "shown" ? "แตะรถเพื่อซ่อนเส้นทาง" : "แตะรถเพื่อแสดงเส้นทาง"}</div>`}
      <a href="${gmaps}" target="_blank" rel="noreferrer" style="color:#D32F2F">เปิดใน Google Maps</a>
    </div>`;
}

export default function FleetMap({
  positions: allPositions,
  now,
  selectedId,
  onSelect,
}: {
  positions: PositionRow[];
  now: number;
  selectedId: string | null;
  onSelect: (driverId: string) => void;
}) {
  // Vehicles whose driver has finished work are hidden by default, but can be shown (e.g. while waiting for the next job).
  const [showOff, setShowOff] = useState(false);
  const positions = useMemo(
    () => allPositions.filter((p) => showOff || p.onDuty || p.driverId === selectedId),
    [allPositions, showOff, selectedId]
  );
  const box = useRef<HTMLDivElement>(null);
  const L = useRef<LeafletNS>(null);
  const map = useRef<LeafletNS>(null);
  const markers = useRef(new Map<string, LeafletNS>());
  const fitted = useRef(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [full, setFull] = useState(false);
  const [trailHours, setTrailHours] = useState<number>(12);
  const [trails, setTrails] = useState<TrailRow[]>([]);
  const trailLayer = useRef<LeafletNS>(null);
  const colorOf = useRef(new Map<string, string>());
  // Vehicles whose route the admin switched off by tapping the truck (or its line).
  const [hiddenTrails, setHiddenTrails] = useState<Set<string>>(() => new Set());
  const toggleTrail = useCallback(
    (id: string) =>
      setHiddenTrails((prev) => {
        const next = new Set(prev);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    []
  );

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    const markerMap = markers.current;
    loadLeaflet()
      .then((leaflet) => {
        if (cancelled || !box.current || map.current) return;
        L.current = leaflet;
        map.current = leaflet.map(box.current, { zoomControl: true }).setView([13.75, 100.6], 9); // Bangkok area
        leaflet
          .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          })
          .addTo(map.current);
        trailLayer.current = leaflet.layerGroup().addTo(map.current);
        setReady(true);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      trailLayer.current = null;
      markerMap.clear();
      fitted.current = false;
    };
  }, []);

  const fitAll = () => {
    const pts = positions.map((p) => [p.lat, p.lng]);
    if (!map.current || pts.length === 0) return;
    if (pts.length === 1) map.current.setView(pts[0], 14);
    else map.current.fitBounds(pts, { padding: [48, 48], maxZoom: 14 });
  };

  // Sync markers with the latest positions.
  useEffect(() => {
    if (!ready) return;
    const leaflet = L.current;
    const seen = new Set<string>();
    for (const p of positions) {
      seen.add(p.driverId);
      const state = vehicleState(p, now);
      const live = state === "live";
      const icon = leaflet.divIcon({ className: "", html: markerHtml(p, state, p.driverId === selectedId), iconSize: [0, 0] });
      let m = markers.current.get(p.driverId);
      if (!m) {
        m = leaflet.marker([p.lat, p.lng], { icon }).addTo(map.current);
        m.on("click", () => {
          onSelect(p.driverId);
          toggleTrail(p.driverId);
        });
        markers.current.set(p.driverId, m);
      } else {
        m.setLatLng([p.lat, p.lng]).setIcon(icon);
      }
      m.setZIndexOffset(p.driverId === selectedId ? 1000 : live ? 500 : state === "lost" ? 300 : 0);
      const hasTrail = trailHours > 0 && trails.some((t) => t.driverId === p.driverId);
      const html = popupHtml(p, now, !hasTrail ? "none" : hiddenTrails.has(p.driverId) ? "hidden" : "shown");
      if (m.getPopup()) m.setPopupContent(html);
      else m.bindPopup(html);
    }
    for (const [id, m] of markers.current) {
      if (!seen.has(id)) {
        m.remove();
        markers.current.delete(id);
      }
    }
    if (!fitted.current && positions.length > 0) {
      fitted.current = true;
      fitAll();
    }
    // fitAll only reads positions; re-running on its identity is unnecessary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, positions, now, selectedId, onSelect, toggleTrail, trails, trailHours, hiddenTrails]);

  // Fly to the vehicle picked in the table.
  useEffect(() => {
    if (!ready || !selectedId) return;
    const m = markers.current.get(selectedId);
    if (!m) return;
    map.current.flyTo(m.getLatLng(), Math.max(map.current.getZoom(), 14), { duration: 0.6 });
    m.openPopup();
  }, [ready, selectedId]);

  // Leaflet must re-measure after the container changes size.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => map.current?.invalidateSize(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    if (full) window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [full, ready]);

  // Reload the driven routes whenever new positions arrive (every poll) or the range changes.
  useEffect(() => {
    if (!trailHours) return;
    let alive = true;
    recentTrailsAction(trailHours).then((r) => alive && r.success && setTrails(r.data));
    return () => {
      alive = false;
    };
  }, [positions, trailHours]);

  // Draw routes under the markers: white casing + coloured line; selected vehicle drawn thicker and on top.
  useEffect(() => {
    if (!ready || !trailLayer.current) return;
    const leaflet = L.current;
    const layer = trailLayer.current;
    layer.clearLayers();
    const names = new Map(positions.map((p) => [p.driverId, p.plateNumber || p.code]));
    const latest = new Map(positions.map((p) => [p.driverId, p]));
    const ordered = (trailHours ? [...trails] : []).sort((a, b) => Number(a.driverId === selectedId) - Number(b.driverId === selectedId));
    for (const t of ordered) {
      if (hiddenTrails.has(t.driverId)) continue;
      let color = colorOf.current.get(t.driverId);
      if (!color) {
        color = TRAIL_COLORS[colorOf.current.size % TRAIL_COLORS.length];
        colorOf.current.set(t.driverId, color);
      }
      const sel = t.driverId === selectedId;
      const dim = selectedId !== null && !sel;
      const weight = sel ? 6 : 4;
      // One continuous line: recorded stretches, the stretches between them, and on to the truck's newest fix.
      const parts: [number, number][][] = [...t.segments, ...t.gaps];
      const cur = latest.get(t.driverId);
      if (t.end && cur && cur.timestamp > t.end.t) parts.push([[t.end.lat, t.end.lng], [cur.lat, cur.lng]]);
      leaflet.polyline(parts, { color: "#fff", weight: weight + 4, opacity: dim ? 0.4 : 0.9, interactive: false }).addTo(layer);
      const line = leaflet
        .polyline(parts, { color, weight, opacity: dim ? 0.35 : 0.9, lineJoin: "round", lineCap: "round" })
        .addTo(layer);
      const name = esc(names.get(t.driverId) || "");
      line.bindTooltip(`${name} · เส้นทาง ${trailHours} ชม.ล่าสุด (แตะเพื่อซ่อน)`, { sticky: true });
      line.on("click", () => toggleTrail(t.driverId));
      if (t.start) {
        leaflet
          .circleMarker([t.start.lat, t.start.lng], { radius: 5, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 })
          .bindTooltip(`${name} จุดเริ่ม ${new Date(t.start.t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}`)
          .addTo(layer);
      }
    }
  }, [ready, trails, positions, selectedId, trailHours, hiddenTrails, toggleTrail]);

  const count = (st: VehicleState) => allPositions.filter((p) => vehicleState(p, now) === st).length;
  const offCount = count("off");

  return (
    <div className={full ? "fixed inset-0 z-50 bg-white p-3 flex flex-col gap-2" : "space-y-2"}>
      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#D32F2F]" /> วิ่งงาน ส่งสัญญาณอยู่ ({count("live")})</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> วิ่งงานแต่ขาดสัญญาณ &gt;10 นาที ({count("lost")})</span>
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input type="checkbox" checked={showOff} onChange={(e) => setShowOff(e.target.checked)} className="accent-stone-500" />
          <span className="w-2.5 h-2.5 rounded-full bg-stone-400" /> แสดงรถที่ปิดระบบ/รองาน ({offCount})
        </label>
        <span className="ml-auto flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-300">
            <Route className="w-3.5 h-3.5" /> เส้นทาง
            <select value={trailHours} onChange={(e) => setTrailHours(Number(e.target.value))} className="bg-transparent outline-none">
              {TRAIL_OPTIONS.map((h) => (
                <option key={h} value={h}>{h ? `${h} ชม.ล่าสุด` : "ไม่แสดง"}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={fitAll} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-300 hover:bg-stone-50">
            <LocateFixed className="w-3.5 h-3.5" /> ดูทุกคัน
          </button>
          <button type="button" onClick={() => setFull((v) => !v)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-300 hover:bg-stone-50">
            {full ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />} {full ? "ย่อ (Esc)" : "เต็มจอ"}
          </button>
        </span>
      </div>
      <div className={`relative rounded-md border border-stone-200 overflow-hidden ${full ? "flex-1" : "h-[70vh] min-h-[420px]"}`}>
        <div ref={box} className="absolute inset-0 z-0" />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-50 text-sm text-stone-500">
            {error ? "โหลดแผนที่ไม่สำเร็จ (ตรวจสอบอินเทอร์เน็ต)" : <Loader2 className="w-5 h-5 animate-spin" />}
          </div>
        )}
        {ready && positions.length === 0 && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-white/95 border border-stone-200 rounded-md px-3 py-1.5 text-sm text-stone-600">
            ยังไม่มีข้อมูลตำแหน่งจากแอป
          </div>
        )}
      </div>
    </div>
  );
}
