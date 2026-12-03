"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Phone, Menu, X } from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import { DEFAULT_NAV_LINKS, type NavLink } from "@/lib/site-layout";

export default function Navbar({
  content,
  navLinks: navLinksProp,
}: {
  content?: Partial<SiteContentData>;
  navLinks?: NavLink[];
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const email = content?.email || COMPANY_INFO.email;
  const lineId = content?.lineId || COMPANY_INFO.lineId;
  const nameTh = content?.nameTh || COMPANY_INFO.nameTh;

  const rawLinks = (navLinksProp && navLinksProp.length > 0 ? navLinksProp : DEFAULT_NAV_LINKS).filter(
    (l) => l.label.trim()
  );
  const navLinks = rawLinks.length >= 3 ? rawLinks : DEFAULT_NAV_LINKS;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#E7E5E4]">
      {/* Info strip */}
      <div className="hidden md:block border-b border-[#E7E5E4] text-[13px] text-[#78716C]">
        <div className="wrap !max-w-[88rem] flex items-center justify-between h-9">
          <div className="flex items-center gap-5">
            <a href={`tel:${phoneRaw}`} className="hover:text-[#1C1C1C] transition-colors">
              {phone}
            </a>
            <a href={`mailto:${email}`} className="hover:text-[#1C1C1C] transition-colors">
              {email}
            </a>
            <span>เปิดบริการ 24 ชั่วโมง (ขนส่งทั่วประเทศ)</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={`https://line.me/ti/p/~${lineId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1C1C1C] transition-colors"
            >
              LINE: {lineId}
            </a>
            <a href="#recruitment" className="text-[#D32F2F] hover:underline underline-offset-4">
              เปิดรับสมัครคนขับร่วม (4W / 4WJ / 6W)
            </a>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <nav>
        <div className="wrap !max-w-[88rem] flex items-center justify-between h-16 gap-6">
          <Link href="#home" className="flex items-center gap-3 shrink-0">
            <div className="relative h-10 w-28 shrink-0">
              <Image
                src={content?.logoUrl || "/images/logo.png"}
                alt="5 August Transport Logo"
                fill
                priority
                className="object-contain object-left"
              />
            </div>
            <div className="hidden 2xl:flex flex-col leading-tight">
              <span className="text-[13px] font-medium text-[#1C1C1C]">5 August Transport</span>
              <span className="text-[12px] text-[#78716C]">{nameTh}</span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-5 xl:gap-6">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[14px] text-[#44403C] hover:text-[#D32F2F] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center shrink-0">
            <a href="#quote" className="btn btn-primary text-[14px] py-2">
              ขอใบเสนอราคา (Get A Quote)
            </a>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <a href={`tel:${phoneRaw}`} className="p-2 text-[#1C1C1C]" aria-label="Call now">
              <Phone className="w-5 h-5" strokeWidth={1.5} />
            </a>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-[#1C1C1C]"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" strokeWidth={1.5} /> : <Menu className="w-6 h-6" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E7E5E4] bg-white">
            <div className="wrap py-4 flex flex-col">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-2.5 text-[15px] text-[#1C1C1C] border-b border-[#F5F5F4] last:border-0"
                >
                  {link.label}
                </a>
              ))}
              <div className="pt-4 flex flex-col gap-2">
                <a href="#quote" onClick={() => setIsMobileMenuOpen(false)} className="btn btn-primary w-full">
                  ขอใบเสนอราคา (Get A Quote)
                </a>
                <a href={`tel:${phoneRaw}`} className="btn btn-ghost w-full">
                  โทรติดต่อ: {phone}
                </a>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
