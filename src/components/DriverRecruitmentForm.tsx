"use client";

import { escapeHtml } from "@/lib/utils";
import { useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import confetti from "canvas-confetti";
import Swal from "sweetalert2";
import {
  driverApplicationSchema,
  DriverApplicationInput,
} from "@/lib/validations";
import { LICENSE_TYPES, VEHICLE_OPTIONS, COMPANY_INFO } from "@/lib/constants";
import { submitDriverApplication } from "@/app/actions/driver-actions";
import type { SiteContentData } from "@/app/actions/site-content-actions";
import { Editable, EditText, Movable } from "@/components/editor/EditorContext";
import type { SiteLayout } from "@/lib/site-layout";
import {
  Truck,
  User,
  Phone,
  MessageSquare,
  MapPin,
  FileBadge,
  Clock,
  Upload,
  CheckCircle2,
  AlertCircle,
  Coins,
  CalendarCheck,
  ShieldCheck,
  Send,
  Briefcase,
  Loader2,
  Trash2,
  Eye,
  ImageIcon,
} from "lucide-react";

export default function DriverRecruitmentForm({ content, layout }: { content?: Partial<SiteContentData>; layout?: SiteLayout }) {
  const o = layout?.textOverrides;
  const recruitBadge = content?.recruitBadge || "เปิดรับสมัครเพื่อนร่วมทาง • สร้างรายได้มั่นคง";
  const recruitTitle = content?.recruitTitle || "ร่วมงานกับเรา 5 August Transport";
  const recruitSubtitle = content?.recruitSubtitle || "เราเปิดรับทั้งผู้ที่มีรถยนต์ส่วนตัว (รถร่วมบริการ 4 ล้อ, 6 ล้อ, 10 ล้อ, เทรลเลอร์, หัวลาก) และผู้ที่ต้องการสมัครเป็นพนักงานขับรถประจำกองยานพาหนะของบริษัท มีงานวิ่งประจำจากพันธมิตรยุทธศาสตร์ (เช่น KEX) รองรับตลอดปี";
  const recruitIncome = content?.recruitIncomeHighlight || "25,000 - 55,000+ บาท/เดือน";
  const benefit1 = content?.recruitBenefit1 || "มีงานประจำรองรับทุกวัน ไม่ต้องวิ่งหางานเอง";
  const benefit2 = content?.recruitBenefit2 || "รอบการจ่ายเงินตรงเวลาและแน่นอน มีระบบเงินเบิกฉุกเฉิน";
  const benefit3 = content?.recruitBenefit3 || "มีทีมประสานงานและ Support ตลอดเส้นทาง 24 ชม.";
  const benefit4 = content?.recruitBenefit4 || "สิทธิประโยชน์และโบนัสเที่ยวพิเศษสำหรับคนขับผลงานดี";
  const phone = content?.phone || COMPANY_INFO.phone;
  const phoneRaw = content?.phoneRaw || COMPANY_INFO.phoneRaw;
  const lineId = content?.lineId || COMPANY_INFO.lineId;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mockFileName, setMockFileName] = useState<string | null>(null);
  const [uploadedDocumentUrl, setUploadedDocumentUrl] = useState<string | null>(null);
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<DriverApplicationInput>({
    resolver: zodResolver(driverApplicationSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      lineId: "",
      province: "",
      licenseType: "ท.2",
      vehicleType: "4 ล้อ ตู้ทึบ",
      experienceYears: 2,
      notes: "",
      hasIdDocument: false,
      documentUrl: "",
    },
  });

  const handleRealFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingDocument(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: {
          "X-Requested-With": "5-August-Transport-App",
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.url) {
        setUploadedDocumentUrl(data.url);
        setValue("documentUrl", data.url);
        setMockFileName(file.name);
      } else {
        Swal.fire({
          icon: "error",
          title: "อัปโหลดไม่สำเร็จ",
          text: data.error || "กรุณาเลือกไฟล์ภาพ JPG, PNG หรือ WEBP",
          confirmButtonColor: "#D32F2F",
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: "เกิดข้อผิดพลาด",
        text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์อัปโหลดได้",
        confirmButtonColor: "#D32F2F",
      });
    } finally {
      setIsUploadingDocument(false);
    }
  };

  const onSubmit = async (data: DriverApplicationInput) => {
    setIsSubmitting(true);

    try {
      const res = await submitDriverApplication(data);

      if (res.success && res.data) {
        // Trigger confetti
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ["#D32F2F", "#EF4444", "#1E293B", "#F59E0B"],
          });
        } catch {
          // Ignore confetti errors
        }

        // SweetAlert2 Confirmation Dialog
        Swal.fire({
          icon: "success",
          title: "ส่งใบสมัครเข้าร่วมงานเรียบร้อยแล้ว!",
          html: `
            <div style="text-align: left; font-size: 14px; line-height: 1.8;">
              <p style="margin-bottom: 8px;">ขอบคุณ คุณ <strong>${escapeHtml(res.data.fullName)}</strong> ที่สนใจร่วมงานกับบริษัท 5 สิงหา ทรานสปอร์ต จำกัด</p>
              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px; margin: 12px 0;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <span style="color: #64748B;">รหัสอ้างอิงใบสมัคร:</span>
                  <strong style="color: #D32F2F; font-family: monospace;">${res.data.id.slice(0, 8).toUpperCase()}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <span style="color: #64748B;">เบอร์โทรติดต่อ:</span>
                  <strong>${escapeHtml(res.data.phone)}</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #64748B;">ประเภทยานพาหนะ:</span>
                  <strong style="color: #18181B;">${escapeHtml(res.data.vehicleType)}</strong>
                </div>
              </div>
              <p style="font-size: 13px; color: #475569; margin-top: 8px;">
                เจ้าหน้าที่ฝ่ายบริหารงานบุคคลจะทำการตรวจสอบข้อมูลและโทรติดต่อกลับเพื่อแนะนำขั้นตอนและนัดตรวจสภาพรถ / สัมภาษณ์งานภายใน 24-48 ชั่วโมง
              </p>
            </div>
          `,
          confirmButtonText: "ตกลง รับทราบ",
          confirmButtonColor: "#D32F2F",
        });

        reset();
        setMockFileName(null);
        setUploadedDocumentUrl(null);
      } else {
        Swal.fire({
          icon: "error",
          title: "ไม่สามารถส่งใบสมัครได้",
          text: res.error || "กรุณาตรวจสอบข้อมูลและลองใหม่อีกครั้ง",
          confirmButtonColor: "#D32F2F",
          confirmButtonText: "ปิด",
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: "ระบบขัดข้องชั่วคราว",
        text: `กรุณาโทรติดต่อฝ่ายบุคคลโดยตรงที่เบอร์ ${phone} หรือแอด LINE: ${lineId}`,
        confirmButtonColor: "#D32F2F",
        confirmButtonText: "ปิด",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMockFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setMockFileName(e.target.files[0].name);
    }
  };

  return (
    <section id="recruitment" className="section section-muted">
      <div className="wrap">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left: why join */}
          <div className="lg:col-span-5">
            <Movable field="recruitBadgeBox" className="inline-block">
              <span className="eyebrow">
                <Editable field="recruitBadge" value={recruitBadge} noTransform />
              </span>
            </Movable>

            <Movable field="recruitTitleBox" className="block">
              <h2 className="h2">
                <Editable field="recruitTitle" value={recruitTitle} noTransform />
              </h2>
            </Movable>

            <Movable field="recruitSubtitleBox" className="block">
              <p className="lead mt-4">
                <Editable field="recruitSubtitle" value={recruitSubtitle} multiline noTransform />
              </p>
            </Movable>

            <Movable field="recruitIncomeBox" className="block mt-8 pt-6 border-t border-[#E7E5E4]">
              <span className="text-[13px] muted block"><EditText k="recruit:incomeLabel" def="ประมาณการรายได้คนขับร่วม: · จ่ายตรงงวด" overrides={o} /></span>
              <span className="text-2xl sm:text-3xl font-medium text-[#1C1C1C] tracking-tight mt-1 block">
                <Editable field="recruitIncomeHighlight" value={recruitIncome} noTransform />
              </span>
            </Movable>

            <ul className="mt-8 border-t border-[#E7E5E4]">
              {[
                ["recruitBenefit1", benefit1, "มีพันธมิตรจัดส่งพัสดุด่วนระดับชาติ (KEX) และศูนย์กระจายสินค้า DC ประจำ"],
                ["recruitBenefit2", benefit2, "เงินเข้าบัญชีตามรอบชัดเจน มีระบบเงินสำรองค่าน้ำมันและเงินเบิกฉุกเฉิน"],
                ["recruitBenefit3", benefit3, "ทีมประสานงานคอยดูแลแก้ไขปัญหาหน้างานและเส้นทางตลอด 24 ชั่วโมง"],
                ["recruitBenefit4", benefit4, "เงินพิเศษตามระยะทางและคะแนนความตรงต่อเวลา พร้อมสิทธิประโยชน์มากมาย"],
              ].map(([field, head, sub], i) => (
                <li key={i} className="py-4 border-b border-[#E7E5E4]">
                  <h3 className="text-[15px] font-normal text-[#1C1C1C]"><Editable field={field} value={head} noTransform /></h3>
                  <p className="text-sm muted mt-0.5"><EditText k={`recruit:benefit${i + 1}:sub`} def={sub} overrides={o} /></p>
                </li>
              ))}
            </ul>

            <Movable field="recruitPosterBox" className="block mt-8">
              <div className="flex items-center justify-between mb-3">
                <div className="relative h-6 w-36">
                  <Image src="/images/partner-logo.png" alt="5 August x KEX" fill className="object-contain object-left" />
                </div>
                <span className="text-[13px] muted"><EditText k="recruit:posterTag" def="เปิดรับ 4W • 4WJ • 6W" overrides={o} /></span>
              </div>
              <button
                type="button"
                className="relative block h-64 sm:h-72 w-full rounded-md overflow-hidden border border-[#E7E5E4] bg-white cursor-zoom-in"
                onClick={() => {
                  Swal.fire({
                    imageUrl: "/images/kex-partner-poster.jpg",
                    imageAlt: "รายละเอียดรับสมัครรถร่วม 5 August x KEX",
                    width: "800px",
                    showConfirmButton: true,
                    confirmButtonText: "ปิดหน้าต่าง",
                    confirmButtonColor: "#D32F2F",
                  });
                }}
                title="คลิกเพื่อดูโปสเตอร์และสเปครถขนาดใหญ่"
              >
                <Image
                  src="/images/kex-partner-poster.jpg"
                  alt="โปสเตอร์รับสมัครรถร่วม KEX Express x 5 August Transport"
                  fill
                  className="object-contain object-center"
                />
              </button>
              <p className="text-[13px] muted mt-2">คลิกเพื่อดูสเปครถขนาดใหญ่</p>
            </Movable>

            <div className="mt-8 text-sm text-[#44403C] leading-relaxed">
              <span className="block text-[#1C1C1C]"><EditText k="recruit:contactLabel" def="ต้องการสอบถามตำแหน่งงานโดยตรงกับฝ่ายบุคคล:" overrides={o} /></span>
              โทร:{" "}
              <a href={`tel:${phoneRaw}`} className="text-link">
                {phone}
              </a>{" "}
              หรือแอด LINE: <span className="text-[#1C1C1C]">@{lineId}</span>
            </div>
          </div>

          {/* Right: application form */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-[#E7E5E4] rounded-md p-6 sm:p-8">
              <h3 className="text-lg font-medium text-[#1C1C1C]"><EditText k="recruit:formTitle" def="แบบฟอร์มสมัครขับรถร่วม (Driver Application)" overrides={o} /></h3>
              <p className="text-sm muted mt-1"><EditText k="recruit:formSub" def="กรอกข้อมูลเบื้องต้นให้ครบถ้วน เพื่อให้เจ้าหน้าที่ตรวจสอบและนัดหมายเริ่มงาน" overrides={o} /></p>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 mt-7">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="label">ชื่อ - นามสกุลจริง *</label>
                    <input
                      type="text"
                      placeholder="เช่น สมเกียรติ มั่นคงดี"
                      {...register("fullName")}
                      className={`field ${errors.fullName ? "field-error" : ""}`}
                    />
                    {errors.fullName && <p className="text-xs text-[#D32F2F] mt-1">{errors.fullName.message}</p>}
                  </div>
                  <div>
                    <label className="label">เบอร์โทรศัพท์ติดต่อ *</label>
                    <input
                      type="tel"
                      placeholder="เช่น 0843263546"
                      {...register("phone")}
                      className={`field ${errors.phone ? "field-error" : ""}`}
                    />
                    {errors.phone && <p className="text-xs text-[#D32F2F] mt-1">{errors.phone.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="label">LINE ID (สำหรับส่งงาน / แจ้งผล)</label>
                    <input type="text" placeholder="เช่น somkiat_line" {...register("lineId")} className="field" />
                  </div>
                  <div>
                    <label className="label">จังหวัด / พื้นที่พักอาศัย *</label>
                    <input
                      type="text"
                      placeholder="เช่น สมุทรปราการ, บางพลี, ชลบุรี"
                      {...register("province")}
                      className={`field ${errors.province ? "field-error" : ""}`}
                    />
                    {errors.province && <p className="text-xs text-[#D32F2F] mt-1">{errors.province.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="label">ประเภทใบอนุญาตขับขี่ที่มี *</label>
                    <select {...register("licenseType")} className="field">
                      {LICENSE_TYPES.map((lt) => (
                        <option key={lt.value} value={lt.value}>
                          {lt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">ประเภทยานพาหนะที่ต้องการสมัคร *</label>
                    <select {...register("vehicleType")} className="field">
                      {VEHICLE_OPTIONS.map((vo) => (
                        <option key={vo.value} value={vo.value}>
                          {vo.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label">จำนวนปีประสบการณ์ขับรถขนส่ง (ปี) *</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    placeholder="เช่น 3"
                    {...register("experienceYears")}
                    className={`field ${errors.experienceYears ? "field-error" : ""}`}
                  />
                  {errors.experienceYears && (
                    <p className="text-xs text-[#D32F2F] mt-1">{errors.experienceYears.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">แนบรูปถ่ายใบขับขี่ / บัตรประชาชน (ถ้ามี)</label>

                  {isUploadingDocument ? (
                    <div className="border border-dashed border-[#D6D3D1] rounded-md p-5 flex items-center justify-center gap-2 text-sm text-[#44403C]">
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                      <span>กำลังอัปโหลดรูปภาพ... กรุณารอสักครู่</span>
                    </div>
                  ) : uploadedDocumentUrl ? (
                    <div className="border border-[#D6D3D1] rounded-md p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={uploadedDocumentUrl}
                          alt="เอกสารที่แนบ"
                          className="w-12 h-12 object-cover rounded border border-[#E7E5E4] shrink-0"
                        />
                        <div className="truncate">
                          <div className="text-sm text-[#1C1C1C] flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.5} />
                            <span>อัปโหลดรูปภาพเรียบร้อย</span>
                          </div>
                          <p className="text-xs muted truncate mt-0.5">{mockFileName || "รูปถ่ายเอกสารประจำตัว"}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedDocumentUrl(null);
                          setMockFileName(null);
                          setValue("documentUrl", "");
                        }}
                        className="text-sm text-link shrink-0"
                        title="ลบรูปและเลือกใหม่"
                      >
                        เปลี่ยนรูป
                      </button>
                    </div>
                  ) : (
                    <div className="relative border border-dashed border-[#D6D3D1] hover:border-[#1C1C1C] rounded-md p-5 text-center cursor-pointer transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleRealFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <div className="flex flex-col items-center gap-1">
                        <Upload className="w-5 h-5 text-[#A8A29E]" strokeWidth={1.5} />
                        <span className="text-sm text-[#1C1C1C]">คลิกเพื่อแนบรูปถ่ายใบขับขี่หรือบัตรประชาชน</span>
                        <span className="text-xs muted">รองรับไฟล์ภาพ JPG, PNG, WEBP (ภาพจะถูกส่งเข้าหน้าผู้ดูแลระบบทันที)</span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="label">ข้อมูลเพิ่มเติม / หมายเหตุ (เช่น มีผู้ช่วยยกสินค้า, ประสบการณ์งาน DC):</label>
                  <textarea
                    rows={3}
                    placeholder="ระบุข้อมูลที่ต้องการแจ้งให้ฝ่ายบุคคลทราบเพิ่มเติม..."
                    {...register("notes")}
                    className="field"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                      <span>กำลังส่งข้อมูลใบสมัคร...</span>
                    </>
                  ) : (
                    <span>ส่งใบสมัครเข้าร่วมงานทันที</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
