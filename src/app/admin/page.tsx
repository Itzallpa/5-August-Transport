"use client";

import Swal from "sweetalert2";
import {
  createDriverAction,
  listDriversAction,
  setDriverActiveAction,
  resetDriverPasswordAction,
  deleteDriverAction,
  type DriverRow,
} from "@/app/actions/driver-ops-actions";

import { useState, useEffect, useTransition, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Truck,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Building2,
  Search,
  Filter,
  Eye,
  UserCheck,
  Plus,
  RefreshCw,
  ArrowLeft,
  Shield,
  Phone,
  MessageSquare,
  MapPin,
  Calendar,
  AlertTriangle,
  Lock,
  LogOut,
  ChevronRight,
  Sparkles,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  History,
  Globe,
  Sliders,
  Save,
  ExternalLink,
  KeyRound,
  EyeOff,
  User,
  ImageIcon,
  ShieldAlert,
  Bot,
  RotateCcw,
  Ban,
  UserX,
  UserPlus,
  Loader2,
  Layers,
} from "lucide-react";
import {
  getDashboardMetrics,
  getDriverApplications,
  assignDriverPartner,
  updateApplicationStatus,
  banDriverAction,
  unbanDriverAction,
  deleteApplication,
  getPartners,
  createPartner,
  adminLoginAction,
  adminLogoutAction,
  checkAdminAuthAction,
  changeAdminPasswordAction,
  getAdminUsersAction,
  createAdminUserAction,
  deleteAdminUserAction,
  resetUserPasswordByAdminAction,
  updateAdminUserRoleAction,
  type AdminUserData,
} from "@/app/actions/admin-actions";
import {
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
  moveMilestoneOrder,
} from "@/app/actions/milestone-actions";
import {
  getSiteContent,
  updateSiteContent,
  type SiteContentData,
} from "@/app/actions/site-content-actions";
import { COMPANY_INFO } from "@/lib/constants";
import SiteContentCMS from "@/components/admin/SiteContentCMS";
import SiteLayoutBuilder from "@/components/admin/SiteLayoutBuilder";
import VisualSiteEditor from "@/components/admin/VisualSiteEditor";
import DriverOpsPanel from "@/components/admin/DriverOpsPanel";

type Application = {
  id: string;
  fullName: string;
  phone: string;
  lineId: string | null;
  province: string | null;
  licenseType: string;
  vehicleType: string;
  experienceYears: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "ASSIGNED" | "BANNED";
  assignedPartnerId: string | null;
  assignedPartner?: {
    id: string;
    name: string;
    contactPerson: string | null;
  } | null;
  notes: string | null;
  banReason?: string | null;
  documentUrl?: string | null;
  createdAt: Date | string;
};

type Partner = {
  id: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  _count?: {
    drivers: number;
  };
  drivers?: Array<{
    id: string;
    fullName: string;
    phone: string;
    vehicleType: string;
    status: string;
  }>;
};

type Milestone = {
  id: string;
  year: string;
  title: string;
  description: string;
  tag: string | null;
  orderIndex: number;
  isActive: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};
const MOCK_PARTNERS: Partner[] = [
  {
    id: "partner-kex",
    name: "KEX Express (พันธมิตรหลัก)",
    contactPerson: "คุณวิชัย (ฝ่ายจัดซื้อขนส่ง)",
    phone: "02-238-5555",
    email: "ops@kex.co.th",
    _count: { drivers: 5 },
  },
  {
    id: "partner-scg",
    name: "SCG Logistics",
    contactPerson: "คุณสมศักดิ์",
    phone: "02-586-2222",
    email: "contact@scglogistics.com",
    _count: { drivers: 3 },
  },
];

const MOCK_APPLICATIONS: Application[] = [
  {
    id: "app-101",
    fullName: "นายสมชาย ใจซื่อ",
    phone: "081-234-5678",
    lineId: "somchai_truck",
    province: "สมุทรปราการ",
    licenseType: "ท.2 (ใบขับขี่ประเภท 2)",
    vehicleType: "6 ล้อ ตู้ทึบ",
    experienceYears: 5,
    status: "APPROVED",
    assignedPartnerId: "partner-kex",
    assignedPartner: { id: "partner-kex", name: "KEX Express (พันธมิตรหลัก)", contactPerson: "คุณวิชัย" },
    notes: "มีประสบการณ์ขับสายกทม.-ชลบุรี สภาพรถดีเยี่ยม ตรวจสอบใบขับขี่เรียบร้อย",
    createdAt: new Date().toISOString(),
  },
  {
    id: "app-102",
    fullName: "นายอนุชา วงศ์สวัสดิ์",
    phone: "089-876-5432",
    lineId: "anucha_logistics",
    province: "ชลบุรี",
    licenseType: "ท.3 (ใบขับขี่ประเภท 3)",
    vehicleType: "10 ล้อ ตู้ทึบ",
    experienceYears: 8,
    status: "PENDING",
    assignedPartnerId: null,
    notes: "สมัครวิ่งงานประจำสายภาคตะวันออก รอตรวจประวัติ",
    createdAt: new Date().toISOString(),
  },
  {
    id: "app-103",
    fullName: "นายกิตติ มั่นคง",
    phone: "086-555-7788",
    lineId: "kitti_driver",
    province: "ฉะเชิงเทรา",
    licenseType: "ท.2 (ใบขับขี่ประเภท 2)",
    vehicleType: "4 ล้อ ตู้ทึบ",
    experienceYears: 3,
    status: "PENDING",
    assignedPartnerId: null,
    notes: "วิ่งงาน Last-Mile ประจำศูนย์กระจายสินค้าบางพลี",
    createdAt: new Date().toISOString(),
  },
  {
    id: "app-104",
    fullName: "นายธีระศักดิ์ พูลสวัสดิ์",
    phone: "082-111-2233",
    lineId: "teerasak_trans",
    province: "ระยอง",
    licenseType: "ท.4 (ใบขับขี่ประเภท 4)",
    vehicleType: "รถเทรลเลอร์ (พื้นเรียบ)",
    experienceYears: 12,
    status: "ASSIGNED",
    assignedPartnerId: "partner-scg",
    assignedPartner: { id: "partner-scg", name: "SCG Logistics", contactPerson: "คุณสมศักดิ์" },
    notes: "วิ่งงานตู้คอนเทนเนอร์ท่าเรือแหลมฉบัง ประจำสายแล้ว",
    createdAt: new Date().toISOString(),
  },
];

export default function AdminPage() {
  return <AdminPortalContent />;
}

