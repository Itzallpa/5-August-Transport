import { COMPANY_MILESTONES } from "@/lib/constants";
import { Sparkles, CheckCircle2, Calendar } from "lucide-react";

import type { SiteLayout } from "@/lib/site-layout";
import { Editable } from "@/components/editor/EditorContext";

type MilestoneItem = {
  id?: string;
  year: string;
  title: string;
  description: string;
  tag?: string | null;
};

export default function Milestones({
  milestones,
  layout,
}: {
  milestones?: MilestoneItem[];
  layout?: SiteLayout;
}) {
  const displayMilestones: MilestoneItem[] =
    milestones && milestones.length > 0 ? milestones : COMPANY_MILESTONES;

  const badge = layout?.textOverrides?.["t:milestones:badge"] || "เส้นทางการเติบโตของเรา";
  const title = layout?.textOverrides?.["t:milestones:title"] || "ก้าวสำคัญและความสำเร็จ (Company Milestones)";
  const subtitle =
    layout?.textOverrides?.["t:milestones:subtitle"] ||
    "จากจุดเริ่มต้นสู่วันนี้ บริษัท 5 สิงหา ทรานสปอร์ต จำกัด ไม่เคยหยุดพัฒนา เพื่อสร้างรากฐานโลจิสติกส์ที่แข็งแกร่งและไว้วางใจได้";

  return (
    <section id="milestones" className="section">
      <div className="wrap">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <span className="eyebrow">
                <Editable field="t:milestones:badge" value={badge} noTransform />
              </span>
              <h2 className="h2">
                <Editable field="t:milestones:title" value={title} noTransform />
              </h2>
              <p className="lead mt-4">
                <Editable field="t:milestones:subtitle" value={subtitle} multiline noTransform />
              </p>
            </div>
          </div>

          <ol className="lg:col-span-8 border-t border-[#E7E5E4]">
            {displayMilestones.map((item, index) => (
              <li
                key={item.id || item.year + index}
                className="grid grid-cols-[5rem_1fr] sm:grid-cols-[7rem_1fr] gap-4 py-7 border-b border-[#E7E5E4]"
              >
                <span className="text-lg font-medium text-[#D32F2F] tabular-nums">ปี {item.year}</span>
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-[#1C1C1C] leading-snug">{item.title}</h3>
                  <p className="text-[15px] text-[#57534E] leading-relaxed mt-1.5">{item.description}</p>
                  {item.tag && <p className="text-[13px] muted mt-2">{item.tag}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
