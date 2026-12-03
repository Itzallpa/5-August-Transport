import { Clock, ShieldCheck, Coins, Truck, Users, MapPin, CheckCircle2, Award, Star, Heart, Zap } from "lucide-react";
import { KEY_SELLING_POINTS } from "@/lib/constants";
import type { ValueItem } from "@/lib/site-layout";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import { Editable, Movable } from "@/components/editor/EditorContext";

const ICON_MAP = {
  Clock: Clock,
  ShieldCheck: ShieldCheck,
  Coins: Coins,
  Truck: Truck,
  Users: Users,
  MapPin: MapPin,
  Award: Award,
  Star: Star,
  Heart: Heart,
  Zap: Zap,
};

export default function ValueProps({ content, items }: { content?: Partial<SiteContentData>; items?: ValueItem[] }) {
  const valueItems = items ?? KEY_SELLING_POINTS;
  const valueBadge = content?.valueBadge || "จุดเด่นและมาตรฐานการบริการ";
  const valueTitle = content?.valueTitle || "ทำไมธุรกิจชั้นนำจึงไว้วางใจ";
  const valueTitleHighlight = content?.valueTitleHighlight || "5 August Transport";
  const valueSubtitle = content?.valueSubtitle || "เรามุ่งมั่นพัฒนาคุณภาพการบริการอย่างต่อเนื่อง ทั้งด้านกองยานพาหนะ บุคลากร และเทคโนโลยี เพื่อส่งมอบความมั่นใจสูงสุดให้แก่ลูกค้าทุกท่าน";

  return (
    <section id="strengths" className="section section-muted">
      <div className="wrap">
        <div className="max-w-2xl mb-12 sm:mb-16">
          <Movable field="valueBadgeBox" className="inline-block">
            <span className="eyebrow">
              <Editable field="valueBadge" value={valueBadge} noTransform />
            </span>
          </Movable>

          <Movable field="valueTitleBox" className="block">
            <h2 className="h2">
              <Editable field="valueTitle" value={valueTitle} noTransform />{" "}
              <Editable field="valueTitleHighlight" value={valueTitleHighlight} noTransform />
            </h2>
          </Movable>

          <Movable field="valueSubtitleBox" className="block">
            <p className="lead mt-4">
              <Editable field="valueSubtitle" value={valueSubtitle} multiline noTransform />
            </p>
          </Movable>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 border-t border-[#E7E5E4]">
          {valueItems.map((item) => {
            const IconComponent = ICON_MAP[item.icon as keyof typeof ICON_MAP] || Truck;
            return (
              <div key={item.id} className="py-8 border-b border-[#E7E5E4] flex flex-col">
                <IconComponent className="w-6 h-6 text-[#D32F2F]" strokeWidth={1.5} />
                <h3 className="text-lg font-medium text-[#1C1C1C] mt-5">{item.titleTh}</h3>
                <span className="text-[13px] muted">มาตรฐานบริการจริง</span>
                <p className="text-[15px] text-[#57534E] leading-relaxed mt-3 flex-1">{item.description}</p>
                <p className="text-[13px] muted mt-5">
                  มีคนช่วยยกและประสานงาน · <span className="text-[#1C1C1C]">5 August Care</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
