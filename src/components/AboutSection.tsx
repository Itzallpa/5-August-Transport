"use client";

import { useState } from "react";
import Image from "next/image";
import { CheckCircle2, ShieldCheck, Award, X, Truck, Phone } from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";
import { Editable, EditText, ImageEditButton } from "@/components/editor/EditorContext";
import type { SiteLayout } from "@/lib/site-layout";
import type { SiteContentData } from "@/app/actions/site-content-actions";

export default function AboutSection({ content, layout }: { content?: Partial<SiteContentData>; layout?: SiteLayout }) {
  const o = layout?.textOverrides;
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const nameTh = content?.nameTh || COMPANY_INFO.nameTh;
  const aboutImage = content?.aboutImageUrl || "/images/thai_transport_loading.jpg";
  const aboutBadge = content?.aboutBadge || "ABOUT US";
  const aboutTitle = content?.aboutTitle || "Trusted & Faster Logistic Service Provider";
  const aboutExpYears = content?.aboutExpYears || "10+ Years Experience";
  const aboutExpText =
    content?.aboutExpText || "ประสบการณ์กว่า 10 ปี ในธุรกิจขนส่งและโลจิสติกส์มืออาชีพ";
  const aboutStory1 =
    content?.aboutStory1 ||
    " ผู้เชี่ยวชาญด้านการให้บริการขนส่งสินค้าและโซลูชันโลจิสติกส์ครบวงจรในประเทศไทย ดำเนินธุรกิจด้วยความซื่อสัตย์ ตรงต่อเวลา และรักษามาตรฐานความปลอดภัยสูงสุด ร่วมมือกับพันธมิตรชั้นนำระดับประเทศ อาทิ KEX Express ในการวิ่งงานสายหลัก Linehaul (LH) ทั่วประเทศ";
  const aboutStory2 =
    content?.aboutStory2 ||
    "เรามีความพร้อมทั้งกองยานพาหนะขนาดใหญ่กว่า 200 คัน ทั้งรถ 4 ล้อตู้ทึบ, 4 ล้อจัมโบ้, 6 ล้อ และงานเหมาคัน ทุนจดทะเบียน 5,000,000 บาท (ชำระเต็มจำนวน) พร้อมระบบควบคุมความเร็วด้วย GPS ตลอด 24 ชั่วโมง";

  return (
    <section id="about" className="section">
      <div className="wrap">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-[#F5F5F4]">
              <Image
                src={aboutImage}
                alt="5 August Transport Team & Operations"
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover object-center"
              />
              <ImageEditButton field="aboutImageUrl" label="📷 เปลี่ยนรูปภาพ" className="absolute top-3 right-3 z-30" />
            </div>
            <div className="mt-5 pt-5 border-t border-[#E7E5E4] flex items-baseline gap-4">
              <span className="text-2xl font-medium text-[#1C1C1C] whitespace-nowrap">
                <Editable field="aboutExpYears" value={aboutExpYears} noTransform />
              </span>
              <span className="text-sm muted">
                <Editable field="aboutExpText" value={aboutExpText} noTransform />
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="eyebrow">
              <Editable field="aboutBadge" value={aboutBadge} noTransform />
            </span>
            <h2 className="h2">
              <Editable field="aboutTitle" value={aboutTitle} noTransform />
            </h2>

            <p className="lead mt-6">
              <span className="text-[#1C1C1C] font-normal">{nameTh} (5 AUGUST TRANSPORT)</span>{" "}
              <Editable field="aboutStory1" value={aboutStory1} multiline noTransform />
            </p>
            <p className="lead mt-4">
              <Editable field="aboutStory2" value={aboutStory2} multiline noTransform />
            </p>

            <ul className="dash-list grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 mt-8 text-[15px] text-[#1C1C1C]">
              <li><EditText k="about:point1" def="พันธมิตรขนส่ง KEX Express - Linehaul" overrides={o} /></li>
              <li><EditText k="about:point2" def="ทุนจดทะเบียน 5,000,000 บาท (มั่นคง 100%)" overrides={o} /></li>
              <li><EditText k="about:point3" def="ระบบ GPS Tracking และประกันภัยสินค้า" overrides={o} /></li>
              <li><EditText k="about:point4" def="บริการวิ่งงานครอบคลุมทุกภูมิภาคทั่วไทย" overrides={o} /></li>
            </ul>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 mt-10">
              <button
                type="button"
                onClick={() => setIsVideoModalOpen(true)}
                className="group flex items-center gap-3 text-left"
                aria-label="Play Video Presentation"
              >
                <span className="w-10 h-10 rounded-full border border-[#D6D3D1] group-hover:border-[#1C1C1C] flex items-center justify-center transition-colors">
                  <span className="block w-0 h-0 ml-0.5 border-l-[9px] border-l-[#D32F2F] border-y-[6px] border-y-transparent" />
                </span>
                <span>
                  <span className="block text-[15px] text-[#1C1C1C] font-normal"><EditText k="about:videoTitle" def="วิดีโอแนะนำบริษัท" overrides={o} /></span>
                  <span className="block text-[13px] muted"><EditText k="about:videoSub" def="ชมภาพบรรยากาศการทำงาน" overrides={o} /></span>
                </span>
              </button>

              <a href={`tel:${phoneRaw}`} className="text-link text-[15px]">
                โทร: {phone}
              </a>
            </div>
          </div>
        </div>
      </div>

      {isVideoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setIsVideoModalOpen(false)}
        >
          <div className="relative w-full max-w-3xl bg-black rounded-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setIsVideoModalOpen(false)}
              className="absolute top-3 right-3 z-10 p-1.5 text-white/80 hover:text-white"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <div className="aspect-video w-full">
              <iframe
                className="w-full h-full"
                src="https://www.youtube.com/embed/DWRcNpR6Kdc?autoplay=1"
                title="5 August Transport Logistics Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
