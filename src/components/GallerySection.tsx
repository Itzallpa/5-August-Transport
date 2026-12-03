"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, CheckCircle2, MapPin, Sparkles, ExternalLink, ShieldCheck } from "lucide-react";

import { DEFAULT_GALLERY_ITEMS, type GalleryItemData, type SiteLayout } from "@/lib/site-layout";
import { Editable, EditText, ImageEditButton } from "@/components/editor/EditorContext";

export default function GallerySection({
  items,
  layout,
}: {
  items?: GalleryItemData[];
  layout?: SiteLayout;
}) {
  const o = layout?.textOverrides;
  const galleryItems = items ?? DEFAULT_GALLERY_ITEMS;
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selectedImage, setSelectedImage] = useState<GalleryItemData | null>(null);

  const badge = layout?.textOverrides?.["t:gallery:badge"] || "แกลเลอรี่ผลงานและภาพการปฏิบัติงานจริง";
  const title = layout?.textOverrides?.["t:gallery:title"] || "ภาพผลงานจริง";
  const subtitle =
    layout?.textOverrides?.["t:gallery:subtitle"] ||
    "สัมผัสความพร้อมของกองยานพาหนะและทีมงานมืออาชีพ การโหลดสินค้า การจัดส่งตรงเวลา และมาตรฐานความปลอดภัยในทุกเที่ยวการเดินทาง";

  const filteredItems = galleryItems.filter((item) => {
    if (activeCategory === "all") return true;
    return item.category === activeCategory;
  });

  return (
    <section id="gallery" className="section">
      <div className="wrap">
        <div className="max-w-2xl mb-10">
          <span className="eyebrow">
            <Editable field="t:gallery:badge" value={badge} noTransform />
          </span>
          <h2 className="h2">
            <Editable field="t:gallery:title" value={title} noTransform /> 5 August Transport
          </h2>
          <p className="lead mt-4">
            <Editable field="t:gallery:subtitle" value={subtitle} multiline noTransform />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-10 border-b border-[#E7E5E4]">
          {[
            { id: "all", label: "ภาพผลงานทั้งหมด" },
            { id: "loading", label: "งานยกและโหลดสินค้า" },
            { id: "route", label: "วิ่งงานบนเส้นทางจริง" },
            { id: "fleet", label: "ลานจอดและกองรถ" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id)}
              className={`pb-3 -mb-px text-sm border-b transition-colors ${
                activeCategory === tab.id
                  ? "border-[#1C1C1C] text-[#1C1C1C]"
                  : "border-transparent text-[#78716C] hover:text-[#1C1C1C]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12">
          {filteredItems.map((item) => (
            <div key={item.id} onClick={() => setSelectedImage(item)} className="group cursor-pointer">
              <div className="relative w-full h-64 sm:h-80 overflow-hidden rounded-md bg-[#F5F5F4]">
                <Image
                  src={item.image || "/images/hero.jpg"}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 600px"
                  className="object-cover object-center transition-opacity group-hover:opacity-90"
                />
                <ImageEditButton
                  field={`gallery:${item.id}:image`}
                  label="📷 เปลี่ยนรูปภาพ"
                  className="absolute top-3 right-3 z-30"
                />
              </div>

              <div className="flex items-center justify-between gap-3 mt-4 text-[13px]">
                <span className="muted">
                  {item.categoryLabel} ·{" "}
                  <Editable field={`gallery:${item.id}:location`} value={item.location} noTransform />
                </span>
                <span className="text-[#78716C] group-hover:text-[#1C1C1C] shrink-0">ดูภาพใหญ่</span>
              </div>
              <h3 className="text-lg font-medium text-[#1C1C1C] leading-snug mt-1.5">
                <Editable field={`gallery:${item.id}:title`} value={item.title} noTransform />
              </h3>
              <p className="text-[15px] text-[#57534E] leading-relaxed mt-1.5">
                <Editable field={`gallery:${item.id}:description`} value={item.description} multiline noTransform />
              </p>
              <p className="text-sm text-[#D32F2F] mt-2">
                <Editable field={`gallery:${item.id}:highlight`} value={item.highlight} noTransform />
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h4 className="text-base sm:text-lg font-medium text-[#1C1C1C]">
              <EditText k="gallery:bannerTitle" def="มั่นใจทุกเที่ยวการขนส่ง การันตีความปลอดภัยและตรงต่อเวลา" overrides={o} />
            </h4>
            <p className="text-sm muted mt-1">
              <EditText k="gallery:bannerText" def="มีคนช่วยยกสินค้า ดูแลสินค้าตั้งแต่ต้นทางจนถึงมือผู้รับปลายทางอย่างสมบูรณ์แบบ" overrides={o} />
            </p>
          </div>
          <a href="#calculator" className="btn btn-dark shrink-0">
            <EditText k="gallery:bannerCta" def="ประเมินราคาขนส่งทันที" overrides={o} />
          </a>
        </div>
      </div>

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setSelectedImage(null)}
        >
          <div className="bg-white rounded-md max-w-3xl w-full overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
            <div className="relative w-full h-80 sm:h-96 bg-[#1C1C1C]">
              <Image
                src={selectedImage.image || "/images/hero.jpg"}
                alt={selectedImage.title}
                fill
                className="object-contain"
              />
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute top-3 right-3 w-8 h-8 text-white/80 hover:text-white flex items-center justify-center text-lg"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between text-[13px] muted">
                <span>{selectedImage.categoryLabel}</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {selectedImage.location}
                </span>
              </div>
              <h3 className="text-xl font-medium text-[#1C1C1C] mt-2">{selectedImage.title}</h3>
              <p className="text-[15px] text-[#57534E] leading-relaxed mt-2">{selectedImage.description}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
