"use client";

import { escapeHtml } from "@/lib/utils";
import { useState } from "react";
import Image from "next/image";
import { Truck, ArrowRight, PhoneCall, Search, MessageSquare, ShieldCheck } from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SiteLayout } from "@/lib/site-layout";
import { Editable, ImageEditButton } from "@/components/editor/EditorContext";
import Swal from "sweetalert2";

export default function Hero({
  content,
  layout,
}: {
  content?: Partial<SiteContentData>;
  layout?: SiteLayout;
}) {
  const [trackingId, setTrackingId] = useState("");

  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const lineId = content?.lineId && content.lineId !== "0843263546" ? content.lineId : "@486eyver";
  const rawHeroImage = content?.heroImageUrl;
  const heroBackgroundImage = (!rawHeroImage || rawHeroImage === "/images/hero-cover.jpg") 
    ? "/images/hero-cover-v2.jpg?v=3" 
    : `${rawHeroImage}?v=3`;

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุเลขพัสดุหรือปลายทาง",
        text: "โปรดใส่หมายเลขติดตามพัสดุ (Tracking ID) หรือ จังหวัดปลายทางเพื่อตรวจสอบ",
        confirmButtonColor: "#D32F2F",
      });
      return;
    }

    Swal.fire({
      icon: "info",
      title: "ระบบตรวจสอบสถานะขนส่ง",
      html: `
        <div class="text-left text-sm space-y-2">
          <p>หมายเลขติดตาม: <strong class="text-slate-900">${escapeHtml(trackingId)}</strong></p>
          <div class="p-3 bg-red-50 border border-red-200 rounded text-[#D32F2F] font-medium text-xs">
            รถขนส่งอยู่ในระหว่างการปฏิบัติงานควบคุมด้วยระบบ GPS Tracking เรียลไทม์ ตลอด 24 ชม.
          </div>
          <p class="text-xs text-slate-500 mt-2">ต้องการสอบถามสถานะเพิ่มเติม โปรดติดต่อศูนย์ควบคุมเดินรถ</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "โทรหาศูนย์ควบคุม 24 ชม.",
      cancelButtonText: "ปิดหน้าต่าง",
      confirmButtonColor: "#D32F2F",
    }).then((res) => {
      if (res.isConfirmed) {
        window.location.href = `tel:${phoneRaw}`;
      }
    });
  };

  return (
    <section id="home" className="relative w-full bg-white pt-4 sm:pt-6 pb-10 sm:pb-12">
      <div className="max-w-[1400px] mx-auto w-full px-3 sm:px-6 flex flex-col items-center">
        {/* Banner */}
        <div className="w-full">
          <div className="relative w-full rounded-md overflow-hidden border border-[#E7E5E4] bg-white">
            <ImageEditButton field="heroImageUrl" label="📷 เปลี่ยนรูป Hero Banner" className="absolute top-4 right-4 z-30" />
            <a href="#recruitment" className="block cursor-pointer w-full" title="คลิกเพื่อดูรายละเอียดและสมัครร่วมงาน">
              {/* Desktop Widescreen Banner (3200x1312) - High Resolution Crisp Image */}
              <Image
                src={heroBackgroundImage}
                alt="5 August Transport x KEX Express Partner - บริการขนส่งและรับสมัครรถร่วม"
                width={3200}
                height={1312}
                priority
                unoptimized
                className="hidden sm:block w-full h-auto object-contain select-none"
              />
              {/* Mobile Seamless Portrait Banner (1440x2105) */}
              <Image
                src="/images/hero-cover-mobile.jpg?v=3"
                alt="5 August Transport x KEX Express Partner - บริการขนส่งและรับสมัครรถร่วม"
                width={1440}
                height={2105}
                priority
                unoptimized
                className="sm:hidden w-full h-auto block select-none"
              />
            </a>
          </div>
        </div>

        {/* Tracking + quick actions */}
        <div className="w-full max-w-6xl mt-6 sm:mt-8">
          <div className="flex flex-col lg:flex-row lg:flex-wrap items-stretch lg:items-center justify-between gap-3">
            <form onSubmit={handleTrack} className="flex-1 w-full lg:min-w-[320px] flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A8A29E]" strokeWidth={1.5} />
                <input
                  type="text"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  placeholder="ระบุรหัสติดตามพัสดุ (Tracking ID) หรือ ปลายทางเพื่อคำนวณราคา..."
                  className="field pl-9"
                />
              </div>
              <button type="submit" className="btn btn-dark shrink-0">
                Track & Trace
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a href="#quote" className="btn btn-primary">
                <Editable field="t:hero:ctaQuote" value={layout?.textOverrides?.["t:hero:ctaQuote"] || "ขอใบเสนอราคา"} noTransform />
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </a>

              <a href="#recruitment" className="btn btn-ghost">
                <Editable field="heroCtaDriverText" value={content?.heroCtaDriverText || "สมัครร่วมงานคนขับ"} noTransform />
              </a>

              <a href={`tel:${phoneRaw}`} className="btn btn-ghost">
                <PhoneCall className="w-4 h-4 text-[#D32F2F]" strokeWidth={1.5} />
                <Editable field="phone" value={phone} noTransform />
              </a>

              <a
                href={`https://line.me/R/ti/p/${lineId.startsWith("@") ? lineId : `@${lineId}`}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
              >
                <MessageSquare className="w-4 h-4 text-[#06C755]" strokeWidth={1.5} />
                <span>LINE</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
