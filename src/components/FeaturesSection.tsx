import Image from "next/image";
import { CheckCircle2, ShieldCheck, Clock, Award, Headphones, ArrowRight, Phone } from "lucide-react";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SiteLayout } from "@/lib/site-layout";
import { Editable, EditText, ImageEditButton } from "@/components/editor/EditorContext";
import { COMPANY_INFO } from "@/lib/constants";

export default function FeaturesSection({
  content,
  layout,
}: {
  content?: Partial<SiteContentData>;
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const featureImage = layout?.textOverrides?.["t:features:image"] || "/images/solution-truck.jpg";
  const badge = layout?.textOverrides?.["t:features:badge"] || "WHY CHOOSE US";
  const title = layout?.textOverrides?.["t:features:title"] || "Faster, Safe and Trusted Logistics Services";
  const subtitle =
    layout?.textOverrides?.["t:features:subtitle"] ||
    "บริษัท 5 สิงหา ทรานสปอร์ต จำกัด มุ่งมั่นส่งมอบบริการขนส่งสินค้าและโลจิสติกส์ที่รวดเร็ว ปลอดภัย และตรงต่อเวลา เพื่อสนับสนุนการเติบโตอย่างยั่งยืนของธุรกิจคุณ พร้อมระบบบริหารจัดการกองยานพาหนะทันสมัย";

  const features = [
    {
      title: "Best In Industry (มาตรฐานบริการระดับมืออาชีพ)",
      desc: "พันธมิตรขนส่ง KEX Express - Linehaul รถทุกคันตรวจสภาพสม่ำเสมอ คนขับสุภาพ มีวินัย",
    },
    {
      title: "Real-time GPS Tracking 24/7 (ระบบติดตามความเร็วและตำแหน่ง)",
      desc: "ควบคุมความเร็วตามกฎหมายกรมการขนส่ง รายงานสถานะพัสดุและตำแหน่งรถแบบเรียลไทม์ 24 ชม.",
    },
    {
      title: "Cargo Insurance & Safety (ประกันภัยสินค้าเต็มมูลค่า)",
      desc: "คุ้มครองสินค้าและพัสดุตลอดเส้นทาง ตู้ทึบสะอาด ปิดล็อกมิดชิด ป้องกันน้ำฝน 100%",
    },
    {
      title: "24/7 Customer Support (ศูนย์ควบคุมและประสานงาน 24 ชม.)",
      desc: "ทีม Dispatching สแตนด์บายพร้อมแก้ปัญหาฉุกเฉินและจัดสรรรถเสริมได้ทันทีทั่วประเทศ",
    },
  ];

  return (
    <section id="features" className="section section-muted">
      <div className="wrap">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-[#F5F5F4]">
              <Image
                src={featureImage}
                alt="5 August Transport Fleet Safety & Reliability"
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover object-center"
              />
              <ImageEditButton field="t:features:image" label="📷 เปลี่ยนรูปภาพ" className="absolute top-3 right-3 z-30" />
            </div>
            <p className="text-sm muted mt-3"><EditText k="features:caption" def="GPS Tracking 24 ชม. • ประกันสินค้า 100%" overrides={o} /></p>
          </div>

          <div className="lg:col-span-7">
            <span className="eyebrow">
              <Editable field="t:features:badge" value={badge} noTransform />
            </span>
            <h2 className="h2">
              <Editable field="t:features:title" value={title} noTransform />
            </h2>
            <p className="lead mt-5">
              <Editable field="t:features:subtitle" value={subtitle} multiline noTransform />
            </p>

            <ol className="mt-8 border-t border-[#E7E5E4]">
              {features.map((f, i) => (
                <li key={i} className="flex gap-5 py-5 border-b border-[#E7E5E4]">
                  <span className="text-sm text-[#A8A29E] tabular-nums pt-0.5">0{i + 1}</span>
                  <div>
                    <h4 className="text-[15px] sm:text-base font-normal text-[#1C1C1C] leading-snug"><EditText k={`features:${i}:title`} def={f.title} overrides={o} /></h4>
                    <p className="text-sm text-[#57534E] mt-1 leading-relaxed"><EditText k={`features:${i}:desc`} def={f.desc} overrides={o} multiline /></p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#quote" className="btn btn-primary">
                <EditText k="features:ctaQuote" def="ขอใบเสนอราคา / เช็คราคา" overrides={o} />
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </a>
              <a href={`tel:${phoneRaw}`} className="btn btn-ghost">
                โทรด่วน: {phone}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
