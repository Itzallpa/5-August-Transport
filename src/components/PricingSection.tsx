import { Check, Star, ArrowRight, Phone } from "lucide-react";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SiteLayout } from "@/lib/site-layout";
import { Editable, EditText } from "@/components/editor/EditorContext";
import { COMPANY_INFO } from "@/lib/constants";

export default function PricingSection({
  content,
  layout,
}: {
  content?: Partial<SiteContentData>;
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const badge = layout?.textOverrides?.["t:pricing:badge"] || "PRICING PLAN";
  const title = layout?.textOverrides?.["t:pricing:title"] || "อัตราค่าบริการขนส่งมาตรฐาน โปร่งใส คุ้มค่า";
  const subtitle =
    layout?.textOverrides?.["t:pricing:subtitle"] ||
    "อัตราค่าบริการมาตรฐานสำหรับงานขนส่งในเมือง ข้ามภาค และงานเหมาคัน สามารถคำนวณราคาออนไลน์หรือติดต่อเจ้าหน้าที่ได้ทันที";

  const plans = [
    {
      id: "4w-basic",
      name: "รถ 4 ล้อ ตู้ทึบ",
      nameEn: "Basic 4W Delivery",
      price: "1,200",
      unit: "/ เที่ยว",
      isPopular: false,
      features: [
        "ความจุ 4.5 – 6.6 CBM",
        "รองรับน้ำหนัก 1.0 – 1.5 ตัน",
        "ขนาดตู้: 2.10 x 1.40 x 1.80 ม.",
        "ระบบ GPS Tracking 24 ชม.",
        "ตู้ทึบกันน้ำฝน 100%",
        "เหมาะสำหรับ Last Mile & Modern Trade",
      ],
      href: "#quote",
    },
    {
      id: "4w-jumbo",
      name: "รถ 4 ล้อ จัมโบ้ (4WJ)",
      nameEn: "Jumbo 4W E-Commerce",
      price: "1,500",
      unit: "/ เที่ยว",
      isPopular: true,
      features: [
        "ความจุปริมาตรพิเศษ 10.8 CBM",
        "รองรับน้ำหนักสูงสุด 3 ตัน",
        "ขนาดตู้: 3.00 x 1.80 x 2.00 ม.",
        "จุสินค้ามากกว่ากระบะปกติถึง 50%",
        "ระบบ GPS Tracking 24 ชม.",
        "คุ้มค่าสำหรับกล่องพัสดุและ E-Commerce",
      ],
      href: "#quote",
    },
    {
      id: "6w-linehaul",
      name: "รถ 6 ล้อ ตู้ทึบ (6W)",
      nameEn: "Business 6W Linehaul",
      price: "2,800",
      unit: "/ เที่ยว",
      isPopular: false,
      features: [
        "ความจุกว้างขวาง 30 CBM",
        "รองรับน้ำหนักบรรทุก 5.0 ตัน",
        "รองรับ 10 – 14 พาเลทมาตรฐาน",
        "วิ่งงาน Hub-to-Hub ข้ามภาค",
        "ระบบ GPS & ประกันสินค้าเต็มวงเงิน",
        "พันธมิตรวิ่งงาน KEX Express Linehaul",
      ],
      href: "#quote",
    },
    {
      id: "dedicated-contract",
      name: "งานเหมาคันรายเดือน",
      nameEn: "Monthly Dedicated Contract",
      price: "พิเศษ",
      unit: "ตามตกลง",
      isPopular: false,
      features: [
        "จัดสรรรถประจำโรงงาน / คลังสินค้า",
        "พนักงานขับรถประจำตรวจประวัติ",
        "รองรับทั้ง 4 ล้อ, 4 ล้อจัมโบ้, 6 ล้อ",
        "วางบิลตามรอบ สัญญาโปร่งใส",
        "มีรถสำรองทดแทนกรณีฉุกเฉิน 24/7",
        "ทีม Dispatcher ดูแลส่วนตัว",
      ],
      href: `tel:${phoneRaw}`,
    },
  ];

  return (
    <section id="pricing" className="section">
      <div className="wrap">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span className="eyebrow">
            <Editable field="t:pricing:badge" value={badge} noTransform />
          </span>
          <h2 className="h2">
            <Editable field="t:pricing:title" value={title} noTransform />
          </h2>
          <p className="lead mt-4">
            <Editable field="t:pricing:subtitle" value={subtitle} multiline noTransform />
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col border rounded-md p-6 ${
                p.isPopular ? "border-[#1C1C1C] border-t-[3px] border-t-[#D32F2F]" : "border-[#E7E5E4]"
              }`}
            >
              <span className={`text-[12px] block h-4 mb-2 ${p.isPopular ? "text-[#D32F2F]" : "invisible"}`}>
                <EditText k="pricing:popular" def="แนะนำ • POPULAR" overrides={o} />
              </span>
              <h3 className="text-base font-medium text-[#1C1C1C] leading-snug"><EditText k={`pricing:${p.id}:name`} def={p.name} overrides={o} /></h3>
              <span className="text-[13px] muted"><EditText k={`pricing:${p.id}:nameEn`} def={p.nameEn} overrides={o} /></span>

              <div className="mt-6">
                <span className="text-[13px] muted block"><EditText k="pricing:from" def="เริ่มต้น" overrides={o} /></span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  {p.price !== "พิเศษ" && <span className="text-lg text-[#57534E]">฿</span>}
                  <span className="text-3xl font-medium text-[#1C1C1C] tracking-tight"><EditText k={`pricing:${p.id}:price`} def={p.price} overrides={o} /></span>
                  <span className="text-sm muted"><EditText k={`pricing:${p.id}:unit`} def={p.unit} overrides={o} /></span>
                </div>
              </div>

              <ul className="dash-list mt-6 pt-6 border-t border-[#E7E5E4] space-y-2.5 text-sm text-[#44403C] flex-1">
                {p.features.map((f, fi) => (
                  <li key={fi}><EditText k={`pricing:${p.id}:f${fi}`} def={f} overrides={o} /></li>
                ))}
              </ul>

              <a
                href={p.href}
                className={`btn mt-8 w-full px-2 text-[14px] whitespace-normal text-center ${p.isPopular ? "btn-primary" : "btn-ghost"}`}
              >
                <EditText k="pricing:cta" def="จองคิวรถ / ขอใบเสนอราคา" overrides={o} />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