function AdminPortalContent() {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [usernameInput, setUsernameInput] = useState<string>("admin");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentAdminUser, setCurrentAdminUser] = useState<string>("admin");
  const [currentAdminRole, setCurrentAdminRole] = useState<string>("ADMIN");

  // Change Password Modal State (Self)
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState<boolean>(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState<string>("");
  const [newPasswordInput, setNewPasswordInput] = useState<string>("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>("");
  const [showCurrentPassword, setShowCurrentPassword] = useState<boolean>(false);
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [changePasswordSuccess, setChangePasswordSuccess] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState<boolean>(false);

  // Active Tab: 'applications' | 'fleet' | 'rejected' | 'banned' | 'overview' | 'partners' | 'milestones' | 'siteContent' | 'users'
  const [activeTab, setActiveTab] = useState<
    "applications" | "fleet" | "rejected" | "banned" | "overview" | "partners" | "milestones" | "siteContent" | "users" | "driverOps"
  >("applications");
  const [cmsMode, setCmsMode] = useState<"visual" | "forms" | "layout">("visual");

  // Admin User Management State
  const [adminUsers, setAdminUsers] = useState<AdminUserData[]>([]);
  const [isNewUserModalOpen, setIsNewUserModalOpen] = useState<boolean>(false);
  const [newUsername, setNewUsername] = useState<string>("" );
  const [newUserPassword, setNewUserPassword] = useState<string>("");
  const [newUserRole, setNewUserRole] = useState<string>("ADMIN");
  // บัญชีคนขับ (ใช้แอป 5 August Driver) สร้างจากหน้าเดียวกับผู้ใช้ แล้วไปโผล่ในแท็บ "งานคนขับ / GPS"
  const [newDriver, setNewDriver] = useState({ name: "", phone: "", plateNumber: "", vehicleType: "" });
  const [driverAccounts, setDriverAccounts] = useState<DriverRow[]>([]);
  const [driverOpsKey, setDriverOpsKey] = useState(0);
  const isDriverRole = newUserRole === "DRIVER";
  const loadDriverAccounts = () =>
    listDriversAction().then((r) => { if (r.success) setDriverAccounts(r.data); }).catch(() => {});
  const openNewUser = (role: string) => {
    setNewUsername("");
    setNewUserPassword("");
    setNewUserRole(role);
    setNewDriver({ name: "", phone: "", plateNumber: "", vehicleType: "" });
    setIsNewUserModalOpen(true);
  };
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);

  // Reset Other User Password State (Admin override)
  const [isResetOtherModalOpen, setIsResetOtherModalOpen] = useState<boolean>(false);
  const [targetResetUser, setTargetResetUser] = useState<AdminUserData | null>(null);
  const [resetOtherPasswordInput, setResetOtherPasswordInput] = useState<string>("");
  const [resetOtherConfirmInput, setResetOtherConfirmInput] = useState<string>("");
  const [resetOtherRoleInput, setResetOtherRoleInput] = useState<string>("ADMIN");
  const [showResetOtherPassword, setShowResetOtherPassword] = useState<boolean>(false);
  const [isResettingOtherPassword, setIsResettingOtherPassword] = useState<boolean>(false);
  const [resetOtherError, setResetOtherError] = useState<string | null>(null);
  const [resetOtherSuccess, setResetOtherSuccess] = useState<string | null>(null);

  // CMS Sub-Tab
  const [cmsSubTab, setCmsSubTab] = useState<"company" | "hero" | "about" | "recruitment" | "quote">("company");

  // Site Content CMS State
  const [siteContent, setSiteContent] = useState<SiteContentData>({
    nameTh: "",
    nameEn: "",
    shortName: "",
    slogan: "",
    subSlogan: "",
    trustedTagline: "",
    phone: "",
    phoneRaw: "",
    lineId: "",
    email: "",
    address: "",
    operatingHours: "",
    logoUrl: null,
    heroImageUrl: "/images/hero.jpg",
    heroBadge: "",
    heroHeading: "",
    heroHeadingHighlight: "",
    heroSubheading: "",
    heroCtaDriverText: "",
    heroCtaFleetText: "",
    heroStat1Label: "",
    heroStat1Value: "",
    heroStat2Label: "",
    heroStat2Value: "",
    heroStat3Label: "",
    heroStat3Value: "",
    heroStat4Label: "",
    heroStat4Value: "",
    valueBadge: "จุดเด่นและมาตรฐานการบริการ",
    valueTitle: "ทำไมธุรกิจชั้นนำจึงไว้วางใจ",
    valueTitleHighlight: "5 August Transport",
    valueSubtitle: "เรามุ่งมั่นพัฒนาคุณภาพการบริการอย่างต่อเนื่อง ทั้งด้านกองยานพาหนะ บุคลากร และเทคโนโลยี เพื่อส่งมอบความมั่นใจสูงสุดให้แก่ลูกค้าทุกท่าน",
    fleetImageUrl: "/images/fleet.jpg",
    fleetBadge: "ประเภทรถที่ให้บริการ • ตอบโจทย์ทุกประเภทงานขนส่ง",
    fleetTitle: "กองยานพาหนะมาตรฐานระดับสากล",
    fleetSubtitle: "พร้อมตอบสนองทุกโจทย์ธุรกิจ ตั้งแต่การจัดส่งสินค้าพัสดุด่วนในเมือง (Last-Mile) จนถึงการขนส่งสินค้าอุตสาหกรรมข้ามภาค และงานตู้คอนเทนเนอร์นำเข้า-ส่งออก",
    fleetBannerTag: "Full-Scale Fleet",
    fleetBannerTitle: "มีรถพร้อมวิ่งมากกว่า 200 คัน ตรวจสภาพและบำรุงรักษาตามรอบสม่ำเสมอ",
    fleetBannerSubtitle: "ทุกคันติดตั้ง GPS Tracking ควบคุมความเร็วตามกฎหมายกรมการขนส่งทางบก",
    aboutImageUrl: "/images/operations.jpg",
    aboutBadge: "",
    aboutTitle: "",
    aboutSubtitle: "",
    aboutStory1: "",
    aboutStory2: "",
    aboutVision: "",
    aboutMission: "",
    aboutRegisteredCapital: "",
    aboutOperationsBadge: "24/7 Logistics Control Tower",
    aboutOperationsSub: "ติดตามสถานะความปลอดภัยและ GPS ทุกคัน",
    aboutExpYears: "10+ ปี",
    aboutExpText: "ความเชี่ยวชาญในธุรกิจขนส่งและโลจิสติกส์",
    recruitBadge: "",
    recruitTitle: "",
    recruitSubtitle: "",
    recruitIncomeHighlight: "",
    recruitBenefit1: "",
    recruitBenefit2: "",
    recruitBenefit3: "",
    recruitBenefit4: "",
    quoteTitle: "",
    quoteSubtitle: "",
    quoteNotice: "",
    footerContactBadge: "ติดต่อฝ่ายปฏิบัติการเดินรถ",
    footerContactTitle: "พร้อมเป็นพันธมิตรโลจิสติกส์ที่ขับเคลื่อนความสำเร็จของธุรกิจคุณ",
    footerContactSubtitle: "ต้องการปรึกษาการขนส่งสินค้าประจำโรงงาน, เหมาเที่ยว, หรือกระจายสินค้า DC โทรหาเราได้ตลอด 24 ชั่วโมง",
    footerCopyright: "",
    facebookUrl: "https://facebook.com",
  });

  // Data States
  const [metrics, setMetrics] = useState({
    total: 0,
    pending: 0,
    fleet: 0,
    approved: 0,
    assignedKex: 0,
    assignedTotal: 0,
    rejected: 0,
    banned: 0,
    partnersCount: 0,
  });

  const [applications, setApplications] = useState<Application[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPending, startTransition] = useTransition();

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [partnerFilter, setPartnerFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [assigningApp, setAssigningApp] = useState<Application | null>(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>("");
  const [assignmentNotes, setAssignmentNotes] = useState<string>("");
  const [isNewPartnerModalOpen, setIsNewPartnerModalOpen] = useState<boolean>(false);
  const [newPartnerName, setNewPartnerName] = useState<string>("");

  // Ban Driver Modal State
  const [banningApp, setBanningApp] = useState<Application | null>(null);
  const [isBanModalOpen, setIsBanModalOpen] = useState<boolean>(false);
  const [banReasonSelect, setBanReasonSelect] = useState<string>("ทุจริตสินค้า / ละทิ้งงานระหว่างจัดส่ง");
  const [banReasonInput, setBanReasonInput] = useState<string>("ทุจริตสินค้า / ละทิ้งงานระหว่างจัดส่ง");
  const [newPartnerContact, setNewPartnerContact] = useState<string>("");
  const [newPartnerPhone, setNewPartnerPhone] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Milestones Modal & Form State
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState<boolean>(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [milestoneForm, setMilestoneForm] = useState({
    year: "",
    title: "",
    description: "",
    tag: "",
    isActive: true,
  });

  // Check Authentication from Session / Server on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await checkAdminAuthAction();
        if (res.isAuthenticated && res.user) {
          setIsAuthenticated(true);
          setCurrentAdminUser(res.user.username);
          setCurrentAdminRole(res.user.role || "ADMIN");
          localStorage.setItem("admin_auth", "true");
          localStorage.setItem("admin_username", res.user.username);
          localStorage.setItem("admin_role", res.user.role || "ADMIN");
        } else {
          // Only the server session decides who is logged in. A browser flag is never trusted.
          setIsAuthenticated(false);
          localStorage.removeItem("admin_auth");
          localStorage.removeItem("admin_username");
          localStorage.removeItem("admin_role");
        }
      } catch (e) {
        console.warn("Auth check error:", e);
      } finally {
        setAuthChecking(false);
      }
    };
    checkAuth();
  }, []);

  // Fetch Data
  const refreshData = async () => {
    setIsLoading(true);
    try {
      const [metricsRes, appsRes, partnersRes, milestonesRes, siteContentRes, usersRes] = await Promise.all([
        getDashboardMetrics().catch(() => ({ success: false, data: null })),
        getDriverApplications({
          status: "ALL",
          search: searchQuery,
          partnerId: partnerFilter,
        }).catch(() => ({ success: false, data: [] })),
        getPartners().catch(() => ({ success: false, data: [] })),
        getMilestones().catch(() => ({ success: false, data: [] })),
        getSiteContent().catch(() => ({ success: false, data: null })),
        getAdminUsersAction().catch(() => ({ success: false, data: [] })),
      ]);

      if (metricsRes?.success && metricsRes.data) {
        setMetrics(metricsRes.data);
      } else {
        setMetrics({
          total: 4,
          pending: 2,
          fleet: 2,
          approved: 1,
          assignedKex: 1,
          assignedTotal: 2,
          rejected: 0,
          banned: 0,
          partnersCount: 2,
        });
      }

      if (appsRes?.success && appsRes.data) {
        setApplications(appsRes.data as Application[]);
      } else {
        setApplications([]);
      }

      if (partnersRes?.success && partnersRes.data) {
        setPartners(partnersRes.data as Partner[]);
        if (!selectedPartnerId && partnersRes.data.length > 0) {
          const kex = partnersRes.data.find((p: { name: string; id: string }) => p.name.includes("KEX"));
          setSelectedPartnerId(kex ? kex.id : partnersRes.data[0].id);
        }
      } else {
        setPartners([]);
      }

      if (milestonesRes?.success && milestonesRes.data) {
        setMilestones(milestonesRes.data as Milestone[]);
      }
      if (siteContentRes?.success && siteContentRes.data) {
        setSiteContent(siteContentRes.data as SiteContentData);
      }
      if (usersRes?.success && usersRes.data) {
        setAdminUsers(usersRes.data as AdminUserData[]);
      }
    } catch (e) {
      console.warn("Database query notice:", e);
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered lists for the 4 driver tabs
  const pendingApps = applications.filter((a) => a.status === "PENDING");
  const fleetApps = applications.filter((a) => a.status === "APPROVED" || a.status === "ASSIGNED");
  const rejectedApps = applications.filter((a) => a.status === "REJECTED");
  const bannedApps = applications.filter((a) => a.status === "BANNED");

  useEffect(() => {
    if (isAuthenticated) {
      refreshData();
    }
  }, [isAuthenticated, partnerFilter]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Auth Submit (Server Verified)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!usernameInput.trim()) {
      setAuthError("กรุณากรอกชื่อผู้ใช้");
      return;
    }
    if (!passwordInput.trim()) {
      setAuthError("กรุณากรอกรหัสผ่าน");
      return;
    }

    startTransition(async () => {
      const res = await adminLoginAction(usernameInput, passwordInput);
      if (res.success && res.user) {
        setIsAuthenticated(true);
        setCurrentAdminUser(res.user.username);
        setCurrentAdminRole(res.user.role || "ADMIN");
        localStorage.setItem("admin_auth", "true");
        localStorage.setItem("admin_username", res.user.username);
        localStorage.setItem("admin_role", res.user.role || "ADMIN");
        setPasswordInput("");
        setAuthError(null);
        showToast(`ยินดีต้อนรับคุณ ${res.user.username} เข้าสู่ระบบ`);
        refreshData();
      } else {
        setAuthError(res.error || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
        Swal.fire({
          icon: "error",
          title: "เข้าสู่ระบบไม่สำเร็จ",
          text: res.error || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง",
          confirmButtonColor: "#D32F2F",
          confirmButtonText: "ลองใหม่อีกครั้ง",
        });
      }
    });
  };

  const handleLogout = async () => {
    Swal.fire({
      title: "ยืนยันการออกจากระบบ?",
      text: "คุณต้องการออกจากระบบการจัดการข้อมูลเว็บไซต์ใช่หรือไม่",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "ออกจากระบบ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#64748B",
    }).then(async (result) => {
      if (result.isConfirmed) {
        await adminLogoutAction();
        localStorage.removeItem("admin_auth");
        localStorage.removeItem("admin_username");
        localStorage.removeItem("admin_role");
        setIsAuthenticated(false);
        setPasswordInput("");
        setCurrentAdminUser("admin");
        setCurrentAdminRole("ADMIN");
        Swal.fire({
          icon: "info",
          title: "ออกจากระบบเรียบร้อยแล้ว",
          timer: 1200,
          showConfirmButton: false,
        });
      }
    });
  };

  // Change Password Action
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePasswordError(null);
    setChangePasswordSuccess(null);

    if (!currentPasswordInput) {
      setChangePasswordError("กรุณากรอกรหัสผ่านปัจจุบัน");
      return;
    }
    if (!newPasswordInput) {
      setChangePasswordError("กรุณากรอกรหัสผ่านใหม่");
      return;
    }
    if (newPasswordInput.length < 8) {
      setChangePasswordError("รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร");
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setChangePasswordError("รหัสผ่านใหม่และการยืนยันไม่ตรงกัน");
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await changeAdminPasswordAction(currentPasswordInput, newPasswordInput);
      if (res.success) {
        setChangePasswordSuccess(res.message || "เปลี่ยนรหัสผ่านสำเร็จเรียบร้อยแล้ว!");
        setCurrentPasswordInput("");
        setNewPasswordInput("");
        setConfirmPasswordInput("");
        setTimeout(() => {
          setIsChangePasswordModalOpen(false);
          setChangePasswordSuccess(null);
          showToast("✓ เปลี่ยนรหัสผ่านผู้ดูแลระบบสำเร็จแล้ว");
        }, 1500);
      } else {
        setChangePasswordError(res.error || "รหัสผ่านเดิมไม่ถูกต้อง");
      }
    } catch {
      setChangePasswordError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Assign Partner Action
  const handleConfirmAssign = async () => {
    if (!assigningApp || !selectedPartnerId) return;

    startTransition(async () => {
      const res = await assignDriverPartner(
        assigningApp.id,
        selectedPartnerId,
        assignmentNotes || undefined
      );

      if (res.success) {
        showToast(res.message || "มอบหมายสำเร็จ");
        setAssigningApp(null);
        setAssignmentNotes("");
        refreshData();
      } else {
        Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: res.error || "ดำเนินการไม่สำเร็จ", confirmButtonColor: "#D32F2F" });
      }
    });
  };

  // Quick Status Change Action
  const handleQuickStatusChange = async (
    appId: string,
    newStatus: "PENDING" | "APPROVED" | "REJECTED" | "ASSIGNED" | "BANNED"
  ) => {
    if (newStatus === "BANNED") {
      const target = applications.find((a) => a.id === appId);
      if (target) {
        handleOpenBanModal(target);
        return;
      }
    }

    startTransition(async () => {
      const res = await updateApplicationStatus(appId, newStatus);
      if (res.success) {
        showToast(res.message || "อัปเดตสถานะสำเร็จ");
        if (selectedApp?.id === appId) {
          setSelectedApp((prev) => (prev ? { ...prev, status: newStatus } : null));
        }
        refreshData();
      } else {
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาด",
          text: res.error || "ดำเนินการไม่สำเร็จ",
          confirmButtonColor: "#D32F2F",
        });
      }
    });
  };

  // Ban Driver Handlers
  const handleOpenBanModal = (app: Application) => {
    setBanningApp(app);
    setBanReasonSelect("ทุจริตสินค้า / ละทิ้งงานระหว่างจัดส่ง");
    setBanReasonInput("ทุจริตสินค้า / ละทิ้งงานระหว่างจัดส่ง");
    setIsBanModalOpen(true);
  };

  const handleConfirmBan = async () => {
    if (!banningApp) return;
    const finalReason = banReasonInput.trim() || banReasonSelect;

    startTransition(async () => {
      const res = await banDriverAction(banningApp.id, finalReason);
      if (res.success) {
        Swal.fire({
          icon: "success",
          title: "บันทึกบัญชีดำสำเร็จ",
          text: `ระบบได้แบนคนขับ "${banningApp.fullName}" และเพิ่มเข้าสู่ระบบบัญชีดำเรียบร้อยแล้ว`,
          confirmButtonColor: "#D32F2F",
        });
        setIsBanModalOpen(false);
        setBanningApp(null);
        if (selectedApp?.id === banningApp.id) setSelectedApp(null);
        refreshData();
      } else {
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาด",
          text: res.error || "ดำเนินการไม่สำเร็จ",
          confirmButtonColor: "#D32F2F",
        });
      }
    });
  };

  const handleUnbanDriver = async (appId: string, driverName: string) => {
    Swal.fire({
      title: `ยืนยันการปลดแบนคุณ "${driverName}"?`,
      text: "คนขับจะถูกลบออกจากบัญชีดำ และย้ายกลับไปอยู่ในแท็บ 'จัดการใบสมัครคนขับ (รอตรวจ)'",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "ปลดแบน",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#64748B",
    }).then(async (result) => {
      if (result.isConfirmed) {
        startTransition(async () => {
          const res = await unbanDriverAction(appId);
          if (res.success) {
            showToast(res.message || "ปลดแบนสำเร็จ");
            if (selectedApp?.id === appId) setSelectedApp(null);
            refreshData();
          } else {
            Swal.fire({
              icon: "error",
              title: "เกิดข้อผิดพลาด",
              text: res.error || "ดำเนินการไม่สำเร็จ",
              confirmButtonColor: "#D32F2F",
            });
          }
        });
      }
    });
  };

  // Delete Action
  const handleDeleteApp = async (appId: string) => {
    Swal.fire({
      title: "ยืนยันการลบใบสมัคร?",
      text: "ต้องการลบข้อมูลใบสมัครนี้ใช่หรือไม่ การดำเนินการนี้ไม่สามารถย้อนกลับได้",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ลบใบสมัคร",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#64748B",
    }).then(async (result) => {
      if (result.isConfirmed) {
        startTransition(async () => {
          const res = await deleteApplication(appId);
          if (res.success) {
            Swal.fire({
              icon: "success",
              title: "ลบใบสมัครสำเร็จ",
              timer: 1500,
              showConfirmButton: false,
            });
            if (selectedApp?.id === appId) setSelectedApp(null);
            refreshData();
          } else {
            Swal.fire({
              icon: "error",
              title: "เกิดข้อผิดพลาด",
              text: res.error || "ไม่สามารถลบข้อมูลได้",
              confirmButtonColor: "#D32F2F",
            });
          }
        });
      }
    });
  };

  // Create Partner Action
  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartnerName.trim()) return;

    startTransition(async () => {
      const res = await createPartner(
        newPartnerName,
        newPartnerContact,
        newPartnerPhone
      );
      if (res.success) {
        showToast(`เพิ่มพันธมิตร ${newPartnerName} สำเร็จ`);
        setIsNewPartnerModalOpen(false);
        setNewPartnerName("");
        setNewPartnerContact("");
        setNewPartnerPhone("");
        refreshData();
      } else {
        Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: res.error || "ดำเนินการไม่สำเร็จ", confirmButtonColor: "#D32F2F" });
      }
    });
  };

  // Milestone Actions Handlers
  const handleOpenCreateMilestone = () => {
    setEditingMilestone(null);
    setMilestoneForm({
      year: "",
      title: "",
      description: "",
      tag: "",
      isActive: true,
    });
    setIsMilestoneModalOpen(true);
  };

  const handleOpenEditMilestone = (m: Milestone) => {
    setEditingMilestone(m);
    setMilestoneForm({
      year: m.year,
      title: m.title,
      description: m.description,
      tag: m.tag || "",
      isActive: m.isActive,
    });
    setIsMilestoneModalOpen(true);
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneForm.year.trim() || !milestoneForm.title.trim() || !milestoneForm.description.trim()) {
      Swal.fire({ icon: "warning", title: "ข้อมูลไม่ครบถ้วน", text: "กรุณากรอกปี หัวข้อ และรายละเอียดให้ครบถ้วน", confirmButtonColor: "#D32F2F" });
      return;
    }

    startTransition(async () => {
      if (editingMilestone) {
        const res = await updateMilestone(editingMilestone.id, {
          year: milestoneForm.year,
          title: milestoneForm.title,
          description: milestoneForm.description,
          tag: milestoneForm.tag,
          isActive: milestoneForm.isActive,
        });
        if (res.success) {
          showToast(res.message || "แก้ไขก้าวสำคัญสำเร็จ");
          setIsMilestoneModalOpen(false);
          refreshData();
        } else {
          Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: res.error || "ดำเนินการไม่สำเร็จ", confirmButtonColor: "#D32F2F" });
        }
      } else {
        const res = await createMilestone({
          year: milestoneForm.year,
          title: milestoneForm.title,
          description: milestoneForm.description,
          tag: milestoneForm.tag,
        });
        if (res.success) {
          showToast(res.message || "เพิ่มก้าวสำคัญสำเร็จ");
          setIsMilestoneModalOpen(false);
          refreshData();
        } else {
          Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: res.error || "ดำเนินการไม่สำเร็จ", confirmButtonColor: "#D32F2F" });
        }
      }
    });
  };

  const handleDeleteMilestone = async (id: string, year: string) => {
    Swal.fire({
      title: `ยืนยันการลบก้าวสำคัญปี ${year}?`,
      text: "ข้อมูลนี้จะถูกลบออกจากฐานข้อมูลและหน้าเว็บไซต์ทันที",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ลบก้าวสำคัญ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#64748B",
    }).then(async (result) => {
      if (result.isConfirmed) {
        startTransition(async () => {
          const res = await deleteMilestone(id);
          if (res.success) {
            Swal.fire({
              icon: "success",
              title: "ลบสำเร็จ",
              timer: 1500,
              showConfirmButton: false,
            });
            refreshData();
          } else {
            Swal.fire({
              icon: "error",
              title: "เกิดข้อผิดพลาด",
              text: res.error || "ไม่สามารถลบข้อมูลได้",
              confirmButtonColor: "#D32F2F",
            });
          }
        });
      }
    });
  };

  const handleMoveMilestone = async (id: string, direction: "up" | "down") => {
    startTransition(async () => {
      const res = await moveMilestoneOrder(id, direction);
      if (res.success) {
        refreshData();
      } else {
        Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: res.error || "ดำเนินการไม่สำเร็จ", confirmButtonColor: "#D32F2F" });
      }
    });
  };

  // Site Content CMS Handlers
  const handleSiteContentFieldChange = (field: keyof SiteContentData, value: string) => {
    setSiteContent((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Always save the newest content, even when called from a handler created before the last edit.
  const siteContentRef = useRef(siteContent);
  siteContentRef.current = siteContent;

  const handleSaveSiteContent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    // Commit any text still being typed in the visual editor (its onBlur writes the edit),
    // then save on the next tick so that state update is included.
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    await new Promise((r) => setTimeout(r, 0));
    startTransition(async () => {
      const res = await updateSiteContent(siteContentRef.current);
      if (res.success) {
        Swal.fire({
          icon: "success",
          title: "บันทึกข้อมูลหน้าเว็บสำเร็จ!",
          text: "การแก้ไขเนื้อหาและรูปภาพได้รับการบันทึกและแสดงผลทันที",
          timer: 2000,
          confirmButtonColor: "#D32F2F",
        });
        showToast("บันทึกข้อมูลเรียบร้อยแล้ว");
        refreshData();
      } else {
        Swal.fire({ icon: "error", title: "ไม่สามารถบันทึกได้", text: res.error || "เกิดข้อผิดพลาดในการบันทึกเนื้อหา", confirmButtonColor: "#D32F2F" });
      }
    });
  };

  useEffect(() => {
    if (activeTab === "users") loadDriverAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // User Management Handlers
  const handleCreateAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newUserPassword.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณากรอกข้อมูลให้ครบถ้วน",
        text: "ชื่อผู้ใช้ (Username) และรหัสผ่านห้ามเว้นว่าง",
        confirmButtonColor: "#D32F2F",
      });
      return;
    }

    if (newUsername.trim().length < 3) {
      Swal.fire({
        icon: "warning",
        title: "ชื่อผู้ใช้สั้นเกินไป",
        text: "ชื่อผู้ใช้ต้องมีความยาวอย่างน้อย 3 ตัวอักษร",
        confirmButtonColor: "#D32F2F",
      });
      return;
    }

    if (newUserPassword.length < 8) {
      Swal.fire({
        icon: "warning",
        title: "รหัสผ่านสั้นเกินไป",
        text: "รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร เพื่อความปลอดภัย",
        confirmButtonColor: "#D32F2F",
      });
      return;
    }

    if (isDriverRole && (!newDriver.name.trim() || !newDriver.phone.trim())) {
      Swal.fire({ icon: "warning", title: "กรุณากรอกชื่อและเบอร์โทรคนขับ", confirmButtonColor: "#D32F2F" });
      return;
    }

    setIsCreatingUser(true);
    if (isDriverRole) {
      try {
        const code = newUsername.trim().toUpperCase();
        const r = await createDriverAction({ code, password: newUserPassword, ...newDriver });
        if (!r.success) {
          Swal.fire({ icon: "error", title: "เพิ่มคนขับไม่สำเร็จ", text: r.error, confirmButtonColor: "#D32F2F" });
          return;
        }
        await loadDriverAccounts();
        Swal.fire({
          icon: "success",
          title: "สร้างบัญชีคนขับแล้ว",
          html: `เข้าแอป 5 August Driver ด้วยรหัส <b>${code}</b> หรือเบอร์โทร<br/>และรหัสผ่านที่ตั้งไว้<br/><br/>มอบหมายงานได้ที่แท็บ "งานคนขับ / GPS"`,
          confirmButtonColor: "#D32F2F",
        });
        setIsNewUserModalOpen(false);
        setNewUsername("");
        setNewUserPassword("");
        setNewUserRole("ADMIN");
        setDriverOpsKey((k) => k + 1);
      } finally {
        setIsCreatingUser(false);
      }
      return;
    }
    try {
      const res = await createAdminUserAction(newUsername, newUserPassword, newUserRole);
      if (res.success) {
        Swal.fire({
          icon: "success",
          title: "สร้างผู้ใช้งานสำเร็จ!",
          text: res.message || `สร้างผู้ใช้ "${newUsername}" เรียบร้อยแล้ว`,
          confirmButtonColor: "#D32F2F",
        });
        setIsNewUserModalOpen(false);
        setNewUsername("");
        setNewUserPassword("");
        setNewUserRole("ADMIN");
        refreshData();
      } else {
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาด",
          text: res.error || "ไม่สามารถสร้างผู้ใช้งานได้",
          confirmButtonColor: "#D32F2F",
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "เกิดข้อผิดพลาด",
        text: "ระบบไม่สามารถดำเนินการได้ในขณะนี้",
        confirmButtonColor: "#D32F2F",
      });
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleDeleteAdminUser = async (userId: string, targetUsername: string) => {
    Swal.fire({
      title: `ยืนยันการลบผู้ใช้ "${targetUsername}"?`,
      text: "การดำเนินการนี้ไม่สามารถย้อนกลับได้ บัญชีผู้ใช้นี้จะไม่สามารถเข้าสู่ระบบ Admin ได้อีกต่อไป",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ลบผู้ใช้นี้",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#64748B",
    }).then(async (result) => {
      if (result.isConfirmed) {
        startTransition(async () => {
          const res = await deleteAdminUserAction(userId);
          if (res.success) {
            showToast(res.message || "ลบผู้ใช้สำเร็จ");
            refreshData();
          } else {
            Swal.fire({
              icon: "error",
              title: "ไม่สามารถลบได้",
              text: res.error || "เกิดข้อผิดพลาดในการลบผู้ใช้",
              confirmButtonColor: "#D32F2F",
            });
          }
        });
      }
    });
  };

  // Admin Override: Reset password for other users
  const handleResetOtherUserPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetResetUser) return;
    setResetOtherError(null);
    setResetOtherSuccess(null);

    if (!resetOtherPasswordInput) {
      setResetOtherError("กรุณากรอกรหัสผ่านใหม่");
      return;
    }
    if (resetOtherPasswordInput.length < 8) {
      setResetOtherError("รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร");
      return;
    }
    if (resetOtherPasswordInput !== resetOtherConfirmInput) {
      setResetOtherError("รหัสผ่านใหม่และการยืนยันไม่ตรงกัน");
      return;
    }

    setIsResettingOtherPassword(true);
    try {
      const passRes = await resetUserPasswordByAdminAction(
        targetResetUser.id,
        resetOtherPasswordInput
      );
      if (!passRes.success) {
        setResetOtherError(passRes.error || "ไม่สามารถเปลี่ยนรหัสผ่านได้");
        setIsResettingOtherPassword(false);
        return;
      }

      // If role changed
      if (resetOtherRoleInput && resetOtherRoleInput !== targetResetUser.role) {
        await updateAdminUserRoleAction(targetResetUser.id, resetOtherRoleInput);
      }

      setResetOtherSuccess(passRes.message || `เปลี่ยนรหัสผ่านให้ผู้ใช้ "${targetResetUser.username}" สำเร็จแล้ว!`);
      refreshData();

      setTimeout(() => {
        setIsResetOtherModalOpen(false);
        setResetOtherSuccess(null);
        showToast(`✓ เปลี่ยนรหัสผ่านให้ผู้ใช้ ${targetResetUser.username} เรียบร้อยแล้ว`);
      }, 1400);
    } catch {
      setResetOtherError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setIsResettingOtherPassword(false);
    }
  };

  // Status Badge Helper
  const renderStatusBadge = (status: string, partnerName?: string | null) => {
    switch (status) {
      case "ASSIGNED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            <span>มอบหมายแล้ว: {partnerName || "KEX"}</span>
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>ผ่านการอนุมัติ (พร้อมรับงาน)</span>
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-800 border border-rose-300">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>ไม่อนุมัติ / สละสิทธิ์</span>
          </span>
        );
      case "BANNED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-900 border border-purple-300">
            <ShieldAlert className="w-3.5 h-3.5 text-purple-600" />
            <span>บัญชีดำ / แบน (Banned)</span>
          </span>
        );
      case "PENDING":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-900 border border-amber-300">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>รอตรวจสอบ (Pending)</span>
          </span>
        );
    }
  };

  // If Still Checking Auth -> Show Clean Minimal Loading
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] font-normal flex flex-col items-center justify-center p-4">
        <div className="relative h-16 w-36">
          <Image
            src="/images/logo.png"
            alt="5 August Transport"
            fill
            priority
            className="object-contain"
          />
        </div>
        <div className="mt-4 text-xs text-stone-400 font-medium flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-500" />
          <span>กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</span>
        </div>
      </div>
    );
  }

  // If Not Authenticated -> Show Dedicated Admin Login Portal (Bootstrap Clean Corporate Style)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] font-normal flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-md bg-white border border-stone-200 space-y-6 text-stone-800">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <div className="relative h-20 w-48 shrink-0">
                <Image
                  src="/images/logo.png"
                  alt="5 August Transport"
                  fill
                  priority
                  className="object-contain"
                />
              </div>
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-[#D32F2F] border border-red-200 text-xs font-medium mb-1">
                Admin Portal
              </span>
              <h1 className="text-2xl font-medium text-stone-900">
                เข้าสู่ระบบผู้ดูแลระบบ
              </h1>
              <p className="text-xs text-stone-500 mt-0.5">
                {COMPANY_INFO.nameTh}
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Username Input */}
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                ชื่อผู้ใช้ (Username)
              </label>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="เช่น admin"
                autoComplete="username"
                className="w-full px-3.5 py-2.5 rounded-md border border-stone-300 text-stone-900 text-sm bg-stone-50 focus:bg-white focus:outline-none focus:border-[#D32F2F] focus:ring-1 focus:ring-[#D32F2F]"
              />
            </div>

            {/* Password Input with Show/Hide Toggle */}
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                รหัสผ่าน (Password)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-md border border-stone-300 text-stone-900 text-sm bg-stone-50 focus:bg-white focus:outline-none focus:border-[#D32F2F] focus:ring-1 focus:ring-[#D32F2F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {authError && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>{isPending ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบหลังบ้าน"}</span>
            </button>

          </form>

          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ไปยังหน้าเว็บไซต์ทั่วไป</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-stone-800 flex flex-col font-sans font-normal">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-md bg-emerald-600 text-white flex items-center gap-2 text-sm font-normal">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Admin Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-stone-200 px-4 sm:px-8 py-3 text-stone-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative h-12 w-28 shrink-0 transition-transform">
                <Image
                  src="/images/logo.png"
                  alt="5 August Admin"
                  fill
                  priority
                  className="object-contain object-left"
                />
              </div>
              <div className="border-l border-stone-200 pl-3">
                <span className="text-sm font-medium block text-stone-900 leading-tight">
                  Admin Portal
                </span>
                <span className="text-[10px] text-stone-500 block">
                  Logistics & Fleet Management
                </span>
              </div>
            </Link>

            <span className="hidden sm:inline-block w-px h-5 bg-stone-200" />

            <div className="hidden sm:flex items-center gap-1.5 text-xs font-normal text-stone-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>ระบบออนไลน์ (SQLite Database)</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Logged in User Badge */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-100 border border-stone-200 text-xs">
              <User className="w-3.5 h-3.5 text-red-500" />
              <span className="text-stone-800 font-medium">{currentAdminUser}</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-[#D32F2F]">
                {currentAdminRole}
              </span>
            </div>

            {/* Change Password Button */}
            <button
              onClick={() => {
                setChangePasswordError(null);
                setChangePasswordSuccess(null);
                setCurrentPasswordInput("");
                setNewPasswordInput("");
                setConfirmPasswordInput("");
                setIsChangePasswordModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-normal flex items-center gap-1.5 transition-colors border border-stone-300"
              title="เปลี่ยนรหัสผ่านผู้ดูแลระบบ"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">เปลี่ยนรหัสผ่าน</span>
            </button>

            <button
              onClick={refreshData}
              disabled={isLoading}
              className="p-2 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs flex items-center gap-1.5 transition-colors border border-stone-300"
              title="รีเฟรชข้อมูล"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">รีเฟรช</span>
            </button>

            <Link
              href="/"
              className="px-3 py-1.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium transition-colors hidden sm:flex items-center gap-1 border border-stone-300"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>หน้าเว็บไซต์</span>
            </Link>

            <button
              onClick={handleLogout}
              className="p-2 sm:px-3 sm:py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-[#D32F2F] text-xs font-normal flex items-center gap-1.5 transition-colors border border-red-200"
              title="ออกจากระบบ"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Workspace */}
      <main className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 ${activeTab === "siteContent" ? "max-w-[1920px]" : "max-w-7xl"}`}>
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-md border border-stone-200">
            <button
              onClick={() => setActiveTab("applications")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "applications"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>รอตรวจสอบ ({pendingApps.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("fleet")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "fleet"
                  ? "bg-emerald-600 text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>กองรถคนขับ (Fleet) ({fleetApps.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("rejected")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "rejected"
                  ? "bg-rose-700 text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <XCircle className="w-4 h-4" />
              <span>ไม่ผ่านอนุมัติ ({rejectedApps.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("banned")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "banned"
                  ? "bg-purple-700 text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>บัญชีดำ / แบน ({bannedApps.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("overview")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${
                activeTab === "overview"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              ภาพรวมสถิติ
            </button>

            <button
              onClick={() => setActiveTab("partners")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${
                activeTab === "partners"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              คู่ค้าพันธมิตร ({partners.length})
            </button>

            <button
              onClick={() => setActiveTab("milestones")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${
                activeTab === "milestones"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              ก้าวสำคัญ ({milestones.length})
            </button>

            <button
              onClick={() => setActiveTab("siteContent")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "siteContent"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>แก้ไขหน้าแรก (CMS)</span>
            </button>

            <button
              onClick={() => setActiveTab("users")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "users"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>จัดการผู้ใช้งาน ({adminUsers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("driverOps")}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === "driverOps"
                  ? "bg-[#D32F2F] text-white "
                  : "text-stone-700 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>งานคนขับ / GPS</span>
            </button>
          </div>

          {activeTab === "partners" && (
            <button
              onClick={() => setIsNewPartnerModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs sm:text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มพันธมิตรใหม่</span>
            </button>
          )}

          {activeTab === "milestones" && (
            <button
              onClick={handleOpenCreateMilestone}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#D32F2F] hover:bg-red-700 text-white font-medium text-xs sm:text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มก้าวสำคัญใหม่</span>
            </button>
          )}

          {activeTab === "siteContent" && (
            <button
              onClick={() => handleSaveSiteContent()}
              disabled={isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs sm:text-sm transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isPending ? "กำลังบันทึก..." : "บันทึกข้อมูลหน้าแรก"}</span>
            </button>
          )}

          {activeTab === "users" && (
            <button
              onClick={() => openNewUser("ADMIN")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#D32F2F] hover:bg-red-700 text-white font-medium text-xs sm:text-sm transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ เพิ่มผู้ใช้งานใหม่</span>
            </button>
          )}
        </div>

        {/* 1. Overview Dashboard Metric Cards (Interactive navigation) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Card 1: Pending Reviews */}
          <div
            onClick={() => setActiveTab("applications")}
            className="p-5 sm:p-6 rounded-md bg-white border border-stone-200 text-stone-800 space-y-2 cursor-pointer hover:border-stone-400 transition-all group"
          >
            <div className="flex items-center justify-between text-stone-500">
              <span className="text-xs sm:text-sm text-stone-600 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />รอตรวจสอบ (Pending)</span>
              <div className="text-stone-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-4xl font-medium text-stone-900 tabular-nums">{pendingApps.length}</div>
            <span className="text-xs text-stone-500 block">ใบสมัครใหม่รอตรวจเอกสาร</span>
          </div>

          {/* Card 2: Fleet (Approved + Assigned) */}
          <div
            onClick={() => setActiveTab("fleet")}
            className="p-5 sm:p-6 rounded-md bg-white border border-stone-200 text-stone-800 space-y-2 cursor-pointer hover:border-stone-400 transition-all group"
          >
            <div className="flex items-center justify-between text-stone-500">
              <span className="text-xs sm:text-sm text-stone-600 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />กองรถคนขับ (Fleet)</span>
              <div className="text-stone-400">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-4xl font-medium text-stone-900 tabular-nums">{fleetApps.length}</div>
            <span className="text-xs text-stone-500 block">คนขับผ่านการอนุมัติพร้อมวิ่งงาน</span>
          </div>

          {/* Card 3: Rejected */}
          <div
            onClick={() => setActiveTab("rejected")}
            className="p-5 sm:p-6 rounded-md bg-white border border-stone-200 text-stone-800 space-y-2 cursor-pointer hover:border-stone-400 transition-all group"
          >
            <div className="flex items-center justify-between text-stone-500">
              <span className="text-xs sm:text-sm text-stone-600 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-rose-500" />ไม่ผ่านอนุมัติ (Rejected)</span>
              <div className="text-stone-400">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-4xl font-medium text-stone-900 tabular-nums">{rejectedApps.length}</div>
            <span className="text-xs text-stone-500 block">ใบสมัครไม่ผ่านเกณฑ์ / สละสิทธิ์</span>
          </div>

          {/* Card 4: Banned & Blacklist */}
          <div
            onClick={() => setActiveTab("banned")}
            className="p-5 sm:p-6 rounded-md bg-white border border-stone-200 text-stone-800 space-y-2 cursor-pointer hover:border-stone-400 transition-all group"
          >
            <div className="flex items-center justify-between text-stone-500">
              <span className="text-xs sm:text-sm text-stone-600 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-purple-500" />บัญชีดำ (Blacklist)</span>
              <div className="text-stone-400">
                <ShieldAlert className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-4xl font-medium text-stone-900 tabular-nums">{bannedApps.length}</div>
            <span className="text-xs text-stone-500 block">ระบบตรวจสอบตลอด 24 ชม.</span>
          </div>
        </div>

        {/* TAB 1: OVERVIEW DASHBOARD */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Status Distribution */}
              <div className="lg:col-span-6 p-6 sm:p-8 rounded-md bg-white border border-stone-200 text-stone-800 space-y-6">
                <h3 className="text-lg font-medium text-stone-900 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#D32F2F]" />
                  <span>การกระจายสถานะใบสมัคร (Application Status Breakdown)</span>
                </h3>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span className="text-amber-800 font-medium">รอตรวจสอบ (Pending)</span>
                      <span className="text-stone-900 font-medium font-mono">{metrics.pending} คน ({metrics.total > 0 ? Math.round((metrics.pending / metrics.total) * 100) : 0}%)</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden border border-stone-200">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${metrics.total > 0 ? (metrics.pending / metrics.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span className="text-emerald-800 font-medium">อนุมัติแล้ว (Approved)</span>
                      <span className="text-stone-900 font-medium font-mono">{metrics.approved} คน ({metrics.total > 0 ? Math.round((metrics.approved / metrics.total) * 100) : 0}%)</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden border border-stone-200">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${metrics.total > 0 ? (metrics.approved / metrics.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span className="text-blue-800 font-medium">มอบหมายให้คู่ค้าแล้ว (Assigned to Partners)</span>
                      <span className="text-stone-900 font-medium font-mono">{metrics.assignedTotal} คน ({metrics.total > 0 ? Math.round((metrics.assignedTotal / metrics.total) * 100) : 0}%)</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden border border-stone-200">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${metrics.total > 0 ? (metrics.assignedTotal / metrics.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span className="text-rose-800 font-medium">ไม่อนุมัติ / สละสิทธิ์ (Rejected)</span>
                      <span className="text-stone-900 font-medium font-mono">{metrics.rejected} คน ({metrics.total > 0 ? Math.round((metrics.rejected / metrics.total) * 100) : 0}%)</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden border border-stone-200">
                      <div
                        className="h-full bg-rose-500 rounded-full"
                        style={{ width: `${metrics.total > 0 ? (metrics.rejected / metrics.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Partner Distribution */}
              <div className="lg:col-span-6 p-6 sm:p-8 rounded-md bg-white border border-stone-200 text-stone-800 space-y-6">
                <h3 className="text-lg font-medium text-stone-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <span>สถิติคนขับตามคู่ค้าพันธมิตร (Partner Allotment)</span>
                </h3>

                <div className="space-y-3">
                  {partners.map((partner) => (
                    <div
                      key={partner.id}
                      className="p-4 rounded-md bg-stone-50 border border-stone-200 flex items-center justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-stone-900 text-base">{partner.name}</span>
                          {partner.name.includes("KEX") && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-red-50 text-[#D32F2F] border border-red-200">
                              Strategic Partner
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-600 font-medium">
                          {partner.contactPerson || "ฝ่ายประสานงานคู่ค้า"} {partner.phone ? `• โทร ${partner.phone}` : ""}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="text-2xl font-medium text-blue-700 font-mono">
                          {partner._count?.drivers || 0}
                        </div>
                        <span className="text-[11px] text-stone-500 font-medium">คนขับประจำ</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PENDING DRIVER APPLICATIONS */}
        {/* ========================================================================= */}
        {activeTab === "applications" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header / Notice Banner */}
            <div className="p-4 sm:p-5 rounded-md bg-amber-50/70 border border-amber-200 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <h4 className="font-medium text-sm text-amber-950">
                    คิวใบสมัครคนขับรอการตรวจสอบ ({pendingApps.length} รายการ)
                  </h4>
                  <p className="text-xs text-amber-800">
                    เมื่อคุณกด <strong>"อนุมัติเข้ากองรถ"</strong> หรือ <strong>"มอบหมายคู่ค้า"</strong> รายชื่อจะย้ายไปยังแท็บ <strong>"กองรถคนขับ (Fleet)"</strong> ทันที
                  </p>
                </div>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="p-4 sm:p-5 rounded-md bg-white border border-stone-200 text-stone-800 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") refreshData();
                  }}
                  placeholder="ค้นหาชื่อ, เบอร์โทร, จังหวัด, หรือประเภทรถ..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-md bg-white border border-stone-300 text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#D32F2F] focus:ring-1 focus:ring-[#D32F2F]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <button
                  onClick={refreshData}
                  className="px-5 py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs sm:text-sm font-medium transition-all"
                >
                  ค้นหา / รีเฟรช
                </button>
              </div>
            </div>

            {/* Pending Applications Data Table */}
            <div className="rounded-md bg-white border border-stone-200 text-stone-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-stone-100 text-stone-800 text-xs font-medium border-b border-stone-200">
                    <tr>
                      <th className="px-5 py-4">ผู้สมัคร / เบอร์โทร</th>
                      <th className="px-5 py-4">ประเภทยานพาหนะ</th>
                      <th className="px-5 py-4">ใบขับขี่ / ประสบการณ์</th>
                      <th className="px-5 py-4">สถานะ</th>
                      <th className="px-5 py-4">วันที่สมัคร</th>
                      <th className="px-5 py-4 text-right">การจัดการ (Actions)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {pendingApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-stone-500 font-medium">
                          ไม่มีใบสมัครค้างตรวจสอบในระบบ ทุกรายการได้รับการจัดการเรียบร้อยแล้ว
                        </td>
                      </tr>
                    ) : (
                      pendingApps.map((app) => (
                        <tr key={app.id} className="hover:bg-stone-50/80 transition-colors">
                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-sm sm:text-base leading-snug">
                              {app.fullName}
                            </div>
                            <div className="text-xs text-stone-600 flex flex-wrap items-center gap-1.5 mt-1 font-medium">
                              <Phone className="w-3.5 h-3.5 text-[#D32F2F] shrink-0" />
                              <span className="font-medium text-stone-800">{app.phone}</span>
                              {app.lineId && (
                                <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  LINE: {app.lineId}
                                </span>
                              )}
                            </div>
                            {app.province && (
                              <div className="text-xs text-stone-500 flex items-center gap-1 mt-1 font-medium">
                                <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                                <span>{app.province}</span>
                              </div>
                            )}
                            {app.documentUrl && (
                              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-full mt-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>แนบรูปเอกสารแล้ว</span>
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-100 text-stone-900 text-xs font-medium border border-stone-200">
                              <Truck className="w-4 h-4 text-[#D32F2F]" />
                              <span>{app.vehicleType}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-xs sm:text-sm">{app.licenseType}</div>
                            <div className="text-xs text-stone-500 font-medium mt-0.5">
                              {app.experienceYears} ปี ประสบการณ์
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            {renderStatusBadge(app.status, app.assignedPartner?.name)}
                          </td>

                          <td className="px-5 py-4 text-xs font-normal text-stone-600">
                            {new Date(app.createdAt).toLocaleDateString("th-TH", {
                              day: "numeric",
                              month: "short",
                              year: "2-digit",
                            })}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Quick Approve to Fleet */}
                              <button
                                onClick={() => handleQuickStatusChange(app.id, "APPROVED")}
                                className="px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-medium flex items-center gap-1 transition-all"
                                title="อนุมัติเข้ากองรถบริษัท"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>อนุมัติ</span>
                              </button>

                              {/* Assign to Partner */}
                              <button
                                onClick={() => {
                                  setAssigningApp(app);
                                  const kex = partners.find((p) => p.name.includes("KEX"));
                                  if (kex) setSelectedPartnerId(kex.id);
                                }}
                                className="px-3 py-1.5 rounded-md bg-red-50 hover:bg-[#D32F2F] text-[#D32F2F] hover:text-white border border-red-200 text-xs font-medium flex items-center gap-1 transition-all"
                                title="มอบหมายให้คู่ค้า (KEX, SCG ฯลฯ)"
                              >
                                <Building2 className="w-3.5 h-3.5" />
                                <span>มอบหมายคู่ค้า</span>
                              </button>

                              {/* Reject */}
                              <button
                                onClick={() => handleQuickStatusChange(app.id, "REJECTED")}
                                className="p-1.5 rounded-md bg-stone-50 hover:bg-rose-50 text-stone-500 hover:text-rose-600 border border-stone-200 hover:border-rose-200 text-xs transition-colors"
                                title="ไม่อนุมัติใบสมัคร"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>

                              {/* Ban Driver */}
                              <button
                                onClick={() => handleOpenBanModal(app)}
                                className="p-1.5 rounded-md bg-stone-50 hover:bg-purple-50 text-stone-500 hover:text-purple-700 border border-stone-200 hover:border-purple-200 text-xs transition-colors"
                                title="แบนคนขับ / บันทึกเข้าบัญชีดำ"
                              >
                                <Ban className="w-4 h-4" />
                              </button>

                              {/* View Details */}
                              <button
                                onClick={() => setSelectedApp(app)}
                                className="p-1.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 text-xs transition-colors"
                                title="ดูรายละเอียดเต็ม"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2.5: FLEET MANAGEMENT (APPROVED + ASSIGNED DRIVERS) */}
        {/* ========================================================================= */}
        {activeTab === "fleet" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header / Notice Banner */}
            <div className="p-4 sm:p-5 rounded-md bg-emerald-50/70 border border-emerald-200 text-emerald-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <h4 className="font-medium text-sm text-emerald-950">
                    กองยานพาหนะและคนขับ (Fleet Management) — {fleetApps.length} คน
                  </h4>
                  <p className="text-xs text-emerald-800">
                    ทำเนียบคนขับที่ผ่านการอนุมัติพร้อมปฏิบัติงานในกองรถของบริษัท 5 สิงหา ทรานสปอร์ต หรือ ประจำสายคู่ค้าพันธมิตร
                  </p>
                </div>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="p-4 sm:p-5 rounded-md bg-white border border-stone-200 text-stone-800 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") refreshData();
                  }}
                  placeholder="ค้นหาชื่อคนขับ, เบอร์โทร, จังหวัด, ทะเบียน..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-md bg-white border border-stone-300 text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-stone-500" />
                  <select
                    value={partnerFilter}
                    onChange={(e) => setPartnerFilter(e.target.value)}
                    aria-label="กรองคู่ค้าพันธมิตร"
                    className="px-3.5 py-2.5 rounded-md bg-white border border-stone-300 text-stone-800 text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-600"
                  >
                    <option value="ALL">คู่ค้าทั้งหมด (รวมกองรถบริษัท)</option>
                    {partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={refreshData}
                  className="px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium transition-all"
                >
                  ค้นหา
                </button>
              </div>
            </div>

            {/* Fleet Drivers Data Table */}
            <div className="rounded-md bg-white border border-stone-200 text-stone-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-stone-100 text-stone-800 text-xs font-medium border-b border-stone-200">
                    <tr>
                      <th className="px-5 py-4">คนขับ / เบอร์ติดต่อ</th>
                      <th className="px-5 py-4">ประเภทยานพาหนะ</th>
                      <th className="px-5 py-4">ใบขับขี่ / ประสบการณ์</th>
                      <th className="px-5 py-4">สังกัดคู่ค้า / สถานะ</th>
                      <th className="px-5 py-4">วันที่เข้าสู่กองรถ</th>
                      <th className="px-5 py-4 text-right">การจัดการ (Actions)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {fleetApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-stone-500 font-medium">
                          ยังไม่มีคนขับในกองรถ หรือไม่พบข้อมูลตามตัวกรองที่เลือก
                        </td>
                      </tr>
                    ) : (
                      fleetApps.map((app) => (
                        <tr key={app.id} className="hover:bg-stone-50/80 transition-colors">
                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-sm sm:text-base leading-snug">
                              {app.fullName}
                            </div>
                            <div className="text-xs text-stone-600 flex flex-wrap items-center gap-1.5 mt-1 font-medium">
                              <Phone className="w-3.5 h-3.5 text-[#D32F2F] shrink-0" />
                              <span className="font-medium text-stone-800">{app.phone}</span>
                              {app.lineId && (
                                <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  LINE: {app.lineId}
                                </span>
                              )}
                            </div>
                            {app.province && (
                              <div className="text-xs text-stone-500 flex items-center gap-1 mt-1 font-medium">
                                <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                                <span>{app.province}</span>
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 text-emerald-900 text-xs font-medium border border-emerald-200">
                              <Truck className="w-4 h-4 text-emerald-600" />
                              <span>{app.vehicleType}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-xs sm:text-sm">{app.licenseType}</div>
                            <div className="text-xs text-stone-500 font-medium mt-0.5">
                              {app.experienceYears} ปี ประสบการณ์
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            {renderStatusBadge(app.status, app.assignedPartner?.name)}
                          </td>

                          <td className="px-5 py-4 text-xs font-normal text-stone-600">
                            {new Date(app.createdAt).toLocaleDateString("th-TH", {
                              day: "numeric",
                              month: "short",
                              year: "2-digit",
                            })}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Reassign / Assign Partner */}
                              <button
                                onClick={() => {
                                  setAssigningApp(app);
                                  const kex = partners.find((p) => p.name.includes("KEX"));
                                  if (kex) setSelectedPartnerId(kex.id);
                                }}
                                className="px-3 py-1.5 rounded-md bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-xs font-medium flex items-center gap-1 transition-all"
                                title="มอบหมายหรือเปลี่ยนคู่ค้า"
                              >
                                <Building2 className="w-3.5 h-3.5" />
                                <span>{app.assignedPartner ? "เปลี่ยนคู่ค้า" : "มอบหมายคู่ค้า"}</span>
                              </button>

                              {/* Demote from Fleet to Rejected */}
                              <button
                                onClick={() => handleQuickStatusChange(app.id, "REJECTED")}
                                className="px-2.5 py-1.5 rounded-md bg-stone-50 hover:bg-rose-50 text-stone-600 hover:text-rose-700 border border-stone-200 hover:border-rose-200 text-xs font-normal transition-colors"
                                title="ถอดออกจากกองรถ (ปรับเป็นไม่อนุมัติ)"
                              >
                                <span>ถอดออก</span>
                              </button>

                              {/* Ban Driver */}
                              <button
                                onClick={() => handleOpenBanModal(app)}
                                className="p-1.5 rounded-md bg-stone-50 hover:bg-purple-50 text-stone-500 hover:text-purple-700 border border-stone-200 hover:border-purple-200 text-xs transition-colors"
                                title="แบนคนขับ / บันทึกเข้าบัญชีดำ"
                              >
                                <Ban className="w-4 h-4" />
                              </button>

                              {/* View Details */}
                              <button
                                onClick={() => setSelectedApp(app)}
                                className="p-1.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 text-xs transition-colors"
                                title="ดูรายละเอียดเต็ม"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2.6: REJECTED APPLICATIONS */}
        {/* ========================================================================= */}
        {activeTab === "rejected" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header / Notice Banner */}
            <div className="p-4 sm:p-5 rounded-md bg-rose-50/70 border border-rose-200 text-rose-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-rose-100 border border-rose-200 flex items-center justify-center shrink-0">
                  <XCircle className="w-4 h-4 text-rose-700" />
                </div>
                <div>
                  <h4 className="font-medium text-sm text-rose-950">
                    รายการใบสมัครไม่ผ่านการอนุมัติ / สละสิทธิ์ ({rejectedApps.length} รายการ)
                  </h4>
                  <p className="text-xs text-rose-800">
                    ผู้สมัครที่ไม่ผ่านเกณฑ์การคัดเลือก คุณสามารถกด <strong>"นำกลับมาพิจารณาใหม่"</strong> เพื่อย้ายกลับไปยังแท็บรอตรวจได้ตลอดเวลา
                  </p>
                </div>
              </div>
            </div>

            {/* Rejected Applications Data Table */}
            <div className="rounded-md bg-white border border-stone-200 text-stone-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-stone-100 text-stone-800 text-xs font-medium border-b border-stone-200">
                    <tr>
                      <th className="px-5 py-4">ผู้สมัคร / เบอร์โทร</th>
                      <th className="px-5 py-4">ประเภทยานพาหนะ</th>
                      <th className="px-5 py-4">ใบขับขี่ / ประสบการณ์</th>
                      <th className="px-5 py-4">สถานะ</th>
                      <th className="px-5 py-4">วันที่ยื่น</th>
                      <th className="px-5 py-4 text-right">การจัดการ (Actions)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {rejectedApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-stone-500 font-medium">
                          ไม่มีรายการที่ถูกปฏิเสธในระบบ
                        </td>
                      </tr>
                    ) : (
                      rejectedApps.map((app) => (
                        <tr key={app.id} className="hover:bg-stone-50/80 transition-colors">
                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-sm sm:text-base leading-snug">
                              {app.fullName}
                            </div>
                            <div className="text-xs text-stone-600 flex flex-wrap items-center gap-1.5 mt-1 font-medium">
                              <Phone className="w-3.5 h-3.5 text-[#D32F2F] shrink-0" />
                              <span className="font-medium text-stone-800">{app.phone}</span>
                              {app.lineId && (
                                <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  LINE: {app.lineId}
                                </span>
                              )}
                            </div>
                            {app.province && (
                              <div className="text-xs text-stone-500 flex items-center gap-1 mt-1 font-medium">
                                <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                                <span>{app.province}</span>
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-100 text-stone-900 text-xs font-medium border border-stone-200">
                              <Truck className="w-4 h-4 text-stone-500" />
                              <span>{app.vehicleType}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-xs sm:text-sm">{app.licenseType}</div>
                            <div className="text-xs text-stone-500 font-medium mt-0.5">
                              {app.experienceYears} ปี ประสบการณ์
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            {renderStatusBadge(app.status)}
                          </td>

                          <td className="px-5 py-4 text-xs font-normal text-stone-600">
                            {new Date(app.createdAt).toLocaleDateString("th-TH", {
                              day: "numeric",
                              month: "short",
                              year: "2-digit",
                            })}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Restore to Pending */}
                              <button
                                onClick={() => handleQuickStatusChange(app.id, "PENDING")}
                                className="px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-medium flex items-center gap-1 transition-all"
                                title="กู้คืนสถานะกลับไปรอตรวจสอบ"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>พิจารณาใหม่</span>
                              </button>

                              {/* Ban Driver */}
                              <button
                                onClick={() => handleOpenBanModal(app)}
                                className="px-2.5 py-1.5 rounded-md bg-purple-50 hover:bg-purple-700 text-purple-700 hover:text-white border border-purple-200 text-xs font-medium flex items-center gap-1 transition-all"
                                title="แบนเข้าบัญชีดำ"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>แบน</span>
                              </button>

                              {/* View Details */}
                              <button
                                onClick={() => setSelectedApp(app)}
                                className="p-1.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 text-xs transition-colors"
                                title="ดูรายละเอียดเต็ม"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {/* Delete */}
                              <button
                                onClick={() => handleDeleteApp(app.id)}
                                className="p-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs transition-colors"
                                title="ลบข้อมูล"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2.7: BANNED DRIVERS & AI BLACKLIST SCREENING */}
        {/* ========================================================================= */}
        {activeTab === "banned" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Security Banner */}
            <div className="p-5 rounded-md bg-purple-50 border border-purple-200 text-purple-950 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-purple-100 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-base text-purple-950">
                      ระบบป้องกันและตรวจจับบัญชีดำอัตโนมัติ (Blacklist Protection Active)
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-purple-200 text-purple-900 border border-purple-300">
                      24/7 Protected
                    </span>
                  </div>
                  <p className="text-xs text-purple-900 leading-relaxed max-w-3xl">
                    รายชื่อคนขับในแท็บนี้ถูกบันทึกเข้าสู่ระบบตรวจสอบความปลอดภัย — หากบุคคลเหล่านี้พยายามใช้ <strong>เบอร์โทรเดิม, LINE ID เดิม หรือชื่อนามสกุลเดิม</strong> ยื่นสมัครใหม่เข้ามาในระบบ ระบบจะทำการสกัดกั้นและระงับสิทธิ์ทันทีโดยไม่อนุญาตให้ผ่านเข้าสู่กองรถ
                  </p>
                </div>
              </div>
            </div>

            {/* Banned Drivers Data Table */}
            <div className="rounded-md bg-white border border-stone-200 text-stone-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-stone-100 text-stone-800 text-xs font-medium border-b border-stone-200">
                    <tr>
                      <th className="px-5 py-4">ผู้ถูกระงับสิทธิ์ / เบอร์โทร</th>
                      <th className="px-5 py-4">ประเภทยานพาหนะ</th>
                      <th className="px-5 py-4">สาเหตุการแบน (Blacklist Reason)</th>
                      <th className="px-5 py-4">สถานะการตรวจจับ</th>
                      <th className="px-5 py-4">วันที่บันทึก</th>
                      <th className="px-5 py-4 text-right">การจัดการ (Actions)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {bannedApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-stone-500 font-medium">
                          ไม่มีบุคคลในบัญชีดำ (Blacklist ว่างเปล่า)
                        </td>
                      </tr>
                    ) : (
                      bannedApps.map((app) => (
                        <tr key={app.id} className="hover:bg-purple-50/40 transition-colors">
                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-900 text-sm sm:text-base leading-snug flex items-center gap-2">
                              <span>{app.fullName}</span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-purple-100 text-purple-800 border border-purple-200">
                                Banned
                              </span>
                            </div>
                            <div className="text-xs text-stone-600 flex flex-wrap items-center gap-1.5 mt-1 font-medium">
                              <Phone className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span className="font-medium text-stone-800">{app.phone}</span>
                              {app.lineId && (
                                <span className="text-stone-600 font-mono text-[11px] bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                                  LINE: {app.lineId}
                                </span>
                              )}
                            </div>
                            {app.province && (
                              <div className="text-xs text-stone-500 flex items-center gap-1 mt-1">
                                <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                                <span>{app.province}</span>
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-100 text-stone-800 text-xs font-medium border border-stone-200">
                              <Truck className="w-4 h-4 text-stone-500" />
                              <span>{app.vehicleType}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4 max-w-xs">
                            <div className="text-xs text-rose-900 font-medium bg-rose-50 border border-rose-200 p-2.5 rounded-md">
                              {app.banReason || "ถูกระงับสิทธิ์โดยผู้ดูแลระบบ"}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            {app.banReason?.includes("ตรวจพบบัญชีดำ") || app.banReason?.includes("AI") ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-900 border border-purple-300">
                                <ShieldAlert className="w-3.5 h-3.5 text-purple-700" />
                                <span>ระบบบล็อกอัตโนมัติ</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-800 border border-stone-300">
                                <Shield className="w-3.5 h-3.5 text-stone-600" />
                                <span>บันทึกโดยแอดมิน</span>
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-4 text-xs font-normal text-stone-600">
                            {new Date(app.createdAt).toLocaleDateString("th-TH", {
                              day: "numeric",
                              month: "short",
                              year: "2-digit",
                            })}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Unban Button */}
                              <button
                                onClick={() => handleUnbanDriver(app.id, app.fullName)}
                                className="px-3 py-1.5 rounded-md bg-purple-50 hover:bg-purple-700 text-purple-700 hover:text-white border border-purple-200 text-xs font-medium flex items-center gap-1 transition-all"
                                title="ปลดแบนและลบออกจาก Blacklist"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>ปลดแบน</span>
                              </button>

                              {/* View Details */}
                              <button
                                onClick={() => setSelectedApp(app)}
                                className="p-1.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 text-xs transition-colors"
                                title="ดูรายละเอียดเต็ม"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {/* Delete */}
                              <button
                                onClick={() => handleDeleteApp(app.id)}
                                className="p-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs transition-colors"
                                title="ลบข้อมูล"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PARTNERS MANAGEMENT */}
        {activeTab === "partners" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {partners.map((partner) => (
                <div
                  key={partner.id}
                  className="p-6 rounded-md bg-white border border-stone-200 text-stone-800 space-y-4 hover:border-stone-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xl font-medium text-stone-900">{partner.name}</h4>
                        {partner.name.includes("KEX") && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-red-50 text-[#D32F2F] border border-red-200">
                            Default
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-stone-500 mt-1 block font-mono">
                        รหัส: {partner.id.slice(0, 8)}
                      </span>
                    </div>

                    <div className="p-3 rounded-md bg-red-50 text-[#D32F2F] border border-red-200">
                      <Building2 className="w-6 h-6" />
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-stone-700 border-t border-stone-100 pt-3">
                    <p>
                      <strong className="text-stone-900 font-medium">ผู้ติดต่อ:</strong>{" "}
                      {partner.contactPerson || "ไม่ระบุ"}
                    </p>
                    <p>
                      <strong className="text-stone-900 font-medium">เบอร์โทรศัพท์:</strong>{" "}
                      {partner.phone || "ไม่ระบุ"}
                    </p>
                    <p>
                      <strong className="text-stone-900 font-medium">อีเมล:</strong>{" "}
                      {partner.email || "ไม่ระบุ"}
                    </p>
                  </div>

                  <div className="p-4 rounded-md bg-stone-50 border border-stone-200 flex items-center justify-between">
                    <span className="text-xs text-stone-600 font-medium">คนขับที่จัดสรรให้:</span>
                    <span className="text-lg font-medium text-[#D32F2F] font-mono">
                      {partner._count?.drivers || 0} คน
                    </span>
                  </div>

                  {partner.drivers && partner.drivers.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] text-stone-600 font-medium block">
                        รายชื่อคนขับล่าสุด:
                      </span>
                      <ul className="text-xs text-stone-700 space-y-1">
                        {partner.drivers.slice(0, 3).map((d) => (
                          <li key={d.id} className="flex items-center justify-between bg-stone-50 border border-stone-200 px-2.5 py-1.5 rounded-md">
                            <span className="font-normal text-stone-900">{d.fullName}</span>
                            <span className="text-[10px] text-stone-500 font-medium">{d.vehicleType}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: MILESTONES & TIMELINE MANAGEMENT */}
        {activeTab === "milestones" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header Banner */}
            <div className="p-6 rounded-md bg-white border border-stone-200 text-stone-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#D32F2F]">
                  <History className="w-4 h-4" />
                  <span>ก้าวสำคัญและความสำเร็จ (Company Milestones Timeline)</span>
                </div>
                <h3 className="text-xl font-medium text-stone-900">
                  จัดการเส้นทางการเติบโตของ บริษัท 5 สิงหา ทรานสปอร์ต จำกัด
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 max-w-2xl font-normal">
                  ข้อมูลที่บันทึกในส่วนนี้จะถูกส่งไปแสดงผลบนไทม์ไลน์หน้าแรก (Landing Page) แบบไดนามิกทันที คุณสามารถแก้ไขข้อความ เพิ่มเหตุการณ์ใหม่ หรือเลื่อนลำดับขึ้นลงได้
                </p>
              </div>

              <button
                onClick={handleOpenCreateMilestone}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-sm transition-all shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มก้าวสำคัญใหม่</span>
              </button>
            </div>

            {/* Milestones List */}
            {milestones.length === 0 ? (
              <div className="p-12 text-center rounded-md bg-white border border-stone-200 text-stone-800 space-y-4">
                <div className="w-14 h-14 rounded-md bg-red-50 text-[#D32F2F] border border-red-100 flex items-center justify-center mx-auto">
                  <History className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-medium text-stone-900">ยังไม่มีข้อมูลก้าวสำคัญในระบบ</h4>
                <p className="text-xs text-stone-500 max-w-md mx-auto">
                  กดปุ่มด้านล่างเพื่อเพิ่มก้าวสำคัญหรือความสำเร็จแรกของบริษัท
                </p>
                <button
                  onClick={handleOpenCreateMilestone}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>เพิ่มก้าวสำคัญใหม่ตอนนี้</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {milestones.map((m, index) => (
                  <div
                    key={m.id}
                    className="p-5 sm:p-6 rounded-md bg-white border border-stone-200 text-stone-800 hover:border-stone-300 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    {/* Left: Reorder Controls + Year Badge */}
                    <div className="flex items-center gap-4">
                      {/* Up / Down Reorder */}
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => handleMoveMilestone(m.id, "up")}
                          disabled={index === 0 || isPending}
                          title="เลื่อนขึ้น"
                          className="p-1.5 rounded-md bg-stone-100 border border-stone-300 hover:bg-stone-200 text-stone-700 disabled:opacity-30 disabled:hover:bg-stone-100 transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveMilestone(m.id, "down")}
                          disabled={index === milestones.length - 1 || isPending}
                          title="เลื่อนลง"
                          className="p-1.5 rounded-md bg-stone-100 border border-stone-300 hover:bg-stone-200 text-stone-700 disabled:opacity-30 disabled:hover:bg-stone-100 transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Year Badge */}
                      <div className="text-center">
                        <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#D32F2F] text-white font-mono block">
                          {m.year}
                        </span>
                        <span className="text-[10px] text-stone-500 font-mono mt-1 block">
                          ลำดับ #{index + 1}
                        </span>
                      </div>
                    </div>

                    {/* Middle: Details */}
                    <div className="flex-1 space-y-1.5 pr-0 md:pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base sm:text-lg font-medium text-stone-900">
                          {m.title}
                        </h4>
                        {m.tag && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-[#D32F2F] border border-red-200">
                            {m.tag}
                          </span>
                        )}
                        {!m.isActive && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-stone-100 text-stone-600 border border-stone-300">
                            ซ่อนจากหน้าเว็บ
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-stone-600 font-normal leading-relaxed">
                        {m.description}
                      </p>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 self-end md:self-center shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-stone-100 w-full md:w-auto justify-end">
                      <button
                        onClick={() => handleOpenEditMilestone(m)}
                        className="px-3.5 py-2 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium flex items-center gap-1.5 transition-colors border border-stone-300"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                        <span>แก้ไข</span>
                      </button>

                      <button
                        onClick={() => handleDeleteMilestone(m.id, m.year)}
                        className="p-2 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors"
                        title="ลบก้าวสำคัญนี้"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: HOMEPAGE CONTENT MANAGEMENT SYSTEM (CMS) */}
        {activeTab === "siteContent" && (
          <div className="space-y-6">
            {/* Editor Mode Selector Bar */}
            <div className="p-3 bg-white rounded-md border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-stone-500 px-2">
                  โหมดการแก้ไข:
                </span>
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 rounded-md border border-stone-200">
                  <button
                    type="button"
                    onClick={() => setCmsMode("visual")}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                      cmsMode === "visual"
                        ? "bg-[#D32F2F] text-white "
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>โปรแกรมจัดหน้าเว็บสด (Live Visual Builder)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCmsMode("forms")}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                      cmsMode === "forms"
                        ? "bg-[#D32F2F] text-white "
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>แบบฟอร์มแก้ไขเนื้อหาเดิม (CMS Forms)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCmsMode("layout")}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                      cmsMode === "layout"
                        ? "bg-[#D32F2F] text-white "
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>ผังและอัตราค่าขนส่ง (Layout & Rates)</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-medium border border-stone-200 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>ดูหน้าเว็บจริง</span>
                </a>
              </div>
            </div>

            {/* Visual Editor Mode */}
            {cmsMode === "visual" && (
              <VisualSiteEditor
                siteContent={siteContent}
                onFieldChange={handleSiteContentFieldChange}
                onSave={handleSaveSiteContent}
                isPending={isPending}
                milestones={milestones}
              />
            )}

            {/* Traditional Form Mode */}
            {cmsMode === "forms" && (
              <SiteContentCMS
                siteContent={siteContent}
                onFieldChange={handleSiteContentFieldChange}
                onSave={handleSaveSiteContent}
                onReset={refreshData}
                isPending={isPending}
                showToast={showToast}
                onGoToMilestonesTab={() => setActiveTab("milestones")}
              />
            )}

            {/* Layout & Rates Mode */}
            {cmsMode === "layout" && (
              <SiteLayoutBuilder
                layoutJson={siteContent.layoutJson}
                onChange={(json) => handleSiteContentFieldChange("layoutJson", json)}
                onSave={handleSaveSiteContent}
                isPending={isPending}
              />
            )}
          </div>
        )}

        {/* TAB: DRIVER APP — jobs, GPS, seals */}
        {activeTab === "driverOps" && <DriverOpsPanel key={driverOpsKey} onAddDriver={() => openNewUser("DRIVER")} />}

        {/* TAB 6: USER MANAGEMENT (ADMIN USERS) */}
        {activeTab === "users" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header / Info Banner */}
            <div className="p-6 rounded-md bg-white border border-stone-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-md bg-red-50 text-[#D32F2F] border border-red-200 flex items-center justify-center shrink-0">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-stone-900">
                    จัดการผู้ใช้งานระบบหลังบ้าน (Admin Accounts)
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    รายชื่อผู้มีสิทธิ์เข้าใช้งานระบบจัดการข้อมูล 5 August Transport รหัสผ่านถูกเข้ารหัสความปลอดภัยขั้นสูง (Scrypt)
                  </p>
                </div>
              </div>
              <button
                onClick={() => openNewUser("ADMIN")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#D32F2F] hover:bg-red-700 text-white font-medium text-xs sm:text-sm transition-colors shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ สร้างผู้ใช้งานใหม่</span>
              </button>
            </div>

            {/* Users Table */}
            <div className="rounded-md bg-white border border-stone-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-stone-50 text-stone-700 text-xs font-medium border-b border-stone-200">
                    <tr>
                      <th className="px-6 py-4">ชื่อผู้ใช้ (Username)</th>
                      <th className="px-6 py-4">ระดับสิทธิ์ (Role)</th>
                      <th className="px-6 py-4">วันที่สร้างบัญชี</th>
                      <th className="px-6 py-4 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {adminUsers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-stone-400 font-medium">
                          <Users className="w-8 h-8 mx-auto text-stone-300 mb-2" />
                          กำลังโหลดข้อมูลผู้ใช้ หรือยังไม่มีข้อมูล
                        </td>
                      </tr>
                    ) : (
                      adminUsers.map((u) => {
                        const isSelf = u.username.toLowerCase() === currentAdminUser.toLowerCase();
                        return (
                          <tr key={u.id} className="hover:bg-stone-50/60 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-medium text-sm border border-stone-200">
                                  {u.username.slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-medium text-stone-900 flex items-center gap-2">
                                    <span>{u.username}</span>
                                    {isSelf && (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        บัญชีของคุณ (กำลังใช้งาน)
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-xs text-stone-400 font-mono">ID: {u.id.slice(0, 10)}...</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {u.role === "SUPERADMIN" ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-800 border border-purple-200">
                                  <Shield className="w-3.5 h-3.5 text-purple-600" />
                                  <span>Super Admin</span>
                                </span>
                              ) : u.role === "STAFF" ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200">
                                  <User className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Staff (ปฏิบัติการ)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-red-50 text-[#D32F2F] border border-red-200">
                                  <Shield className="w-3.5 h-3.5 text-[#D32F2F]" />
                                  <span>Admin (ผู้ดูแลระบบ)</span>
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-stone-600">
                              {new Date(u.createdAt).toLocaleDateString("th-TH", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {isSelf ? (
                                  <button
                                    onClick={() => {
                                      setChangePasswordError(null);
                                      setChangePasswordSuccess(null);
                                      setCurrentPasswordInput("");
                                      setNewPasswordInput("");
                                      setConfirmPasswordInput("");
                                      setIsChangePasswordModalOpen(true);
                                    }}
                                    className="px-3 py-1.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                                    title="เปลี่ยนรหัสผ่านสำหรับบัญชีของคุณ"
                                  >
                                    <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                                    <span>เปลี่ยนรหัสผ่านของฉัน</span>
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => {
                                        setTargetResetUser(u);
                                        setResetOtherPasswordInput("");
                                        setResetOtherConfirmInput("");
                                        setResetOtherRoleInput(u.role || "ADMIN");
                                        setResetOtherError(null);
                                        setResetOtherSuccess(null);
                                        setShowResetOtherPassword(false);
                                        setIsResetOtherModalOpen(true);
                                      }}
                                      className="px-3 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                                      title={`เปลี่ยนรหัสผ่านหรือสิทธิ์ให้ ${u.username}`}
                                    >
                                      <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                                      <span>เปลี่ยนรหัส</span>
                                    </button>

                                    <button
                                      onClick={() => handleDeleteAdminUser(u.id, u.username)}
                                      className="p-1.5 px-2.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors inline-flex items-center gap-1 text-xs font-medium"
                                      title={`ลบผู้ใช้ ${u.username}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>ลบผู้ใช้</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Driver accounts (driver app logins) */}
            <div className="rounded-md bg-white border border-stone-200 overflow-hidden">
              <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200">
                <div>
                  <h4 className="font-medium text-stone-900 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#D32F2F]" /> บัญชีคนขับ (แอป 5 August Driver) ({driverAccounts.filter((d) => d.isActive).length})
                  </h4>
                  <p className="text-xs text-stone-500 mt-0.5">สร้างด้วยปุ่มเพิ่มผู้ใช้ เลือกสิทธิ์ DRIVER แล้วคนขับจะไปอยู่ในแท็บ &quot;งานคนขับ / GPS&quot; พร้อมรับงานทันที</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openNewUser("DRIVER")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs sm:text-sm font-medium">
                    <UserPlus className="w-4 h-4" /> เพิ่มคนขับ
                  </button>
                  <button onClick={() => setActiveTab("driverOps")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#D32F2F] hover:bg-red-700 text-white text-xs sm:text-sm font-medium">
                    <MapPin className="w-4 h-4" /> ไปที่งานคนขับ
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-stone-50 text-stone-700 text-xs font-medium border-b border-stone-200">
                    <tr>
                      <th className="px-6 py-3">รหัส (Login)</th>
                      <th className="px-6 py-3">ชื่อ</th>
                      <th className="px-6 py-3">เบอร์โทร</th>
                      <th className="px-6 py-3">ทะเบียนรถ</th>
                      <th className="px-6 py-3">เข้าแอปล่าสุด</th>
                      <th className="px-6 py-3">สถานะ</th>
                      <th className="px-6 py-3 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {driverAccounts.length === 0 ? (
                      <tr><td colSpan={7} className="px-6 py-8 text-center text-stone-400">ยังไม่มีบัญชีคนขับ</td></tr>
                    ) : (
                      driverAccounts.map((d) => (
                        <tr key={d.id} className={d.isActive ? "" : "opacity-50"}>
                          <td className="px-6 py-3 font-mono font-medium text-stone-900">{d.code}</td>
                          <td className="px-6 py-3">{d.name}</td>
                          <td className="px-6 py-3">{d.phone}</td>
                          <td className="px-6 py-3">{d.plateNumber || "-"}</td>
                          <td className="px-6 py-3 text-xs text-stone-500">{d.lastLoginAt ? new Date(d.lastLoginAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" }) : "ยังไม่เคย"}</td>
                          <td className="px-6 py-3">
                            <button
                              onClick={async () => {
                                const ok = await Swal.fire({
                                  title: d.isActive ? `ปิดใช้บัญชี ${d.code}?` : `เปิดใช้บัญชี ${d.code}?`,
                                  text: d.isActive ? "คนขับจะเข้าแอปไม่ได้ ประวัติงานยังเก็บไว้ครบ" : undefined,
                                  showCancelButton: true,
                                  confirmButtonColor: "#D32F2F",
                                  confirmButtonText: "ยืนยัน",
                                  cancelButtonText: "ยกเลิก",
                                });
                                if (!ok.isConfirmed) return;
                                await setDriverActiveAction(d.id, !d.isActive);
                                loadDriverAccounts();
                                setDriverOpsKey((k) => k + 1);
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium border ${d.isActive ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-stone-300 bg-stone-100 text-stone-600"}`}
                            >
                              {d.isActive ? "ใช้งาน" : "ปิดใช้"}
                            </button>
                          </td>
                          <td className="px-6 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={async () => {
                                const r = await Swal.fire({
                                  title: `ตั้งรหัสผ่านใหม่ให้ ${d.code}`,
                                  text: d.name,
                                  input: "password",
                                  inputPlaceholder: "รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)",
                                  inputAttributes: { autocomplete: "new-password", minlength: "8" },
                                  showCancelButton: true,
                                  confirmButtonColor: "#D32F2F",
                                  confirmButtonText: "บันทึก",
                                  cancelButtonText: "ยกเลิก",
                                  inputValidator: (v) => (!v || v.length < 8 ? "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" : undefined),
                                });
                                if (!r.isConfirmed) return;
                                const res = await resetDriverPasswordAction(d.id, String(r.value));
                                if (res.success) Swal.fire({ icon: "success", title: "เปลี่ยนรหัสผ่านแล้ว", text: `แจ้ง ${d.name} ให้ใช้รหัสใหม่ตอนเข้าแอปครั้งถัดไป`, confirmButtonColor: "#D32F2F" });
                                else Swal.fire({ icon: "error", title: "เปลี่ยนไม่สำเร็จ", text: res.error, confirmButtonColor: "#D32F2F" });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            >
                              <KeyRound className="w-3.5 h-3.5" /> เปลี่ยนรหัสผ่าน
                            </button>
                            <button
                              onClick={async () => {
                                const ok = await Swal.fire({
                                  icon: "warning",
                                  title: `ลบบัญชี ${d.code}?`,
                                  text: `${d.name} จะเข้าแอปไม่ได้อีก`,
                                  showCancelButton: true,
                                  confirmButtonColor: "#D32F2F",
                                  confirmButtonText: "ลบ",
                                  cancelButtonText: "ยกเลิก",
                                });
                                if (!ok.isConfirmed) return;
                                let res = await deleteDriverAction(d.id);
                                if (res.success && !res.data.deleted) {
                                  const sure = await Swal.fire({
                                    icon: "warning",
                                    title: `${d.code} มีประวัติงาน ${res.data.jobs} งาน`,
                                    html: "ยืนยันลบบัญชีนี้แน่นอน?<br/><span style='font-size:13px;color:#78716c'>คนขับจะเข้าแอปไม่ได้และหายจากทุกรายการ<br/>งานเก่ายังเก็บไว้พร้อมชื่อคนขับ (ดูย้อนหลังได้)</span>",
                                    showCancelButton: true,
                                    focusCancel: true,
                                    confirmButtonColor: "#B91C1C",
                                    confirmButtonText: "ยืนยันลบแน่นอน",
                                    cancelButtonText: "ยกเลิก",
                                  });
                                  if (!sure.isConfirmed) return;
                                  res = await deleteDriverAction(d.id, true);
                                }
                                if (!res.success) return Swal.fire({ icon: "error", title: "ลบไม่สำเร็จ", text: res.error, confirmButtonColor: "#D32F2F" });
                                Swal.fire({ icon: "success", title: `ลบ ${d.code} แล้ว`, timer: 1500, showConfirmButton: false });
                                await loadDriverAccounts();
                                setDriverOpsKey((k) => k + 1);
                              }}
                              className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              aria-label={`ลบ ${d.code}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" /> ลบ
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL 1: VIEW APPLICATION DETAILS */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-md max-w-lg w-full p-6 sm:p-7 space-y-5 relative my-8 max-h-[92vh] overflow-y-auto duration-200">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <span className="text-xs font-mono text-[#D32F2F] font-medium">
                  REF: {selectedApp.id.slice(0, 8).toUpperCase()}
                </span>
                <h3 className="text-xl font-medium text-stone-900 mt-0.5">
                  {selectedApp.fullName}
                </h3>
                <div className="mt-2">
                  {renderStatusBadge(selectedApp.status, selectedApp.assignedPartner?.name)}
                </div>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
                title="ปิดหน้าต่าง"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-stone-700">
              {/* Applicant Details Grid */}
              <div className="grid grid-cols-2 gap-3 p-4 rounded-md bg-stone-50 border border-stone-200">
                <div>
                  <span className="text-stone-500 block text-[11px] font-normal">เบอร์โทรศัพท์:</span>
                  <a href={`tel:${selectedApp.phone}`} className="text-stone-900 font-medium hover:text-[#D32F2F] hover:underline">
                    {selectedApp.phone}
                  </a>
                </div>
                <div>
                  <span className="text-stone-500 block text-[11px] font-normal">LINE ID:</span>
                  <span className="text-emerald-700 font-mono font-medium">
                    {selectedApp.lineId || "ไม่มีข้อมูล"}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 block text-[11px] font-normal">พื้นที่พักอาศัย:</span>
                  <span className="text-stone-900 font-medium">{selectedApp.province || "ไม่ระบุ"}</span>
                </div>
                <div>
                  <span className="text-stone-500 block text-[11px] font-normal">ประสบการณ์:</span>
                  <span className="text-amber-800 font-medium">{selectedApp.experienceYears} ปี</span>
                </div>
                <div>
                  <span className="text-stone-500 block text-[11px] font-normal">ประเภทใบขับขี่:</span>
                  <span className="text-stone-900 font-medium">{selectedApp.licenseType}</span>
                </div>
                <div>
                  <span className="text-stone-500 block text-[11px] font-normal">ประเภทยานพาหนะ:</span>
                  <span className="text-[#D32F2F] font-medium">{selectedApp.vehicleType}</span>
                </div>
              </div>

              {/* Uploaded Document / Photo Section */}
              <div className="p-4 rounded-md bg-stone-50 border border-stone-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-stone-800">
                    <ImageIcon className="w-4 h-4 text-[#D32F2F]" />
                    <span>รูปถ่ายใบขับขี่ / บัตรประชาชนที่แนบมา:</span>
                  </div>
                  {selectedApp.documentUrl && (
                    <a
                      href={selectedApp.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#D32F2F] hover:underline flex items-center gap-1"
                    >
                      <span>เปิดดูภาพเต็ม</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {selectedApp.documentUrl ? (
                  <div className="space-y-2">
                    <div className="bg-white border border-stone-200 rounded-md p-2 overflow-hidden flex items-center justify-center">
                      <a
                        href={selectedApp.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block max-h-64 overflow-hidden rounded cursor-zoom-in group"
                        title="คลิกเพื่อเปิดดูภาพขนาดเต็มในหน้าต่างใหม่"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedApp.documentUrl}
                          alt={`เอกสารแนบของ ${selectedApp.fullName}`}
                          className="max-h-60 w-auto object-contain mx-auto rounded transition-transform duration-200"
                        />
                      </a>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-stone-500 px-1">
                      <span className="flex items-center gap-1 text-emerald-700 font-normal">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        มีเอกสารรูปภาพแนบในระบบ
                      </span>
                      <span className="text-stone-400 font-medium">(คลิกที่รูปภาพเพื่อขยายดูขนาดเต็ม)</span>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 px-3 rounded-md bg-white border border-dashed border-stone-300 text-center text-xs text-stone-500 flex flex-col items-center justify-center gap-1">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span>ผู้สมัครไม่ได้แนบรูปถ่ายเอกสารมาในระบบ</span>
                  </div>
                )}
              </div>

              {selectedApp.status === "BANNED" && (
                <div className="p-4 rounded-md bg-purple-50 border border-purple-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-purple-900">
                    <ShieldAlert className="w-4 h-4 text-purple-700" />
                    <span>บุคคลนี้อยู่ในบัญชีดำ (Blacklist Active)</span>
                  </div>
                  <div className="text-xs text-purple-950 bg-white p-2.5 rounded-md border border-purple-200 font-normal">
                    <strong className="text-purple-900">สาเหตุการแบน:</strong> {selectedApp.banReason || "ถูกระงับสิทธิ์โดยผู้ดูแลระบบ"}
                  </div>
                  <p className="text-[11px] text-purple-700">
                    ข้อมูลชื่อ เบอร์โทร และ LINE ID ถูกระบบตรวจสอบและปฏิเสธหากมีการยื่นสมัครใหม่
                  </p>
                </div>
              )}

              {selectedApp.assignedPartner && (
                <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>พันธมิตรที่ได้รับมอบหมาย:</strong> {selectedApp.assignedPartner.name}</span>
                </div>
              )}

              {selectedApp.notes && (
                <div className="p-3.5 rounded-md bg-stone-50 border border-stone-200">
                  <span className="text-stone-700 block text-[11px] mb-1 font-medium">
                    หมายเหตุ / บันทึกเพิ่มเติม:
                  </span>
                  <p className="text-stone-700 text-xs leading-relaxed">{selectedApp.notes}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-stone-200">
              {selectedApp.status === "PENDING" && (
                <>
                  <button
                    onClick={() => {
                      const id = selectedApp.id;
                      setSelectedApp(null);
                      handleQuickStatusChange(id, "APPROVED");
                    }}
                    className="flex-1 min-w-[120px] py-2.5 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>อนุมัติเข้ากองรถ</span>
                  </button>
                  <button
                    onClick={() => {
                      const app = selectedApp;
                      setSelectedApp(null);
                      setAssigningApp(app);
                    }}
                    className="flex-1 min-w-[120px] py-2.5 px-3 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>มอบหมายคู่ค้า</span>
                  </button>
                  <button
                    onClick={() => {
                      const id = selectedApp.id;
                      setSelectedApp(null);
                      handleQuickStatusChange(id, "REJECTED");
                    }}
                    className="py-2.5 px-3 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 font-medium text-xs transition-colors flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>ไม่อนุมัติ</span>
                  </button>
                  <button
                    onClick={() => {
                      const app = selectedApp;
                      setSelectedApp(null);
                      handleOpenBanModal(app);
                    }}
                    className="py-2.5 px-3 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-medium text-xs transition-colors flex items-center gap-1"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>แบน</span>
                  </button>
                </>
              )}

              {(selectedApp.status === "APPROVED" || selectedApp.status === "ASSIGNED") && (
                <>
                  <button
                    onClick={() => {
                      const app = selectedApp;
                      setSelectedApp(null);
                      setAssigningApp(app);
                    }}
                    className="flex-1 min-w-[140px] py-2.5 px-3 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>{selectedApp.assignedPartner ? "เปลี่ยนคู่ค้า" : "มอบหมายคู่ค้า"}</span>
                  </button>
                  <button
                    onClick={() => {
                      const id = selectedApp.id;
                      setSelectedApp(null);
                      handleQuickStatusChange(id, "PENDING");
                    }}
                    className="py-2.5 px-3 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 font-medium text-xs transition-colors flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>ย้ายกลับรอตรวจ</span>
                  </button>
                  <button
                    onClick={() => {
                      const app = selectedApp;
                      setSelectedApp(null);
                      handleOpenBanModal(app);
                    }}
                    className="py-2.5 px-3 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-medium text-xs transition-colors flex items-center gap-1"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>แบน</span>
                  </button>
                </>
              )}

              {selectedApp.status === "REJECTED" && (
                <>
                  <button
                    onClick={() => {
                      const id = selectedApp.id;
                      setSelectedApp(null);
                      handleQuickStatusChange(id, "PENDING");
                    }}
                    className="flex-1 py-2.5 px-3 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>พิจารณาใหม่ (ย้ายไปรอตรวจ)</span>
                  </button>
                  <button
                    onClick={() => {
                      const app = selectedApp;
                      setSelectedApp(null);
                      handleOpenBanModal(app);
                    }}
                    className="py-2.5 px-3 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-medium text-xs transition-colors flex items-center gap-1"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>แบน</span>
                  </button>
                </>
              )}

              {selectedApp.status === "BANNED" && (
                <>
                  <button
                    onClick={() => {
                      const id = selectedApp.id;
                      const name = selectedApp.fullName;
                      setSelectedApp(null);
                      handleUnbanDriver(id, name);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-md bg-purple-700 hover:bg-purple-800 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>ปลดแบน (ย้ายกลับรอตรวจสอบ)</span>
                  </button>
                </>
              )}

              <button
                onClick={() => {
                  const id = selectedApp.id;
                  setSelectedApp(null);
                  handleDeleteApp(id);
                }}
                className="px-3.5 py-2.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-medium text-xs transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ลบ</span>
              </button>
              <button
                onClick={() => setSelectedApp(null)}
                className="px-3.5 py-2.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 font-normal text-xs transition-colors"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ASSIGN PARTNER (DEFAULT KEX) */}
      {assigningApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-white border border-stone-200 rounded-md max-w-md w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-start justify-between border-b border-stone-200 pb-3">
              <div>
                <h3 className="text-lg font-medium text-stone-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#D32F2F]" />
                  <span>มอบหมายคนขับให้คู่ค้าพันธมิตร</span>
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  ผู้สมัคร: <strong className="text-stone-800">{assigningApp.fullName}</strong> ({assigningApp.vehicleType})
                </p>
              </div>
              <button
                onClick={() => setAssigningApp(null)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  เลือกคู่ค้าพันธมิตร (ค่าเริ่มต้น: KEX) *
                </label>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  aria-label="เลือกคู่ค้าพันธมิตร"
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] font-normal"
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.name.includes("KEX") ? "(แนะนำ / ค่าเริ่มต้น)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  บันทึกสายงาน / หมายเหตุการมอบหมาย (Notes):
                </label>
                <textarea
                  rows={3}
                  value={assignmentNotes}
                  onChange={(e) => setAssignmentNotes(e.target.value)}
                  placeholder="เช่น มอบหมายวิ่งสาย DC บางพลี หรือ ส่งพัสดุ Last-Mile ประจำสาขา..."
                  className="w-full px-3.5 py-2 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                />
              </div>

              <div className="p-3 rounded-md bg-stone-50 border border-stone-200 text-xs text-stone-600">
                เมื่อกดยืนยัน สถานะของคนขับจะถูกปรับเป็น <strong className="text-stone-900">ASSIGNED (มอบหมายแล้ว)</strong> ทันที
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={handleConfirmAssign}
                disabled={isPending}
                className="flex-1 py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-sm transition-colors disabled:opacity-50"
              >
                {isPending ? "กำลังบันทึก..." : "ยืนยันการมอบหมาย"}
              </button>
              <button
                onClick={() => setAssigningApp(null)}
                className="px-4 py-2.5 rounded-md bg-stone-100 text-stone-700 font-normal text-sm hover:bg-stone-200 transition-colors"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD NEW PARTNER */}
      {isNewPartnerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-white border border-stone-200 rounded-md max-w-md w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-start justify-between border-b border-stone-200 pb-3">
              <h3 className="text-lg font-medium text-stone-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-600" />
                <span>เพิ่มคู่ค้าพันธมิตรใหม่</span>
              </h3>
              <button
                onClick={() => setIsNewPartnerModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePartner} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  ชื่อบริษัท / แบรนด์พันธมิตร *
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น Kerry Express, Shopee Express, Lazada"
                  value={newPartnerName}
                  onChange={(e) => setNewPartnerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  ชื่อผู้ประสานงาน / ฝ่ายจัดหา
                </label>
                <input
                  type="text"
                  placeholder="เช่น ผู้จัดการฝ่ายจัดหารถร่วม"
                  value={newPartnerContact}
                  onChange={(e) => setNewPartnerContact(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  เบอร์โทรศัพท์ติดต่อ
                </label>
                <input
                  type="text"
                  placeholder="เช่น 02-123-4567"
                  value={newPartnerPhone}
                  onChange={(e) => setNewPartnerPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm transition-colors"
                >
                  {isPending ? "กำลังบันทึก..." : "บันทึกพันธมิตร"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewPartnerModalOpen(false)}
                  className="px-4 py-2.5 rounded-md bg-stone-100 text-stone-700 font-normal text-sm hover:bg-stone-200 transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: ADD / EDIT MILESTONE */}
      {isMilestoneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-white border border-stone-200 rounded-md max-w-lg w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-start justify-between border-b border-stone-200 pb-3">
              <div>
                <h3 className="text-lg font-medium text-stone-900 flex items-center gap-2">
                  <History className="w-5 h-5 text-[#D32F2F]" />
                  <span>{editingMilestone ? "แก้ไขก้าวสำคัญ (Edit Milestone)" : "เพิ่มก้าวสำคัญใหม่ (Add Milestone)"}</span>
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  {editingMilestone
                    ? `แก้ไขรายละเอียดของหมุดหมายปี ${editingMilestone.year}`
                    : "เพิ่มเหตุการณ์สำคัญในเส้นทางการเติบโตของ บริษัท 5 สิงหา ทรานสปอร์ต จำกัด"}
                </p>
              </div>
              <button
                onClick={() => setIsMilestoneModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">
                    ปี พ.ศ. / ค.ศ. *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น 2016, 2024, หรือ ปัจจุบัน"
                    value={milestoneForm.year}
                    onChange={(e) => setMilestoneForm({ ...milestoneForm, year: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] font-mono font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">
                    ป้ายกำกับสั้นๆ (Tag / Highlight)
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น จุดเริ่มต้น, ก้าวสำคัญ, ขยายกองรถ"
                    value={milestoneForm.tag}
                    onChange={(e) => setMilestoneForm({ ...milestoneForm, tag: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  หัวข้อก้าวสำคัญ (Title) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ก่อตั้งบริษัท 5 สิงหา ทรานสปอร์ต จำกัด"
                  value={milestoneForm.title}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] font-normal"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  รายละเอียดเนื้อหา (Description) *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="อธิบายเหตุการณ์ กองรถ หรือความสำเร็จที่เกิดขึ้นในช่วงเวลานี้..."
                  value={milestoneForm.description}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] leading-relaxed"
                />
              </div>

              <div className="p-3.5 rounded-md bg-stone-50 border border-stone-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-stone-900 block">
                    แสดงผลบนหน้าแรกของเว็บไซต์
                  </span>
                  <span className="text-[11px] text-stone-500 block">
                    เปิดใช้งานเพื่อให้ไทม์ไลน์นี้ปรากฏต่อผู้เข้าชมทั่วไป
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={milestoneForm.isActive}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#D32F2F] rounded cursor-pointer"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-sm transition-colors disabled:opacity-50"
                >
                  {isPending ? "กำลังบันทึก..." : editingMilestone ? "บันทึกการแก้ไข" : "เพิ่มก้าวสำคัญ"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsMilestoneModalOpen(false)}
                  className="px-4 py-2.5 rounded-md bg-stone-100 text-stone-700 font-normal text-sm hover:bg-stone-200 transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: CHANGE ADMIN PASSWORD */}
      {isChangePasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-white border border-stone-200 rounded-md max-w-md w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-md bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-medium text-stone-900">เปลี่ยนรหัสผ่านของฉัน (Change Password)</h3>
                  <div className="flex items-center gap-1.5 text-xs text-stone-500 mt-0.5">
                    <span>บัญชีของคุณ:</span>
                    <span className="font-medium text-stone-900 px-2 py-0.5 rounded bg-stone-100 border border-stone-200">
                      {currentAdminUser}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePasswordModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  รหัสผ่านปัจจุบัน (Current Password) *
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    placeholder="กรอกรหัสผ่านเดิมของคุณ"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                    tabIndex={-1}
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  รหัสผ่านใหม่ (New Password) *
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                    tabIndex={-1}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  ยืนยันรหัสผ่านใหม่ (Confirm New Password) *
                </label>
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้งเพื่อยืนยัน"
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                />
              </div>

              {changePasswordError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{changePasswordError}</span>
                </div>
              )}

              {changePasswordSuccess && (
                <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{changePasswordSuccess}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="flex-1 py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{isChangingPassword ? "กำลังบันทึก..." : "ยืนยันการเปลี่ยนรหัสผ่าน"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsChangePasswordModalOpen(false)}
                  className="px-4 py-2.5 rounded-md bg-stone-100 text-stone-700 font-normal text-sm hover:bg-stone-200 transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: BAN DRIVER & ADD TO AI BLACKLIST */}
      {isBanModalOpen && banningApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 duration-200">
          <div className="bg-white border border-stone-200 rounded-md max-w-md w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-start justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-md bg-purple-100 text-purple-800 border border-purple-200 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5 text-purple-700" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-stone-900 flex items-center gap-1.5">
                    <span>บันทึกบัญชีดำ / แบนคนขับ</span>
                  </h3>
                  <p className="text-xs text-purple-700 font-normal flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>เพิ่มเข้าสู่ระบบบัญชีดำ (Blacklist Protection)</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsBanModalOpen(false);
                  setBanningApp(null);
                }}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Driver Summary */}
            <div className="p-3.5 rounded-md bg-stone-50 border border-stone-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-stone-500 font-medium">ชื่อ-นามสกุล:</span>
                <span className="font-medium text-stone-900">{banningApp.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-medium">เบอร์โทรศัพท์:</span>
                <span className="font-medium text-stone-800">{banningApp.phone}</span>
              </div>
              {banningApp.lineId && (
                <div className="flex justify-between">
                  <span className="text-stone-500 font-medium">LINE ID:</span>
                  <span className="font-mono font-medium text-emerald-700">{banningApp.lineId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500 font-medium">ประเภทยานพาหนะ:</span>
                <span className="font-medium text-[#D32F2F]">{banningApp.vehicleType}</span>
              </div>
            </div>

            {/* Security Warning notice */}
            <div className="p-3.5 rounded-md bg-purple-50 border border-purple-200 text-xs text-purple-900 space-y-1">
              <span className="font-medium block flex items-center gap-1.5 text-purple-950">
                <Shield className="w-3.5 h-3.5 text-purple-700" />
                การทำงานของระบบตรวจสอบอัตโนมัติ:
              </span>
              <p className="text-[11px] text-purple-800 leading-relaxed">
                เมื่อยืนยันการแบน ระบบจะจดจำชื่อ-นามสกุล, เบอร์โทร และ LINE ID หากบุคคลนี้พยายามส่งใบสมัครเข้ามาใหม่ ระบบจะตรวจจับและปฏิเสธการสมัครทันที
              </p>
            </div>

            {/* Ban Reason Form */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  เลือกสาเหตุการแบน / ความผิด:
                </label>
                <select
                  value={banReasonSelect}
                  onChange={(e) => {
                    setBanReasonSelect(e.target.value);
                    if (e.target.value !== "อื่นๆ") {
                      setBanReasonInput(e.target.value);
                    } else {
                      setBanReasonInput("");
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-purple-600 font-medium"
                >
                  <option value="ทุจริตสินค้า / ละทิ้งงานระหว่างจัดส่ง">ทุจริตสินค้า / ละทิ้งงานระหว่างจัดส่ง</option>
                  <option value="ฝ่าฝืนกฎความปลอดภัยร้ายแรง / มีสารเสพติด">ฝ่าฝืนกฎความปลอดภัยร้ายแรง / มีสารเสพติด</option>
                  <option value="ขาดงานติดต่อกันเกินกำหนดโดยไม่แจ้งล่วงหน้า">ขาดงานติดต่อกันเกินกำหนดโดยไม่แจ้งล่วงหน้า</option>
                  <option value="ปลอมแปลงเอกสาร / ข้อมูลเท็จ">ปลอมแปลงเอกสาร / ข้อมูลเท็จ</option>
                  <option value="ทะเลาะวิวาทหรือสร้างความเสียหายแก่ลูกค้า">ทะเลาะวิวาทหรือสร้างความเสียหายแก่ลูกค้า</option>
                  <option value="อื่นๆ">อื่นๆ (พิมพ์ระบุเอง)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  รายละเอียดเหตุผล / บันทึกประวัติ (Incident Notes): *
                </label>
                <textarea
                  rows={3}
                  value={banReasonInput}
                  onChange={(e) => setBanReasonInput(e.target.value)}
                  placeholder="ระบุเหตุการณ์ วันที่ หรือหลักฐาน เพื่อให้ฝ่ายบริหารตรวจสอบ..."
                  className="w-full px-3.5 py-2 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-purple-600 leading-relaxed"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={handleConfirmBan}
                disabled={isPending || !banReasonInput.trim()}
                className="flex-1 py-2.5 rounded-md bg-purple-700 hover:bg-purple-800 text-white font-medium text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{isPending ? "กำลังบันทึก..." : "ยืนยันการแบนและบันทึกบัญชีดำ"}</span>
              </button>
              <button
                onClick={() => {
                  setIsBanModalOpen(false);
                  setBanningApp(null);
                }}
                className="px-4 py-2.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 font-normal text-xs transition-colors"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: CREATE ADMIN USER */}
      {isNewUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 duration-200">
          <div className="bg-white border border-stone-200 rounded-md max-w-md w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-start justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-md bg-red-50 text-[#D32F2F] border border-red-200 flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-[#D32F2F]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-stone-900">
                    เพิ่มผู้ใช้งานใหม่ (Create User)
                  </h3>
                  <p className="text-xs text-stone-500">
                    {isDriverRole ? "บัญชีเข้าแอปคนขับ 5 August Driver" : "กำหนดบัญชีเพื่อเข้าใช้งานระบบ Admin"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsNewUserModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAdminUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  {isDriverRole ? "รหัสคนขับ (ใช้ Login แอป) *" : "ชื่อผู้ใช้ (Username) *"}
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder={isDriverRole ? "เช่น D0012" : "เช่น admin2, officer1"}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] font-medium"
                />
                <p className="text-[11px] text-stone-400">{isDriverRole ? "A-Z, 0-9 คนขับเข้าแอปด้วยรหัสนี้หรือเบอร์โทรก็ได้" : "อย่างน้อย 3 ตัวอักษร (ภาษาอังกฤษหรือตัวเลข)"}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  รหัสผ่าน (Password) *
                </label>
                <input
                  type="password"
                  required
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="กำหนดรหัสผ่าน (อย่างน้อย 8 ตัวอักษร)"
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] font-medium"
                />
                <p className="text-[11px] text-stone-400">รหัสผ่านจะถูกเข้ารหัสความปลอดภัยสูงทันที</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  ระดับสิทธิ์การใช้งาน (Role) *
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F] font-medium"
                >
                  <option value="ADMIN">ADMIN (ผู้ดูแลระบบ - จัดการข้อมูลและใบสมัคร)</option>
                  <option value="SUPERADMIN">SUPERADMIN (ผู้ดูแลระบบระดับสูง - สิทธิ์เต็ม)</option>
                  <option value="STAFF">STAFF (เจ้าหน้าที่ฝ่ายปฏิบัติการ)</option>
                  <option value="DRIVER">DRIVER (คนขับรถ - ใช้แอป 5 August Driver)</option>
                </select>
              </div>

              {isDriverRole && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-md bg-stone-50 border border-stone-200">
                  {([
                    ["name", "ชื่อ-นามสกุล *", "สมชาย ใจดี"],
                    ["phone", "เบอร์โทร *", "08xxxxxxxx"],
                    ["plateNumber", "ทะเบียนรถ", "70-1234 ชลบุรี"],
                    ["vehicleType", "ประเภทรถ", "6 ล้อ"],
                  ] as const).map(([k, label, ph]) => (
                    <label key={k} className="space-y-1 text-xs font-medium text-stone-700">
                      <span>{label}</span>
                      <input
                        value={newDriver[k]}
                        required={k === "name" || k === "phone"}
                        inputMode={k === "phone" ? "tel" : undefined}
                        onChange={(e) => setNewDriver((v) => ({ ...v, [k]: e.target.value }))}
                        placeholder={ph}
                        className="w-full px-3 py-2 rounded-md bg-white border border-stone-300 text-stone-900 text-xs sm:text-sm focus:outline-none focus:border-[#D32F2F] font-normal"
                      />
                    </label>
                  ))}
                  <p className="col-span-2 text-[11px] text-stone-500">บัญชีนี้เข้าได้เฉพาะแอปคนขับ ไม่สามารถเข้าหน้า Admin</p>
                </div>
              )}

              <div className="flex gap-2.5 pt-3">
                <button
                  type="submit"
                  disabled={isCreatingUser || !newUsername.trim() || !newUserPassword.trim()}
                  className="flex-1 py-2.5 rounded-md bg-[#D32F2F] hover:bg-red-700 text-white font-medium text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isCreatingUser ? "กำลังสร้างบัญชี..." : "ยืนยันสร้างผู้ใช้"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 font-normal text-xs transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RESET OTHER USER'S PASSWORD BY ADMIN */}
      {isResetOtherModalOpen && targetResetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 duration-200">
          <div className="bg-white border border-stone-200 rounded-md max-w-md w-full p-6 sm:p-7 space-y-5 relative duration-200">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-md bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-medium text-stone-900">เปลี่ยนรหัสผ่านของผู้ใช้ (Admin Override)</h3>
                  <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5">
                    <span>ผู้ใช้งานเป้าหมาย:</span>
                    <span className="font-medium text-stone-900 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700">
                      {targetResetUser.username}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsResetOtherModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-md text-lg font-medium transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-800 text-xs flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-medium">สิทธิ์ผู้ดูแลระบบ (Admin Privileges):</span>
                <p className="mt-0.5 text-amber-700">
                  คุณสามารถตั้งรหัสผ่านใหม่ให้ผู้ใช้ <strong>{targetResetUser.username}</strong> ได้ทันที โดยไม่ต้องใช้รหัสผ่านเดิมของผู้ใช้
                </p>
              </div>
            </div>

            <form onSubmit={handleResetOtherUserPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  ระดับสิทธิ์ (Role)
                </label>
                <select
                  value={resetOtherRoleInput}
                  onChange={(e) => setResetOtherRoleInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                >
                  <option value="ADMIN">ADMIN (ผู้ดูแลระบบ)</option>
                  {currentAdminRole === "SUPERADMIN" && (
                    <option value="SUPERADMIN">SUPERADMIN (ผู้ดูแลระบบสูงสุด)</option>
                  )}
                  <option value="STAFF">STAFF (เจ้าหน้าที่ปฏิบัติการ)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  รหัสผ่านใหม่ (New Password) *
                </label>
                <div className="relative">
                  <input
                    type={showResetOtherPassword ? "text" : "password"}
                    required
                    value={resetOtherPasswordInput}
                    onChange={(e) => setResetOtherPasswordInput(e.target.value)}
                    placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetOtherPassword(!showResetOtherPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                    tabIndex={-1}
                  >
                    {showResetOtherPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-700">
                  ยืนยันรหัสผ่านใหม่ (Confirm Password) *
                </label>
                <input
                  type={showResetOtherPassword ? "text" : "password"}
                  required
                  value={resetOtherConfirmInput}
                  onChange={(e) => setResetOtherConfirmInput(e.target.value)}
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้งเพื่อยืนยัน"
                  className="w-full px-3.5 py-2.5 rounded-md bg-stone-50 border border-stone-300 text-stone-900 text-sm focus:bg-white focus:outline-none focus:border-[#D32F2F]"
                />
              </div>

              {resetOtherError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{resetOtherError}</span>
                </div>
              )}

              {resetOtherSuccess && (
                <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{resetOtherSuccess}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={isResettingOtherPassword}
                  className="flex-1 py-2.5 rounded-md bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-medium text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isResettingOtherPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>กำลังบันทึกข้อมูล...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>บันทึกรหัสผ่านใหม่</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsResetOtherModalOpen(false)}
                  className="px-4 py-2.5 rounded-md bg-stone-100 text-stone-700 font-normal text-sm hover:bg-stone-200 transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
