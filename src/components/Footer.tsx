import Link from "next/image";
import Image from "next/image";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Send,
  Truck,
} from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";
import type { SiteContentData } from "@/app/actions/site-content-actions";

export default function Footer({ content }: { content?: Partial<SiteContentData> }) {
  const nameTh = content?.nameTh || COMPANY_INFO.nameTh;
  const nameEn = content?.nameEn || COMPANY_INFO.nameEn;
  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const email = content?.email || COMPANY_INFO.email;
  const address = content?.address || COMPANY_INFO.address;
  const lineId = content?.lineId || COMPANY_INFO.lineId;
  const operatingHours = content?.operatingHours || COMPANY_INFO.operatingHours;

  const colHead = "text-[13px] text-[#A8A29E] mb-4";
  const linkCls = "hover:text-white transition-colors";

  return (
    <footer id="contact" className="bg-[#1C1C1C] text-[#D6D3D1] text-sm">
      <div className="wrap pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="relative h-12 w-36 bg-white rounded p-1.5">
              <Image
                src={content?.logoUrl || "/images/logo.png"}
                alt="5 August Transport Logo"
                fill
                className="object-contain p-1"
              />
            </div>
            <p className="leading-relaxed mt-5 text-[#A8A29E]">
              บริษัท 5 สิงหา ทรานสปอร์ต จำกัด ผู้ให้บริการขนส่งสินค้าและโลจิสติกส์ด่วนทั่วไทย พันธมิตร KEX Express Linehaul มุ่งมั่นส่งต่อความมั่นใจในทุกการเดินทาง ด้วยมาตรฐานความปลอดภัยสูงสุด
            </p>
            <div className="space-y-2 mt-6">
              <p className="leading-relaxed">{address}</p>
              <p>
                <a href={`tel:${phoneRaw}`} className={`${linkCls} text-white`}>
                  {phone}
                </a>{" "}
                <span className="text-[#A8A29E]">(สายด่วน 24 ชม.)</span>
              </p>
              <p>
                <a href={`mailto:${email}`} className={linkCls}>
                  {email}
                </a>
              </p>
              <p className="text-[#A8A29E]">{operatingHours}</p>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h4 className={colHead}>Quick Links</h4>
            <ul className="space-y-2.5">
              <li><a href="#home" className={linkCls}>หน้าแรก (Home)</a></li>
              <li><a href="#about" className={linkCls}>เกี่ยวกับเรา (About)</a></li>
              <li><a href="#services" className={linkCls}>บริการขนส่ง (Services)</a></li>
              <li><a href="#quote" className={linkCls}>คำนวณราคา (Price Quote)</a></li>
              <li><a href="#pricing" className={linkCls}>อัตราค่าบริการ (Pricing)</a></li>
              <li><a href="#recruitment" className={linkCls}>ร่วมงานกับเรา (Careers)</a></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className={colHead}>Our Services</h4>
            <ul className="space-y-2.5">
              <li><a href="#solutions" className={linkCls}>รถกระบะ 4 ล้อ ตู้ทึบ (City Last-Mile)</a></li>
              <li><a href="#solutions" className={linkCls}>รถ 4 ล้อ จัมโบ้ (10.8 CBM High Capacity)</a></li>
              <li><a href="#solutions" className={linkCls}>รถ 6 ล้อ ตู้ทึบ (Linehaul ข้ามภาค)</a></li>
              <li><a href="#pricing" className={linkCls}>งานเหมาคันสัญญารายเดือน (Dedicated)</a></li>
              <li><a href="#features" className={linkCls}>งานวิ่งด่วนฉุกเฉิน 24 ชม. ทั่วประเทศ</a></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className={colHead}>Contact & Social</h4>
            <p className="leading-relaxed text-[#A8A29E]">
              ติดต่อสอบถามอัตราค่าบริการ หรือปรึกษาการขนส่งสินค้าประจำโรงงานได้ทันทีผ่าน LINE OA
            </p>
            <div className="flex flex-col gap-2 mt-5">
              <a
                href={`https://line.me/ti/p/~${lineId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn border-[#44403C] text-white hover:border-white w-full"
              >
                แอด LINE ID: {lineId}
              </a>
              <a href={`tel:${phoneRaw}`} className="btn btn-primary w-full">
                โทรด่วน: {phone}
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#2E2E2E]">
        <div className="wrap py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#78716C]">
          <p className="text-center sm:text-left">
            &copy; 2026 <span className="text-[#D6D3D1]">{nameEn}</span> ({nameTh}). All Rights Reserved.
          </p>
          <div className="flex items-center gap-5">
            <a href="#home" className={linkCls}>Privacy Policy</a>
            <a href="#home" className={linkCls}>Terms of Service</a>
            <a href="#recruitment" className={linkCls}>รับสมัครคนขับร่วม</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
