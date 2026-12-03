import { Truck, Box, ShieldCheck, Clock, MapPin, Warehouse, ArrowRight, CheckCircle2 } from "lucide-react";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SiteLayout } from "@/lib/site-layout";
import { Editable, EditText } from "@/components/editor/EditorContext";

export default function ServicesSection({
  content,
  layout,
}: {
  content?: Partial<SiteContentData>;
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const badge = layout?.textOverrides?.["t:services:badge"] || "OUR SERVICES";
  const title = layout?.textOverrides?.["t:services:title"] || "บริการขนส่งสินค้ามาตรฐานระดับประเทศ";
  const subtitle =
    layout?.textOverrides?.["t:services:subtitle"] ||
    "พร้อมตอบโจทย์ธุรกิจทุกขนาด พันธมิตรขนส่ง KEX Express - Linehaul กองรถ 4 ล้อ, 4 ล้อจัมโบ้, 6 ล้อ และงานเหมาคันครอบคลุมทั่วประเทศ";
  const services = [
    {
      id: "4w",
      icon: Truck,
      title: "รถกระบะ 4 ล้อ ตู้ทึบ",
      titleEn: "4-Wheel Light Truck",
      cbm: "4.5 - 6.6 CBM",
      weight: "1.0 - 1.5 ตัน",
      desc: "คล่องตัวสูง เข้าซอยแคบ ตู้ทึบกันฝน 100% เหมาะสำหรับงานกระจายพัสดุด่วน ร้านค้า Modern Trade และ Last Mile",
      href: "#solutions",
    },
    {
      id: "4wj",
      icon: Box,
      title: "รถ 4 ล้อ จัมโบ้ (4WJ)",
      titleEn: "Jumbo 4-Wheel Truck",
      cbm: "10.8 CBM",
      weight: "สูงสุด 3 ตัน",
      desc: "จุสินค้ามากกว่ากระบะปกติถึง 50% คุ้มค่าสำหรับงาน E-Commerce กล่องพัสดุ สินค้าแฟชั่น และเฟอร์นิเจอร์",
      href: "#solutions",
    },
    {
      id: "6w",
      icon: MapPin,
      title: "รถ 6 ล้อ ตู้ทึบ (Linehaul)",
      titleEn: "6-Wheel Freight Truck",
      cbm: "30 CBM",
      weight: "5.0 - 8.0 ตัน",
      desc: "หัวใจงานสายหลัก เชื่อมโยงศูนย์กระจายสินค้า Hub-to-Hub และงาน Linehaul ของ KEX Express ข้ามภาคทั่วประเทศ",
      href: "#solutions",
    },
    {
      id: "contract",
      icon: Clock,
      title: "งานเหมาคัน & สัญญารายเดือน",
      titleEn: "Dedicated Fleet Contract",
      cbm: "ตามขนาดรถ",
      weight: "ตามสัญญา",
      desc: "บริการจัดสรรรถประจำโรงงานและคลังสินค้า พร้อมพนักงานขับรถประจำ ปฏิบัติงานตามตารางเวลาที่กำหนด",
      href: "#quote",
    },
    {
      id: "express",
      icon: ShieldCheck,
      title: "ขนส่งด่วนพิเศษ & ฉุกเฉิน 24 ชม.",
      titleEn: "Express & Emergency Dispatch",
      cbm: "ทุกขนาด",
      weight: "ด่วนพิเศษ",
      desc: "บริการวิ่งงานด่วนพิเศษ 24 ชม. ควบคุมความเร็วด้วยระบบ GPS Tracking รายงานตำแหน่งเรียลไทม์",
      href: "#quote",
    },
    {
      id: "warehouse",
      icon: Warehouse,
      title: "กระจายสินค้า & แรงงานช่วยยก",
      titleEn: "Cargo Handling & Staging",
      cbm: "ครบวงจร",
      weight: "มาตรฐานสากล",
      desc: "บริการตรวจนับสินค้า ยกของขึ้น-ลงตู้ด้วยทีมงานมืออาชีพ รัดสินค้าแน่นหนา ปลอดภัยตลอดการเคลื่อนย้าย",
      href: "#contact",
    },
  ];

  return (
    <section id="services" className="section">
      <div className="wrap">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span className="eyebrow">
            <Editable field="t:services:badge" value={badge} noTransform />
          </span>
          <h2 className="h2">
            <Editable field="t:services:title" value={title} noTransform />
          </h2>
          <p className="lead mt-4">
            <Editable field="t:services:subtitle" value={subtitle} multiline noTransform />
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 border-t border-[#E7E5E4]">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.id} className="py-8 border-b border-[#E7E5E4] flex flex-col">
                <Icon className="w-6 h-6 text-[#D32F2F]" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-[#1C1C1C] mt-5 leading-snug"><EditText k={`services:${s.id}:title`} def={s.title} overrides={o} /></h3>
                <span className="text-sm muted"><EditText k={`services:${s.id}:titleEn`} def={s.titleEn} overrides={o} /></span>

                <p className="text-sm text-[#44403C] mt-4">
                  <EditText k={`services:${s.id}:cbm`} def={s.cbm} overrides={o} /> · <EditText k={`services:${s.id}:weight`} def={s.weight} overrides={o} />
                </p>
                <p className="text-[15px] text-[#57534E] leading-relaxed mt-2 flex-1"><EditText k={`services:${s.id}:desc`} def={s.desc} overrides={o} multiline /></p>

                <a href={s.href} className="text-link text-sm mt-5 self-start">
                  <EditText k="services:linkLabel" def="ดูรายละเอียดเพิ่มเติม" overrides={o} />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
