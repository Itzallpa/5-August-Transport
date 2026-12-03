import Image from "next/image";
import { Star, Quote } from "lucide-react";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SiteLayout } from "@/lib/site-layout";
import { Editable, EditText } from "@/components/editor/EditorContext";

export default function TestimonialsSection({
  content,
  layout,
}: {
  content?: Partial<SiteContentData>;
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const badge = layout?.textOverrides?.["t:testimonials:badge"] || "TESTIMONIAL";
  const title = layout?.textOverrides?.["t:testimonials:title"] || "เสียงตอบรับจากลูกค้าผู้ใช้บริการ";
  const subtitle =
    layout?.textOverrides?.["t:testimonials:subtitle"] ||
    "ความไว้วางใจจากลูกค้าองค์กร ธุรกิจชั้นนำ และคู่ค้าคือแรงผลักดันให้เราพัฒนาบริการอย่างไม่หยุดยั้ง";
  const testimonials = [
    {
      id: "rev1",
      name: "คุณวิชาญ วัฒนกิจ",
      role: "ผู้จัดการฝ่ายโลจิสติกส์ • เครือ Modern Trade",
      avatar: "/images/faster/testimonial-1.jpg",
      text: "5 สิงหา ทรานสปอร์ต ส่งของตรงเวลามาก สินค้าไม่เคยมีปัญหาแตกหักเสียหาย ตู้ทึบสะอาด มีระบบ GPS ให้เช็คตำแหน่งได้ตลอด 24 ชม. ช่วยให้ทีมงานวางแผนงานจัดส่งต่อได้ราบรื่น",
    },
    {
      id: "rev2",
      name: "คุณกมลทิพย์ ศรีเจริญ",
      role: "เจ้าของแบรนด์สินค้า E-Commerce & แฟชั่น",
      avatar: "/images/faster/testimonial-2.jpg",
      text: "ใช้บริการรถ 4 ล้อจัมโบ้ (10.8 CBM) ของที่นี่เป็นประจำ จุกล่องพัสดุได้เยอะมาก ประหยัดเที่ยววิ่งได้เกือบเท่าตัว คนขับช่วยจัดเรียงและยกของอย่างระมัดระวัง ประทับใจมากค่ะ",
    },
    {
      id: "rev3",
      name: "คุณสมพงษ์ ฤทธิเดช",
      role: "หัวหน้าฝ่ายคลังและกระจายสินค้า Hub ข้ามภาค",
      avatar: "/images/faster/testimonial-3.jpg",
      text: "ร่วมวิ่งงานสายหลัก Linehaul กับ 5 August Transport มาหลายปี รถทุกคันตรวจสภาพพร้อมวิ่งเสมอ คนขับชำนาญทางหลวงข้ามภาค ส่งถึงปลายทางตรงตาม KPI ทุกเที่ยว",
    },
    {
      id: "rev4",
      name: "คุณนฤมล ประเสริฐสุข",
      role: "ผู้ประสานงานจัดซื้อและการขนส่งโรงงานอุตสาหกรรม",
      avatar: "/images/faster/testimonial-4.jpg",
      text: "ทำสัญญารถเหมาคันรายเดือนกับ 5 August ประทับใจในความเป็นมืออาชีพ ทั้งการวางบิลที่โปร่งใส และการมีรถสำรองสแตนด์บายฉุกเฉินตลอดเวลา ไม่เคยทำให้ไลน์ผลิตสะดุดเลยค่ะ",
    },
  ];

  return (
    <section id="testimonials" className="section">
      <div className="wrap">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span className="eyebrow">
            <Editable field="t:testimonials:badge" value={badge} noTransform />
          </span>
          <h2 className="h2">
            <Editable field="t:testimonials:title" value={title} noTransform />
          </h2>
          <p className="lead mt-4">
            <Editable field="t:testimonials:subtitle" value={subtitle} multiline noTransform />
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
          {testimonials.map((t) => (
            <figure key={t.id} className="border-t border-[#E7E5E4] pt-8 flex flex-col">
              <div className="flex items-center gap-0.5 text-[#D32F2F]" aria-label="5 out of 5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" strokeWidth={0} />
                ))}
              </div>
              <blockquote className="text-[17px] leading-relaxed text-[#1C1C1C] mt-4 flex-1">
                “<EditText k={`testimonials:${t.id}:text`} def={t.text} overrides={o} multiline />”
              </blockquote>
              <figcaption className="flex items-center gap-3 mt-6">
                <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 bg-[#E7E5E4]">
                  <Image src={t.avatar} alt={t.name} fill className="object-cover" />
                </div>
                <div>
                  <div className="text-sm font-normal text-[#1C1C1C]"><EditText k={`testimonials:${t.id}:name`} def={t.name} overrides={o} /></div>
                  <div className="text-[13px] muted"><EditText k={`testimonials:${t.id}:role`} def={t.role} overrides={o} /></div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
