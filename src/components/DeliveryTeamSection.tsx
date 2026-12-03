import Image from "next/image";
import { Phone, MessageSquare, ShieldCheck, Truck } from "lucide-react";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SiteLayout } from "@/lib/site-layout";
import { Editable, EditText } from "@/components/editor/EditorContext";
import { COMPANY_INFO } from "@/lib/constants";

export default function DeliveryTeamSection({
  content,
  layout,
}: {
  content?: Partial<SiteContentData>;
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const lineId = content?.lineId || COMPANY_INFO.lineId;
  const badge = layout?.textOverrides?.["t:team:badge"] || "DELIVERY TEAM";
  const title = layout?.textOverrides?.["t:team:title"] || "ทีมงานและบุคลากรขนส่งมืออาชีพ";
  const subtitle =
    layout?.textOverrides?.["t:team:subtitle"] ||
    "ขับเคลื่อนทุกการขนส่งด้วยความปลอดภัย ซื่อสัตย์ และตรงต่อเวลา ผ่านการอบรมและตรวจประวัติอาชญากรรมอย่างเข้มงวด";

  const teamMembers = [
    {
      id: "t1",
      name: "ทีมคนขับสายหลัก (Linehaul Drivers)",
      role: "ผู้เชี่ยวชาญเส้นทางข้ามภาค KEX Express",
      image: "/images/faster/team-1.jpg",
      badge: "ประสบการณ์ 10+ ปี",
    },
    {
      id: "t2",
      name: "ศูนย์ควบคุมเดินรถ (Dispatch Center)",
      role: "ติดตาม GPS & ตรวจสอบความเร็ว 24 ชม.",
      image: "/images/faster/team-2.jpg",
      badge: "ความปลอดภัย 100%",
    },
    {
      id: "t3",
      name: "ทีมงานคลังและโหลดสินค้า (Cargo Staging)",
      role: "ตรวจนับและจัดเรียงพัสดุป้องกันการกระแทก",
      image: "/images/faster/team-3.jpg",
      badge: "มาตรฐานคลังสากล",
    },
    {
      id: "t4",
      name: "ฝ่ายบริการลูกค้า & สนับสนุนฉุกเฉิน",
      role: "ประสานงานแก้ไขปัญหาเฉพาะหน้า 24 ชม.",
      image: "/images/faster/team-4.jpg",
      badge: "พร้อมดูแล 24/7",
    },
  ];

  return (
    <section id="team" className="section section-muted">
      <div className="wrap">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <span className="eyebrow">
            <Editable field="t:team:badge" value={badge} noTransform />
          </span>
          <h2 className="h2">
            <Editable field="t:team:title" value={title} noTransform />
          </h2>
          <p className="lead mt-4">
            <Editable field="t:team:subtitle" value={subtitle} multiline noTransform />
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {teamMembers.map((m) => (
            <div key={m.id}>
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md bg-[#E7E5E4]">
                <Image
                  src={m.image}
                  alt={m.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top"
                />
              </div>
              <p className="text-[13px] text-[#D32F2F] mt-4"><EditText k={`team:${m.id}:badge`} def={m.badge} overrides={o} /></p>
              <h3 className="text-[15px] font-medium text-[#1C1C1C] leading-snug mt-1"><EditText k={`team:${m.id}:name`} def={m.name} overrides={o} /></h3>
              <p className="text-sm muted mt-1"><EditText k={`team:${m.id}:role`} def={m.role} overrides={o} /></p>
              <div className="flex items-center gap-4 mt-3 text-sm">
                <a href={`tel:${phoneRaw}`} className="text-link" title="โทรติดต่อ">
                  โทรติดต่อ
                </a>
                <a
                  href={`https://line.me/ti/p/~${lineId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                  title="ติดต่อ LINE"
                >
                  ติดต่อ LINE
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
