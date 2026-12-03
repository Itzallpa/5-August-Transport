import Image from "next/image";
import { Truck, Package, Navigation, Users, Check, ArrowRight, PhoneCall, ShieldCheck } from "lucide-react";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import type { SolutionCard, SolutionsHeader } from "@/lib/site-layout";
import { DEFAULT_SOLUTION_CARDS, DEFAULT_SOLUTIONS_HEADER } from "@/lib/site-layout";
import { Editable, ImageEditButton } from "@/components/editor/EditorContext";

const MINI_ICONS = [Truck, Package, Navigation, Users];

export default function PlatformSolutions({
  header = DEFAULT_SOLUTIONS_HEADER,
  cards = DEFAULT_SOLUTION_CARDS,
}: {
  content?: Partial<SiteContentData>;
  header?: SolutionsHeader;
  cards?: SolutionCard[];
}) {
  return (
    <section id="solutions" className="section">
      <div className="wrap">
        <div className="max-w-2xl mb-12">
          <span className="eyebrow">
            <Editable field="solution:header:badge" value={header.badge} noTransform />
          </span>
          <h2 className="h2">
            <Editable field="solution:header:title" value={header.title} noTransform />
          </h2>
          <p className="lead mt-4">
            <Editable field="solution:header:subtitle" value={header.subtitle} multiline noTransform />
          </p>
        </div>

        {/* Summary index */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 border-t border-[#E7E5E4] mb-16 sm:mb-24">
          {cards.slice(0, 4).map((c, i) => {
            const Icon = MINI_ICONS[i % MINI_ICONS.length];
            return (
              <div key={c.id} className="py-6 border-b border-[#E7E5E4]">
                <a href={`#${c.id}`} className="inline-flex text-[#D32F2F]" aria-label={c.title}>
                  <Icon className="w-6 h-6" strokeWidth={1.5} />
                </a>
                <h3 className="text-base font-medium text-[#1C1C1C] mt-4">
                  <Editable field={`solution:${c.id}:title`} value={c.title} noTransform />
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed mt-1.5">
                  <Editable field={`solution:${c.id}:summary`} value={c.summary} multiline noTransform />
                </p>
              </div>
            );
          })}
        </div>

        {/* Detail blocks */}
        <div className="space-y-16 sm:space-y-24">
          {cards.map((c, i) => (
            <div
              key={c.id}
              id={c.id}
              className={`flex flex-col ${
                i % 2 === 1 ? "lg:flex-row-reverse" : "lg:flex-row"
              } items-start gap-8 lg:gap-16 scroll-mt-28`}
            >
              <div className="flex-1 w-full">
                <span className="eyebrow">
                  <Editable field={`solution:${c.id}:tag`} value={c.tag} noTransform />
                </span>
                <h3 className="text-2xl sm:text-3xl font-medium text-[#1C1C1C] tracking-tight leading-tight">
                  <Editable field={`solution:${c.id}:title`} value={c.title} noTransform />
                </h3>
                <p className="lead mt-4">
                  <Editable field={`solution:${c.id}:description`} value={c.description} multiline noTransform />
                </p>

                <ul className="dash-list mt-6 space-y-2.5 text-[15px] text-[#44403C]">
                  {c.bullets.map((b, bi) => (
                    <li key={bi}>
                      <Editable field={`solution:${c.id}:bullet:${bi}`} value={b} noTransform />
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {c.buttonLabel && (
                    <a href={c.buttonHref} className="btn btn-primary">
                      <Editable field={`solution:${c.id}:buttonLabel`} value={c.buttonLabel} noTransform />
                      <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                    </a>
                  )}
                  {c.secondaryLabel && (
                    <a href={c.secondaryHref} className="btn btn-ghost">
                      <PhoneCall className="w-4 h-4 text-[#D32F2F]" strokeWidth={1.5} />
                      <Editable field={`solution:${c.id}:secondaryLabel`} value={c.secondaryLabel} noTransform />
                    </a>
                  )}
                </div>
              </div>

              <figure className="w-full lg:w-[440px] shrink-0">
                <div className="relative h-64 sm:h-72 w-full rounded-md overflow-hidden bg-[#F5F5F4]">
                  {c.image ? (
                    <Image src={c.image} alt={c.title} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 440px" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#A8A29E] text-sm">ยังไม่มีรูป</div>
                  )}
                  <ImageEditButton field={`solution:${c.id}:image`} label="เปลี่ยนรูปภาพ" className="absolute top-3 left-3 z-30" />
                </div>
                <figcaption className="flex items-center justify-between gap-3 mt-3 text-[13px]">
                  <span className="text-[#44403C]">
                    <Editable field={`solution:${c.id}:imageCaption`} value={c.imageCaption} noTransform />
                  </span>
                  <span className="text-[#D32F2F]">
                    <Editable field={`solution:${c.id}:imageBadge`} value={c.imageBadge} noTransform />
                  </span>
                </figcaption>
              </figure>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
