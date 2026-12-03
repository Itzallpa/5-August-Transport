"use client";

import { escapeHtml } from "@/lib/utils";
import { useState } from "react";
import { Calculator, Phone, CheckCircle2, ArrowRight, ShieldCheck, Truck, Users, Award } from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import Swal from "sweetalert2";
import { DEFAULT_QUOTE_RATES, type QuoteRate, type SiteLayout } from "@/lib/site-layout";
import { Editable, EditText } from "@/components/editor/EditorContext";

const REGIONS = [
  { id: "bkk", name: "กรุงเทพฯ และปริมณฑล" },
  { id: "central", name: "ภาคกลาง (อยุธยา, สระบุรี, นครปฐม)" },
  { id: "east", name: "ภาคตะวันออก / แหลมฉบัง (ชลบุรี, ระยอง)" },
  { id: "north", name: "ภาคเหนือ (เชียงใหม่, พิษณุโลก, ลำปาง)" },
  { id: "northeast", name: "ภาคตะวันออกเฉียงเหนือ (โคราช, ขอนแก่น, อุดร)" },
  { id: "south", name: "ภาคใต้ (สุราษฎร์ธานี, สงขลา, ภูเก็ต)" },
];

export default function QuoteCalculator({
  content,
  rates,
  layout,
}: {
  content?: Partial<SiteContentData>;
  rates?: QuoteRate[];
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const rateList = rates && rates.length > 0 ? rates : DEFAULT_QUOTE_RATES;
  const TRUCK_RATES: Record<string, QuoteRate> = Object.fromEntries(rateList.map((r) => [r.id, r]));

  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const quoteTitle = content?.quoteTitle || "Request A Free Quote";
  const quoteSubtitle = content?.quoteSubtitle || "ประเมินราคาค่าขนส่งฟรี";
  const quoteNotice =
    content?.quoteNotice ||
    "คำนวณและประเมินค่าบริการขนส่งสินค้าได้อย่างรวดเร็ว โปร่งใส และไม่มีค่าใช้จ่ายแอบแฝง พร้อมทีมงานจัดสรรรถที่มีประสบการณ์คอยดูแลตลอด 24 ชั่วโมง ทั้งงานเที่ยวเดียว งานเหมาคัน และสัญญาระยะยาว";

  const [origin, setOrigin] = useState("bkk");
  const [destination, setDestination] = useState("east");
  const [truckType, setTruckType] = useState(TRUCK_RATES["6w-standard"] ? "6w-standard" : rateList[0].id);
  const [isUrgent, setIsUrgent] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const getDistanceFactor = (from: string, to: string) => {
    if (from === to) return 1.0;
    if (
      (from === "bkk" && (to === "central" || to === "east")) ||
      (to === "bkk" && (from === "central" || from === "east"))
    ) {
      return 1.6;
    }
    if (from === "north" || to === "north" || from === "south" || to === "south") {
      return 3.2;
    }
    return 2.2;
  };

  const truckInfo = TRUCK_RATES[truckType] || rateList[0];
  const distanceFactor = getDistanceFactor(origin, destination);
  const baseEstimate =
    Math.round(((truckInfo.base * truckInfo.multiplier * distanceFactor * (isUrgent ? 1.2 : 1.0)) / 100)) *
    100;

  const originName = REGIONS.find((r) => r.id === origin)?.name || origin;
  const destName = REGIONS.find((r) => r.id === destination)?.name || destination;

  const handleRequestOfficialQuote = (e: React.FormEvent) => {
    e.preventDefault();
    Swal.fire({
      icon: "success",
      title: "สรุปใบเสนอราคาค่าขนส่ง (ประมาณการ)",
      html: `
        <div style="text-align: left; font-size: 14px; line-height: 1.8;">
          ${customerName ? `<div style="padding: 4px 0;"><strong>ผู้ติดต่อ:</strong> ${escapeHtml(customerName)} (${escapeHtml(customerPhone || "-")})</div>` : ""}
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #E2E8F0;">
            <span style="color: #64748B;">ต้นทาง:</span>
            <strong style="color: #18181B;">${escapeHtml(originName)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #E2E8F0;">
            <span style="color: #64748B;">ปลายทาง:</span>
            <strong style="color: #18181B;">${escapeHtml(destName)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #E2E8F0;">
            <span style="color: #64748B;">ประเภทยานพาหนะ:</span>
            <strong style="color: #18181B;">${escapeHtml(truckInfo.label)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #E2E8F0;">
            <span style="color: #64748B;">รูปแบบบริการ:</span>
            <strong style="color: ${isUrgent ? "#D97706" : "#18181B"};">${isUrgent ? "งานเร่งด่วนพิเศษ (+20%)" : "บริการมาตรฐาน"}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 12px; margin-top: 12px; background-color: #FEF2F2; border-radius: 8px; font-size: 18px; font-weight: bold; color: #D32F2F; border: 1px solid #FCA5A5;">
            <span>ประมาณการค่าบริการ:</span>
            <span>~${baseEstimate.toLocaleString()} บาท</span>
          </div>
          <p style="font-size: 11px; color: #64748B; margin-top: 10px;">
            * ราคาที่แสดงเป็นการประมาณการคร่าวๆ ยังไม่รวมภาษีมูลค่าเพิ่ม สำหรับงานสัญญาประจำมีส่วนลดพิเศษ
          </p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "โทรจองคิวรถทันที",
      cancelButtonText: "ปิดหน้าต่าง",
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#64748B",
    }).then((result) => {
      if (result.isConfirmed) {
        window.location.href = `tel:${phoneRaw}`;
      }
    });
  };

  return (
    <section id="quote" className="section section-muted">
      <div className="wrap">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-6">
            <span className="eyebrow">
              <Editable field="t:quote:badge" value={layout?.textOverrides?.["t:quote:badge"] || "GET A QUOTE"} noTransform />
            </span>
            <h2 className="h2">
              <Editable field="quoteTitle" value={quoteTitle} noTransform />
            </h2>
            <p className="text-xl sm:text-2xl font-normal text-[#57534E] leading-snug mt-3">
              <Editable field="quoteSubtitle" value={quoteSubtitle} noTransform />
            </p>

            <p className="lead mt-6">
              <Editable field="quoteNotice" value={quoteNotice} multiline noTransform />
            </p>

            <dl className="grid grid-cols-3 gap-6 mt-10 pt-8 border-t border-[#E7E5E4]">
              <div>
                <dt className="sr-only">Fleet Vehicles</dt>
                <dd className="text-3xl sm:text-4xl font-medium text-[#1C1C1C] tracking-tight"><EditText k="quote:stat1:num" def="200+" overrides={o} /></dd>
                <dd className="text-sm text-[#44403C] mt-1"><EditText k="quote:stat1:th" def="รถในเครือข่ายพร้อมบริการ" overrides={o} /></dd>
                <dd className="text-xs muted"><EditText k="quote:stat1:en" def="Fleet Vehicles" overrides={o} /></dd>
              </div>
              <div>
                <dt className="sr-only">Corporate Clients</dt>
                <dd className="text-3xl sm:text-4xl font-medium text-[#1C1C1C] tracking-tight"><EditText k="quote:stat2:num" def="1,000+" overrides={o} /></dd>
                <dd className="text-sm text-[#44403C] mt-1"><EditText k="quote:stat2:th" def="ลูกค้าองค์กรไว้วางใจ" overrides={o} /></dd>
                <dd className="text-xs muted"><EditText k="quote:stat2:en" def="Corporate Clients" overrides={o} /></dd>
              </div>
              <div>
                <dt className="sr-only">Successful Deliveries</dt>
                <dd className="text-3xl sm:text-4xl font-medium text-[#1C1C1C] tracking-tight"><EditText k="quote:stat3:num" def="100K+" overrides={o} /></dd>
                <dd className="text-sm text-[#44403C] mt-1"><EditText k="quote:stat3:th" def="เที่ยวขนส่งสำเร็จ" overrides={o} /></dd>
                <dd className="text-xs muted"><EditText k="quote:stat3:en" def="Successful Deliveries" overrides={o} /></dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white border border-[#E7E5E4] rounded-md p-6 sm:p-8">
              <h3 className="text-lg font-medium text-[#1C1C1C] flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#D32F2F]" strokeWidth={1.5} />
                <EditText k="quote:formTitle" def="คำนวณราคาออนไลน์" overrides={o} />
              </h3>
              <p className="text-sm muted mt-1"><EditText k="quote:formSub" def="เลือกประเภทรถและเส้นทางเพื่อดูราคาประมาณการทันที" overrides={o} /></p>

              <form onSubmit={handleRequestOfficialQuote} className="space-y-4 mt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">ชื่อผู้ติดต่อ</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="ชื่อ-นามสกุล / บริษัท"
                      className="field"
                    />
                  </div>
                  <div>
                    <label className="label">เบอร์โทรศัพท์</label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="08X-XXX-XXXX"
                      className="field"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">ประเภทยานพาหนะ</label>
                  <select value={truckType} onChange={(e) => setTruckType(e.target.value)} className="field">
                    {rateList.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">ภาค/จังหวัดต้นทาง</label>
                    <select value={origin} onChange={(e) => setOrigin(e.target.value)} className="field">
                      {REGIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">ภาค/จังหวัดปลายทาง</label>
                    <select value={destination} onChange={(e) => setDestination(e.target.value)} className="field">
                      {REGIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={isUrgent}
                    onChange={(e) => setIsUrgent(e.target.checked)}
                    className="w-4 h-4 accent-[#D32F2F] cursor-pointer"
                  />
                  <span className="text-sm text-[#44403C]">บริการวิ่งด่วนพิเศษ 24 ชม. (+20%)</span>
                </label>

                <div className="border-t border-[#E7E5E4] pt-5 mt-2">
                  <span className="text-sm muted block">ราคาประมาณการเบื้องต้น</span>
                  <div className="text-3xl font-medium text-[#1C1C1C] tracking-tight mt-1">
                    ~{baseEstimate.toLocaleString()} บาท
                  </div>
                  <span className="text-xs muted block mt-1">
                    {originName} → {destName} ({truckInfo.label})
                  </span>
                </div>

                <button type="submit" className="btn btn-primary w-full whitespace-normal text-center">
                  ขอใบเสนอราคาอย่างเป็นทางการ (Get A Quote)
                  <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
