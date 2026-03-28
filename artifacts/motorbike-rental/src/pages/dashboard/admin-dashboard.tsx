import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { useLocation, useRoute } from "wouter";
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  LayoutDashboard, Users, Bike, FileText, ClipboardList, MessageSquare,
  BarChart2, Bell, Wrench, UserCheck, Shield, ChevronLeft, ChevronRight,
  Plus, Trash2, Star, X, Send, Calendar, CheckCircle, AlertTriangle,
  Clock, CreditCard, Tag, Image, LogOut, Sun, Moon, Package, Database,
  Activity, TrendingUp, Check, Ban, RefreshCw, RotateCcw, Eye, Save, Settings,
  Search, Download, History, MapPin, Phone, Mail, Globe, Play, ChevronDown, Sparkles,
  UserPlus, DollarSign, Pencil, Calculator,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toString();
}
function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}
function fmtDate(d: string | Date) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN");
}
function fmtTime(d: string | Date) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

type Panel =
  | "dashboard" | "donthue" | "khachhang" | "giayto" | "hopdong" | "hoadon" | "khuyenmai"
  | "xe" | "phukien" | "hinhanh"
  | "lichcongviec" | "congviec" | "baotri" | "dulieu"
  | "tinnhan" | "ticket"
  | "nhanvien" | "taikhoan"
  | "thongbao"
  | "baocao";

const SIDEBAR_SECTIONS: { label: string | null; items: { id: Panel; label: string; icon: any }[] }[] = [
  {
    label: null,
    items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "KINH DOANH",
    items: [
      { id: "donthue", label: "Đơn Thuê", icon: ClipboardList },
      { id: "khachhang", label: "Khách Hàng", icon: Users },
      { id: "giayto", label: "Giấy Tờ", icon: FileText },
      { id: "hopdong", label: "Hợp Đồng", icon: FileText },
      { id: "hoadon", label: "Hóa Đơn", icon: CreditCard },
      { id: "khuyenmai", label: "Khuyến Mãi", icon: Tag },
    ],
  },
  {
    label: "TÀI SẢN",
    items: [
      { id: "xe", label: "Xe", icon: Bike },
      { id: "phukien", label: "Phụ Kiện", icon: Package },
      { id: "hinhanh", label: "Hình Ảnh Xe", icon: Image },
    ],
  },
  {
    label: "VẬN HÀNH",
    items: [
      { id: "lichcongviec", label: "Lịch Công Việc", icon: Calendar },
      { id: "congviec", label: "Công Việc", icon: CheckCircle },
      { id: "baotri", label: "Bảo Trì", icon: Wrench },
      { id: "dulieu", label: "Dữ Liệu Xe", icon: Database },
    ],
  },
  {
    label: "HỖ TRỢ",
    items: [
      { id: "tinnhan", label: "Tin Nhắn", icon: MessageSquare },
      { id: "ticket", label: "Ticket", icon: Bell },
    ],
  },
  {
    label: "NHÂN SỰ",
    items: [
      { id: "nhanvien", label: "Nhân Viên", icon: UserCheck },
      { id: "taikhoan", label: "Tài Khoản", icon: Shield },
    ],
  },
  {
    label: "HỆ THỐNG",
    items: [
      { id: "thongbao", label: "Thông Báo Nội Bộ", icon: Bell },
    ],
  },
  {
    label: "BÁO CÁO",
    items: [
      { id: "baocao", label: "Báo Cáo Thống Kê", icon: BarChart2 },
    ],
  },
];

const SLUG_TO_PANEL: Record<string, Panel> = {
  "dashboard": "dashboard",
  "don-thue": "donthue",
  "khach-hang": "khachhang",
  "giay-to": "giayto",
  "hop-dong": "hopdong",
  "hoa-don": "hoadon",
  "khuyen-mai": "khuyenmai",
  "xe": "xe",
  "phu-kien": "phukien",
  "hinh-anh-xe": "hinhanh",
  "lich-cong-viec": "lichcongviec",
  "cong-viec": "congviec",
  "bao-tri": "baotri",
  "du-lieu-xe": "dulieu",
  "tin-nhan": "tinnhan",
  "ticket": "ticket",
  "nhan-vien": "nhanvien",
  "tai-khoan": "taikhoan",
  "thong-bao": "thongbao",
  "bao-cao": "baocao",
};

const PANEL_TO_SLUG: Record<Panel, string> = {
  dashboard: "dashboard", donthue: "don-thue", khachhang: "khach-hang",
  giayto: "giay-to", hopdong: "hop-dong", hoadon: "hoa-don", khuyenmai: "khuyen-mai",
  xe: "xe", phukien: "phu-kien", hinhanh: "hinh-anh-xe",
  lichcongviec: "lich-cong-viec", congviec: "cong-viec", baotri: "bao-tri", dulieu: "du-lieu-xe",
  tinnhan: "tin-nhan", ticket: "ticket",
  nhanvien: "nhan-vien", taikhoan: "tai-khoan",
  thongbao: "thong-bao", baocao: "bao-cao",
};

const STATUS_LABELS: Record<string, string> = {
  cho_xac_nhan: "Chờ xác nhận", da_xac_nhan: "Đã xác nhận", cho_nhan_xe: "Chờ nhận xe",
  cho_ky_hop_dong: "Chờ ký HĐ",
  dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", hoan_thanh: "Hoàn thành", da_huy: "Đã hủy", huy: "Đã hủy",
  san_sang: "Sẵn sàng", dang_su_dung: "Đang dùng", dang_bao_tri: "Bảo trì", ngung_hoat_dong: "Ngừng HĐ",
  cho_tiep_nhan: "Chờ tiếp nhận", dang_xu_ly: "Đang xử lý", da_dong: "Đã đóng",
  cho_duyet: "Chờ duyệt", da_duyet: "Đã duyệt", tu_choi: "Từ chối",
  chua_ky: "Chờ ký", da_ky: "Đã ký", het_han: "Hết hạn",
  da_hoan_thanh: "Đã hoàn thành",
  nhap: "Nháp", cho_thanh_toan: "Chờ thanh toán", da_thanh_toan: "Đã thanh toán", qua_han: "Quá hạn",
  con_hang: "Còn hàng", het_hang: "Hết hàng",
  chua_thuc_hien: "Chưa thực hiện", dang_thuc_hien: "Đang thực hiện",
  active: "Hoạt động", inactive: "Ngừng",
  khach: "Khách", nhanvien: "Nhân viên", admin: "Admin",
};

const STATUS_COLORS: Record<string, string> = {
  cho_xac_nhan:    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_xac_nhan:     "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  cho_ky_hop_dong: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  cho_nhan_xe:     "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  dang_thue:       "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  hoan_tat:        "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  hoan_thanh:      "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  da_huy:          "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  huy:             "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  san_sang:        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  dang_su_dung:    "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  dang_bao_tri:    "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  ngung_hoat_dong: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  cho_tiep_nhan:   "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  dang_xu_ly:      "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  da_dong:         "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  cho_duyet:       "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_duyet:        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  tu_choi:         "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  chua_ky:         "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_ky:           "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  da_hoan_thanh:   "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  nhap:            "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  cho_thanh_toan:  "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_thanh_toan:   "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  qua_han:         "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  chua_thuc_hien:  "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  dang_thuc_hien:  "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

function Badge({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-700";
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{STATUS_LABELS[status] || status}</span>;
}

function StatCard({ title, value, sub, icon: Icon, color }: { title: string; value: string | number; sub?: string; icon: any; color: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{title}</span>
        <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </span>
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  );
}

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
      {action}
    </div>
  );
}

function Btn({ onClick, children, variant = "primary", size = "sm", disabled = false, className = "" }: {
  onClick?: () => void; children: React.ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md"; disabled?: boolean; className?: string;
}) {
  const base = "inline-flex items-center gap-1.5 rounded-lg font-medium transition-all cursor-pointer disabled:opacity-50";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants = {
    primary: "bg-primary text-white hover:bg-primary/90",
    secondary: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600",
    danger: "bg-red-500 text-white hover:bg-red-600",
    ghost: "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700",
  };
  return <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>{children}</button>;
}

function Table({ cols, rows, empty = "Không có dữ liệu", onRowClick }: {
  cols: string[]; rows: React.ReactNode[][]; empty?: string; onRowClick?: (i: number) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-700">
            {cols.map((c, i) => <th key={i} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">{c}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
          {rows.length === 0 ? (
            <tr><td colSpan={cols.length} className="px-4 py-10 text-center text-gray-400 dark:text-gray-500">
              <div className="flex flex-col items-center gap-2"><Database className="w-8 h-8 opacity-30" /><span className="text-sm">{empty}</span></div>
            </td></tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={i}
                onClick={() => onRowClick?.(i)}
                className={`bg-white dark:bg-gray-800 transition-colors border-l-2 border-transparent ${
                  onRowClick
                    ? "cursor-pointer hover:border-l-primary"
                    : "hover:bg-gray-50 dark:hover:bg-gray-750"
                }`}
              >
                {row.map((cell, j) => <td key={j} className="px-4 py-3 text-gray-700 dark:text-gray-300 text-sm">{cell}</td>)}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className={`bg-white dark:bg-gray-800 rounded-2xl shadow-2xl ${wide ? "max-w-2xl" : "max-w-lg"} w-full max-h-[85vh] flex flex-col`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4">{children}</div>
      </div>
    </div>
  );
}

function FieldInput({ label, value, onChange, type = "text", placeholder = "", required = false }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
    </div>
  );
}

function FieldSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50">
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function FieldTextarea({ label, value, onChange, rows = 3, placeholder = "" }: {
  label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string;
}) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
      <textarea value={value} onChange={e => onChange(e.target.value)} rows={rows} placeholder={placeholder}
        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
    </div>
  );
}

function authFetch(path: string, method = "GET", body?: any) {
  const token = localStorage.getItem("token");
  return fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

function useFetch<T>(url: string, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    setLoading(true);
    authFetch(url).then(r => r.json()).then(d => setData(d)).catch(() => setData(null)).finally(() => setLoading(false));
  }, [url]);
  useEffect(() => { refresh(); }, [refresh, ...deps]);
  return { data, loading, refresh };
}

function FilterPills({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="flex gap-2 flex-wrap mb-4">
      {options.map(o => (
        <button key={o.value} onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${value === o.value ? "bg-primary text-black border-primary" : "border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-primary hover:text-primary"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Spinner() {
  return <div className="flex items-center justify-center h-40"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;
}

function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  return (
    <div className="flex items-center justify-end gap-2 mt-4">
      <Btn variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Btn>
      <span className="text-xs text-gray-500 px-2">{page} / {totalPages}</span>
      <Btn variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}><ChevronRight className="w-4 h-4" /></Btn>
    </div>
  );
}

// ===== MOCK DATA =====
const MOCK_NOTIFICATIONS = [
  { id: 1, type: "don_thue", msg: "Đơn #12 cập nhật → Đang thuê", time: new Date(Date.now() - 5 * 60000).toISOString(), severity: "info" },
  { id: 2, type: "giay_to", msg: "Giấy tờ CCCD của khách Nguyễn Văn A chờ duyệt", time: new Date(Date.now() - 20 * 60000).toISOString(), severity: "warning" },
  { id: 3, type: "thanh_toan", msg: "Thanh toán HĐ #8 thành công – 1.500.000 VNĐ", time: new Date(Date.now() - 60 * 60000).toISOString(), severity: "success" },
  { id: 4, type: "don_thue", msg: "Đơn mới #15 – chờ xác nhận", time: new Date(Date.now() - 90 * 60000).toISOString(), severity: "info" },
  { id: 5, type: "giay_to", msg: "GPLX của Trần B bị từ chối – sai thông tin", time: new Date(Date.now() - 3 * 3600000).toISOString(), severity: "danger" },
  { id: 6, type: "thanh_toan", msg: "HĐ #5 quá hạn thanh toán", time: new Date(Date.now() - 5 * 3600000).toISOString(), severity: "danger" },
];
const MOCK_KHUYENMAI = [
  { id: 1, ma_khuyen_mai: "SUMMER25", mo_ta: "Khuyến mãi mùa hè", loai_giam: "phan_tram", gia_tri: 25, trang_thai: "active", han_su_dung: "2026-08-31" },
  { id: 2, ma_khuyen_mai: "WELCOME10", mo_ta: "Chào mừng khách mới", loai_giam: "phan_tram", gia_tri: 10, trang_thai: "active", han_su_dung: "2026-12-31" },
  { id: 3, ma_khuyen_mai: "OLDBIE50K", mo_ta: "Giảm 50k khách VIP", loai_giam: "so_tien", gia_tri: 50000, trang_thai: "inactive", han_su_dung: "2026-03-01" },
];
const MOCK_BAOTRI = [
  { id: 1, xe: "Honda Wave 51A-12345", loai: "Thay nhớt", ngay: "2026-03-20", chi_phi: 150000, trang_thai: "da_hoan_thanh", ghi_chu: "Thay nhớt định kỳ" },
  { id: 2, xe: "Yamaha Exciter 51B-67890", loai: "Sửa phanh", ngay: "2026-03-24", chi_phi: 300000, trang_thai: "dang_thuc_hien", ghi_chu: "Má phanh bị mòn" },
  { id: 3, xe: "Honda Air Blade 51C-11111", loai: "Kiểm tra tổng quát", ngay: "2026-03-28", chi_phi: 200000, trang_thai: "chua_thuc_hien", ghi_chu: "" },
];
const MOCK_PKS = [
  { id_phukien: 1, ten_phu_kien: "Mũ bảo hiểm fullface", loai: "bao_ho", so_luong: 10, gia_thue: 20000, tinh_trang: "tot", trang_thai: "con_hang" },
  { id_phukien: 2, ten_phu_kien: "Áo mưa 2 lớp", loai: "bao_ho", so_luong: 5, gia_thue: 10000, tinh_trang: "tot", trang_thai: "con_hang" },
  { id_phukien: 3, ten_phu_kien: "Túi hành lý", loai: "phu_kien", so_luong: 3, gia_thue: 15000, tinh_trang: "binh_thuong", trang_thai: "con_hang" },
];
const MOCK_CVS = [
  { id_congviec: 1, tieu_de: "Kiểm tra định kỳ xe Honda", loai: "bao_tri", trang_thai: "chua_thuc_hien", ngay_bat_dau: new Date(Date.now() + 86400000).toISOString(), do_uu_tien: "cao" },
  { id_congviec: 2, tieu_de: "Rửa xe toàn bộ đội xe", loai: "ve_sinh", trang_thai: "dang_thuc_hien", ngay_bat_dau: new Date().toISOString(), do_uu_tien: "binh_thuong" },
  { id_congviec: 3, tieu_de: "Kiểm kê phụ kiện tháng 3", loai: "kiem_ke", trang_thai: "da_hoan_thanh", ngay_bat_dau: new Date(Date.now() - 6 * 86400000).toISOString(), do_uu_tien: "thap" },
];

// ===== DASHBOARD =====
function DashboardPanel() {
  const { data: stats, loading } = useFetch<any>(`${API}/dashboard/stats`);
  if (loading) return <Spinner />;
  const ty_le = stats ? Math.round((stats.don_hoan_tat / Math.max(stats.tong_don, 1)) * 100) : 0;
  return (
    <div>
      <SectionHeader title="Tổng quan hệ thống" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard title="Tổng xe" value={stats?.tong_xe || 0} sub={`${stats?.xe_san_sang || 0} sẵn sàng`} icon={Bike} color="bg-blue-500" />
        <StatCard title="Đơn thuê" value={stats?.tong_don || 0} sub={`${stats?.don_dang_thue || 0} đang thuê`} icon={ClipboardList} color="bg-green-500" />
        <StatCard title="Doanh thu tháng" value={fmtCurrency(stats?.doanh_thu_thang || 0)} sub="Tháng hiện tại" icon={TrendingUp} color="bg-purple-500" />
        <StatCard title="Tỷ lệ hoàn thành" value={`${ty_le}%`} sub={`${stats?.don_hoan_tat || 0} đơn HT`} icon={CheckCircle} color="bg-orange-500" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard title="Khách hàng" value={stats?.tong_khach || 0} icon={Users} color="bg-cyan-500" />
        <StatCard title="Nhân viên" value={stats?.tong_nhan_vien || 0} icon={UserCheck} color="bg-indigo-500" />
        <StatCard title="Chờ xác nhận" value={stats?.don_cho_xac_nhan || 0} icon={Clock} color="bg-yellow-500" />
        <StatCard title="Ticket mở" value={stats?.ticket_chua_xu_ly || 0} icon={AlertTriangle} color="bg-red-500" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
          <h3 className="text-sm font-semibold mb-3 text-gray-800 dark:text-gray-200">Trạng thái xe</h3>
          {[["Sẵn sàng", stats?.xe_san_sang || 0, "bg-green-500"], ["Đang dùng", stats?.xe_dang_su_dung || 0, "bg-blue-500"], ["Bảo trì", stats?.xe_dang_bao_tri || 0, "bg-orange-500"]].map(([l, v, c]) => (
            <div key={l as string} className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${c}`} /><span className="text-xs text-gray-600 dark:text-gray-400">{l as string}</span></div>
              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{v as number}</span>
            </div>
          ))}
        </div>
        <div className="col-span-2 bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
          <h3 className="text-sm font-semibold mb-3 text-gray-800 dark:text-gray-200">Thông báo gần đây</h3>
          <div className="space-y-2">
            {MOCK_NOTIFICATIONS.slice(0, 4).map(n => (
              <div key={n.id} className="flex gap-2 items-start">
                <span className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${n.severity === "success" ? "bg-green-500" : n.severity === "warning" ? "bg-yellow-500" : n.severity === "danger" ? "bg-red-500" : "bg-blue-500"}`} />
                <div><p className="text-xs text-gray-700 dark:text-gray-300">{n.msg}</p><p className="text-xs text-gray-400">{fmtTime(n.time)}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== DATE RANGE PICKER =====
const VN_MONTHS = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];
const VN_DAYS = ["T2","T3","T4","T5","T6","T7","CN"];

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function CalendarMonth({ year, month, startDate, endDate, hoverDate, onDayClick, onDayHover }: {
  year: number; month: number; startDate: string; endDate: string; hoverDate: string;
  onDayClick: (d: string) => void; onDayHover: (d: string) => void;
}) {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDow = (firstDay.getDay() + 6) % 7;
  const cells: (string | null)[] = Array(startDow).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`);
  }
  const today = toDateStr(new Date());
  const effectiveEnd = endDate || hoverDate;
  const rangeStart = startDate && effectiveEnd ? (startDate <= effectiveEnd ? startDate : effectiveEnd) : startDate;
  const rangeEnd = startDate && effectiveEnd ? (startDate <= effectiveEnd ? effectiveEnd : startDate) : effectiveEnd;
  return (
    <div className="min-w-[200px]">
      <div className="grid grid-cols-7 mb-1">
        {VN_DAYS.map(d => <div key={d} className="h-7 flex items-center justify-center text-xs text-gray-400 font-medium">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const isStart = d === rangeStart;
          const isEnd = d === rangeEnd;
          const isSelected = isStart || isEnd;
          const inRange = rangeStart && rangeEnd && d > rangeStart && d < rangeEnd;
          const isToday = d === today;
          return (
            <button key={i} type="button" onClick={() => onDayClick(d)} onMouseEnter={() => onDayHover(d)}
              className={`h-7 w-full flex items-center justify-center text-xs transition-colors
                ${isSelected ? "bg-primary text-black font-bold rounded-md z-10 relative" : ""}
                ${inRange ? "bg-primary/20 text-primary rounded-none" : ""}
                ${!isSelected && !inRange ? "hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md" : ""}
                ${isToday && !isSelected ? "font-bold text-primary" : ""}
              `}>
              {parseInt(d.split("-")[2])}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DateRangePicker({ tuNgay, denNgay, onChange }: {
  tuNgay: string; denNgay: string; onChange: (tu: string, den: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempTu, setTempTu] = useState(tuNgay);
  const [tempDen, setTempDen] = useState(denNgay);
  const [hoverDate, setHoverDate] = useState("");
  const [step, setStep] = useState(0);
  const [viewMonth, setViewMonth] = useState(() => {
    const d = tuNgay ? new Date(tuNgay) : new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const pickerRef = useRef<HTMLDivElement>(null);

  const nextMon = viewMonth.month === 11
    ? { year: viewMonth.year + 1, month: 0 }
    : { year: viewMonth.year, month: viewMonth.month + 1 };
  const prevMon = viewMonth.month === 0
    ? { year: viewMonth.year - 1, month: 11 }
    : { year: viewMonth.year, month: viewMonth.month - 1 };

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [isOpen]);

  const now = new Date();
  const QUICK: { label: string; fn: () => void }[] = [
    { label: "Hôm nay", fn: () => { const s = toDateStr(now); setTempTu(s); setTempDen(s); setStep(0); } },
    { label: "Hôm qua", fn: () => { const y = new Date(now); y.setDate(y.getDate()-1); const s = toDateStr(y); setTempTu(s); setTempDen(s); setStep(0); } },
    { label: "Tuần này", fn: () => {
      const d = new Date(now); const dow = (d.getDay()+6)%7;
      const s = new Date(d); s.setDate(d.getDate()-dow);
      const e = new Date(s); e.setDate(s.getDate()+6);
      setTempTu(toDateStr(s)); setTempDen(toDateStr(e)); setStep(0);
    }},
    { label: "Tháng này", fn: () => {
      setTempTu(toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)));
      setTempDen(toDateStr(new Date(now.getFullYear(), now.getMonth()+1, 0))); setStep(0);
    }},
    { label: "Tháng trước", fn: () => {
      setTempTu(toDateStr(new Date(now.getFullYear(), now.getMonth()-1, 1)));
      setTempDen(toDateStr(new Date(now.getFullYear(), now.getMonth(), 0))); setStep(0);
    }},
    { label: "Năm nay", fn: () => { setTempTu(`${now.getFullYear()}-01-01`); setTempDen(`${now.getFullYear()}-12-31`); setStep(0); } },
    { label: "Năm trước", fn: () => { const y = now.getFullYear()-1; setTempTu(`${y}-01-01`); setTempDen(`${y}-12-31`); setStep(0); } },
  ];

  const handleDayClick = (d: string) => {
    if (step === 0) { setTempTu(d); setTempDen(""); setStep(1); }
    else { if (d < tempTu) { setTempDen(tempTu); setTempTu(d); } else { setTempDen(d); } setStep(0); }
  };

  const handleConfirm = () => { onChange(tempTu, tempDen); setIsOpen(false); };

  const fmt = (s: string) => s ? s.split("-").reverse().join("/") : "?";
  const displayLabel = tuNgay || denNgay
    ? tuNgay === denNgay ? fmt(tuNgay) : `${fmt(tuNgay)} – ${fmt(denNgay)}`
    : "Lọc theo ngày";

  return (
    <div className="relative" ref={pickerRef}>
      <button type="button" onClick={() => { setIsOpen(o => !o); setTempTu(tuNgay); setTempDen(denNgay); setStep(0); }}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border transition-colors whitespace-nowrap
          ${tuNgay || denNgay ? "border-primary bg-primary/5 text-primary" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400"}
          hover:border-primary/60`}>
        <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
        <span>{displayLabel}</span>
        {(tuNgay || denNgay) && (
          <span onMouseDown={e => { e.stopPropagation(); onChange("",""); }} className="ml-0.5 opacity-60 hover:opacity-100 text-base leading-none">×</span>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex">
            <div className="w-32 border-r border-gray-100 dark:border-gray-700 p-3 flex flex-col gap-0.5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Chọn nhanh</p>
              {QUICK.map(o => (
                <button key={o.label} type="button" onClick={o.fn}
                  className="text-left px-2 py-1.5 text-xs rounded-md hover:bg-primary/10 hover:text-primary transition-colors text-gray-700 dark:text-gray-300">
                  {o.label}
                </button>
              ))}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={() => setViewMonth(prevMon)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronLeft className="w-4 h-4" /></button>
                <div className="flex gap-10 px-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[90px] text-center">{VN_MONTHS[viewMonth.month]} {viewMonth.year}</span>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[90px] text-center">{VN_MONTHS[nextMon.month]} {nextMon.year}</span>
                </div>
                <button type="button" onClick={() => setViewMonth(nextMon)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronRight className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-8" onMouseLeave={() => setHoverDate("")}>
                <CalendarMonth year={viewMonth.year} month={viewMonth.month} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
                <CalendarMonth year={nextMon.year} month={nextMon.month} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
              </div>
              {(tempTu || tempDen) && (
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500 flex gap-3">
                  <span>Từ: <b className="text-gray-800 dark:text-gray-200">{tempTu ? fmt(tempTu) : "—"}</b></span>
                  <span>→ Đến: <b className="text-gray-800 dark:text-gray-200">{tempDen ? fmt(tempDen) : step === 1 ? "đang chọn..." : "—"}</b></span>
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 px-4 py-2.5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30">
            <button type="button" onClick={() => setIsOpen(false)} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Đóng</button>
            <button type="button" onClick={handleConfirm} className="px-4 py-1.5 text-xs rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-colors">Xác nhận</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== DON THUE =====
const DT_STATUS_OPTIONS = [
  { value: "cho_xac_nhan", label: "Chờ xác nhận" },
  { value: "da_xac_nhan", label: "Đã xác nhận" },
  { value: "cho_ky_hop_dong", label: "Chờ ký HĐ" },
  { value: "cho_nhan_xe", label: "Chờ nhận xe" },
  { value: "dang_thue", label: "Đang thuê" },
  { value: "hoan_tat", label: "Hoàn tất" },
  { value: "huy", label: "Đã hủy" },
];
const DT_STATUS_COLORS: Record<string, string> = {
  cho_xac_nhan: "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800",
  da_xac_nhan: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
  cho_ky_hop_dong: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800",
  cho_nhan_xe: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800",
  dang_thue: "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800",
  hoan_tat: "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700",
  huy: "bg-red-50 text-red-600 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",
};

function DonThuePanel() {
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [, setLocation] = useLocation();

  const buildUrl = () => {
    let url = `${API}/donthue?page=${page}&limit=10`;
    if (filterStatus) url += `&trang_thai=${filterStatus}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (tuNgay) url += `&tu_ngay=${tuNgay}`;
    if (denNgay) url += `&den_ngay=${denNgay}`;
    return url;
  };

  const { data, loading, refresh } = useFetch<any>(buildUrl(), [page, filterStatus, search, tuNgay, denNgay]);

  const handleStatusChange = async (id: number, trang_thai: string) => {
    setUpdatingId(id);
    await authFetch(`${API}/donthue/${id}/trang-thai`, "PUT", { trang_thai });
    setUpdatingId(null);
    refresh();
  };

  const handleHuy = async (id: number) => {
    if (!window.confirm("Xác nhận hủy đơn này?")) return;
    await authFetch(`${API}/donthue/${id}/trang-thai`, "PUT", { trang_thai: "huy" });
    refresh();
  };

  const handleExport = () => {
    const rows = (data?.data || []).map((d: any, i: number) => ({
      STT: i + 1,
      "Mã đơn": `DH${String(d.id_don).padStart(5, "0")}`,
      Xe: d.ten_xe || "—",
      "Khách hàng": d.ten_khach || `KH#${d.id_khach}`,
      SĐT: d.sdt || "—",
      "Ngày đặt": d.ngay_dat ? new Date(d.ngay_dat).toLocaleDateString("vi-VN") : "—",
      "Tổng tiền": Number(d.tong_tien_du_kien || 0),
      "Tiền cọc": Number(d.tien_coc || 1000000),
      "Trạng thái": DT_STATUS_OPTIONS.find(o => o.value === d.trang_thai)?.label || d.trang_thai,
    }));
    if (rows.length === 0) { alert("Không có dữ liệu để xuất"); return; }
    const header = Object.keys(rows[0]);
    const csv = [header.join(","), ...rows.map((r: any) => header.map(h => `"${r[h] ?? ""}"`).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `don-thue-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const FILTER_PILLS = [{ value: "", label: "Tất cả" }, ...DT_STATUS_OPTIONS];
  const hasFilter = !!(tuNgay || denNgay || search);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Đơn Thuê</h2>
        <div className="flex gap-2 flex-wrap">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
          <Btn variant="ghost" onClick={handleExport}><Download className="w-3 h-3" />Xuất CSV</Btn>
          <Btn onClick={() => setLocation("/admin/don-thue/tao-moi")}><Plus className="w-3 h-3" />Tạo đơn</Btn>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Tìm mã đơn DH00001 hoặc SĐT..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <DateRangePicker tuNgay={tuNgay} denNgay={denNgay} onChange={(tu, den) => { setTuNgay(tu); setDenNgay(den); setPage(1); }} />
        {hasFilter && (
          <Btn variant="ghost" onClick={() => { setTuNgay(""); setDenNgay(""); setSearch(""); setPage(1); }}>
            <X className="w-3 h-3" />Xóa bộ lọc
          </Btn>
        )}
      </div>

      <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={FILTER_PILLS} />

      {loading ? <Spinner /> : (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700 mt-2">
            <table className="w-full text-sm min-w-[800px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-700">
                  {["STT", "Mã đơn", "Xe", "Khách hàng", "SĐT", "Ngày đặt", "Tổng tiền", "Tiền cọc", "Trạng thái", "Thao tác"].map((c, i) => (
                    <th key={i} className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {(data?.data || []).length === 0 ? (
                  <tr><td colSpan={10} className="px-4 py-10 text-center text-gray-400 text-sm">Không có đơn thuê nào</td></tr>
                ) : (data?.data || []).map((d: any, idx: number) => {
                  const maDon = `DH${String(d.id_don).padStart(5, "0")}`;
                  const isUpdating = updatingId === d.id_don;
                  return (
                    <tr
                      key={d.id_don}
                      onClick={() => setLocation(`/admin/orders/${d.id_don}`)}
                      className="bg-white dark:bg-gray-800 transition-colors border-l-2 border-transparent cursor-pointer hover:border-l-primary"
                    >
                      <td className="px-3 py-2.5 text-gray-400 text-xs">{(page - 1) * 10 + idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <button
                          onClick={e => { e.stopPropagation(); setLocation(`/admin/orders/${d.id_don}`); }}
                          className="text-primary font-mono font-bold text-sm underline hover:text-primary/70 transition-colors"
                        >{maDon}</button>
                      </td>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300 whitespace-nowrap">{d.ten_xe || "—"}</td>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300 whitespace-nowrap">{d.ten_khach || `KH#${d.id_khach}`}</td>
                      <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 font-mono text-xs">{d.sdt || "—"}</td>
                      <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">
                        {d.ngay_dat ? new Date(d.ngay_dat).toLocaleDateString("vi-VN") : "—"}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        {fmtCurrency(Number(d.tong_tien_du_kien || 0))}
                      </td>
                      <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">
                        {fmtCurrency(Number(d.tien_coc || 1000000))}
                      </td>
                      <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                        <select
                          value={d.trang_thai}
                          disabled={isUpdating || d.trang_thai === "huy"}
                          onChange={e => handleStatusChange(d.id_don, e.target.value)}
                          className={`text-xs rounded-lg px-2 py-1 border font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 transition-opacity ${DT_STATUS_COLORS[d.trang_thai] || "border-gray-200 bg-white text-gray-700"} ${isUpdating ? "opacity-50 cursor-wait" : ""} disabled:opacity-60 disabled:cursor-not-allowed`}
                        >
                          {DT_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1 flex-wrap">
                          {d.trang_thai === "cho_xac_nhan" && (
                            <Btn size="sm" onClick={() => handleStatusChange(d.id_don, "da_xac_nhan")}>
                              <Check className="w-3 h-3" />Duyệt
                            </Btn>
                          )}
                          {["cho_xac_nhan", "da_xac_nhan", "cho_ky_hop_dong", "cho_nhan_xe"].includes(d.trang_thai) && (
                            <Btn size="sm" variant="danger" onClick={() => handleHuy(d.id_don)}>
                              <Ban className="w-3 h-3" />Hủy
                            </Btn>
                          )}
                          {d.trang_thai === "cho_nhan_xe" && (
                            <Btn size="sm" onClick={() => handleStatusChange(d.id_don, "dang_thue")}>
                              Bàn giao
                            </Btn>
                          )}
                          {d.trang_thai === "dang_thue" && (
                            <Btn size="sm" onClick={() => handleStatusChange(d.id_don, "hoan_tat")}>
                              <Check className="w-3 h-3" />Hoàn tất
                            </Btn>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-gray-400">Tổng: {data?.total || 0} đơn</p>
            <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
          </div>
        </>
      )}

    </div>
  );
}

// ===== EMAIL TEMPLATE ENGINE =====
const TEMPLATE_FIELDS = [
  { key: "ten_khach", label: "Tên khách hàng", group: "Khách hàng" },
  { key: "sdt", label: "Số điện thoại", group: "Khách hàng" },
  { key: "email", label: "Email", group: "Khách hàng" },
  { key: "gioi_tinh", label: "Giới tính", group: "Khách hàng" },
  { key: "quoc_tich", label: "Quốc tịch", group: "Khách hàng" },
  { key: "dia_chi", label: "Địa chỉ", group: "Khách hàng" },
  { key: "tong_tien", label: "Tổng tiền thuê", group: "Đơn thuê" },
  { key: "so_don", label: "Số lần thuê", group: "Đơn thuê" },
];

function renderTemplate(tpl: string, data: Record<string, any>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, key) => String(data[key] ?? `{{${key}}}`));
}

function highlightVars(text: string) {
  const parts = text.split(/({{[^}]+}})/g);
  return parts.map((part, i) =>
    part.startsWith("{{") && part.endsWith("}}")
      ? <span key={i} className="bg-primary/20 text-primary rounded px-0.5 font-mono text-xs">{part}</span>
      : <span key={i}>{part}</span>
  );
}

interface EmailCtx {
  mode: "segment" | "single";
  segmentId?: number;
  segmentName?: string;
  customer?: any;
}

function EmailTemplateModal({ ctx, onClose, getSegCustomers }: {
  ctx: EmailCtx | null;
  onClose: () => void;
  getSegCustomers: (id: number) => Promise<any[]>;
}) {
  const [subject, setSubject] = useState("Ưu đãi dành riêng cho {{ten_khach}}");
  const [body, setBody] = useState(
    "Chào {{ten_khach}},\n\nChúng tôi gửi đến bạn ưu đãi đặc biệt!\n\nThống kê của bạn:\n- Số lần thuê: {{so_don}}\n- Tổng chi tiêu: {{tong_tien}}\n\nGiảm 10% cho đơn thuê tiếp theo của bạn.\n\nTrân trọng,\nMotoRent"
  );
  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownFilter, setDropdownFilter] = useState("");
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const [dropdownIdx, setDropdownIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [slashStart, setSlashStart] = useState(-1);
  const [previewData, setPreviewData] = useState<Record<string, any> | null>(null);
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState<number | null>(null);

  useEffect(() => {
    if (!ctx) return;
    setSentCount(null);
    fetch(`${API}/khachhang?limit=1`).then(r => r.json()).then(d => {
      const c = d.data?.[0];
      if (c) setPreviewData({
        ten_khach: c.ten || "Nguyễn Văn A",
        sdt: c.sdt || "0901234567",
        email: c.email || "khach@example.com",
        gioi_tinh: c.gioi_tinh || "Nam",
        quoc_tich: c.quoc_tich || "Việt Nam",
        dia_chi: c.dia_chi || "Hà Nội",
        tong_tien: fmtCurrency(Number(c.tong_chi_tieu) || 500000),
        so_don: String(c.so_don ?? 1),
      });
      else setPreviewData({ ten_khach: "Nguyễn Văn A", sdt: "0901234567", email: "khach@example.com", gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "Hà Nội", tong_tien: "500.000 đ", so_don: "2" });
    });
  }, [ctx]);

  const filteredFields = TEMPLATE_FIELDS.filter(f =>
    !dropdownFilter || f.key.includes(dropdownFilter) || f.label.toLowerCase().includes(dropdownFilter.toLowerCase())
  );

  const getCaretXY = (ta: HTMLTextAreaElement, pos: number) => {
    const mirror = document.createElement("div");
    const style = window.getComputedStyle(ta);
    ["font", "fontSize", "fontFamily", "fontWeight", "letterSpacing", "lineHeight", "padding", "border", "boxSizing", "width"].forEach(p => { (mirror.style as any)[p] = style.getPropertyValue(p); });
    mirror.style.position = "absolute"; mirror.style.top = "-9999px"; mirror.style.whiteSpace = "pre-wrap"; mirror.style.wordBreak = "break-word";
    const before = document.createTextNode(ta.value.substring(0, pos));
    const span = document.createElement("span");
    span.textContent = ta.value[pos] || ".";
    mirror.appendChild(before); mirror.appendChild(span);
    document.body.appendChild(mirror);
    const taRect = ta.getBoundingClientRect();
    const spanRect = span.getBoundingClientRect();
    document.body.removeChild(mirror);
    return { top: spanRect.top - taRect.top + ta.scrollTop + 20, left: Math.min(spanRect.left - taRect.left, ta.offsetWidth - 260) };
  };

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setBody(val);
    const pos = e.target.selectionStart;
    const before = val.substring(0, pos);
    const slashIdx = before.lastIndexOf("/");
    if (slashIdx !== -1 && !before.substring(slashIdx + 1).includes(" ") && !before.substring(slashIdx + 1).includes("\n")) {
      setSlashStart(slashIdx);
      setDropdownFilter(before.substring(slashIdx + 1));
      setDropdownIdx(0);
      setDropdownOpen(true);
      setDropdownPos(getCaretXY(e.target, slashIdx));
    } else { setDropdownOpen(false); setSlashStart(-1); }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!dropdownOpen) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setDropdownIdx(i => Math.min(i + 1, filteredFields.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setDropdownIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && filteredFields.length > 0) { e.preventDefault(); insertField(filteredFields[dropdownIdx].key); }
    else if (e.key === "Escape") setDropdownOpen(false);
  };

  const insertField = (key: string) => {
    if (!textareaRef.current) return;
    const curPos = textareaRef.current.selectionStart;
    const nb = body.substring(0, slashStart) + `{{${key}}}` + body.substring(curPos);
    setBody(nb);
    setDropdownOpen(false); setSlashStart(-1);
    const newPos = slashStart + key.length + 4;
    setTimeout(() => { textareaRef.current!.selectionStart = textareaRef.current!.selectionEnd = newPos; textareaRef.current!.focus(); }, 0);
  };

  const insertAtCursor = (key: string) => {
    if (!textareaRef.current) return;
    const pos = textareaRef.current.selectionStart;
    const nb = body.substring(0, pos) + `{{${key}}}` + body.substring(pos);
    setBody(nb);
    setTimeout(() => { textareaRef.current!.selectionStart = textareaRef.current!.selectionEnd = pos + key.length + 4; textareaRef.current!.focus(); }, 0);
  };

  const sendEmails = async () => {
    setSending(true);
    try {
      let customers: any[] = [];
      if (ctx?.mode === "segment" && ctx.segmentId) customers = await getSegCustomers(ctx.segmentId);
      else if (ctx?.mode === "single" && ctx.customer) customers = [ctx.customer];
      let count = 0;
      for (const c of customers) {
        const data = { ten_khach: c.ten, sdt: c.sdt || "", email: c.email || "", gioi_tinh: c.gioi_tinh || "", quoc_tich: c.quoc_tich || "", dia_chi: c.dia_chi || "", tong_tien: fmtCurrency(Number(c.tong_chi_tieu) || 0), so_don: String(c.so_don ?? 0) };
        console.info(`[Email] To: ${c.email} | ${renderTemplate(subject, data)} | ${renderTemplate(body, data)}`);
        count++;
      }
      setSentCount(count);
    } finally { setSending(false); }
  };

  if (!ctx) return null;
  return (
    <Modal open={!!ctx} onClose={onClose} title="Soạn email" wide>
      <div className="flex border-b dark:border-gray-700 px-6">
        {(["editor", "preview"] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`py-3 px-3 text-sm font-medium transition-colors ${activeTab === t ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            {t === "editor" ? "Soạn thảo" : "Xem trước"}
          </button>
        ))}
      </div>

      <div className="p-6 overflow-y-auto" style={{ maxHeight: "55vh" }}>
        {activeTab === "editor" ? (
          <div className="space-y-4">
            {ctx.mode === "segment" && (
              <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/10 rounded-lg text-xs text-blue-700 dark:text-blue-300">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                Gửi tới toàn bộ khách trong phân khúc: <span className="font-bold ml-1">{ctx.segmentName}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tiêu đề email</label>
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Tiêu đề..."
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Nội dung</label>
                <span className="text-xs text-gray-400">Gõ <kbd className="mx-0.5 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 font-mono text-gray-600 dark:text-gray-400">/</kbd> để chèn trường dữ liệu</span>
              </div>
              <div className="relative">
                <textarea ref={textareaRef} rows={10} value={body}
                  onChange={handleBodyChange} onKeyDown={handleKeyDown}
                  className="w-full px-3 py-2.5 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none font-mono leading-relaxed"
                  placeholder="Soạn nội dung email..." />
                {dropdownOpen && filteredFields.length > 0 && (
                  <div className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-2xl overflow-hidden w-64"
                    style={{ top: dropdownPos.top, left: Math.max(0, dropdownPos.left) }}>
                    <div className="px-3 py-2 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Chèn trường dữ liệu</p>
                    </div>
                    <div className="max-h-52 overflow-y-auto">
                      {(() => { let lastGroup = ""; return filteredFields.map((f, i) => {
                        const showGroup = f.group !== lastGroup; lastGroup = f.group;
                        return (<div key={f.key}>{showGroup && <p className="px-3 py-1.5 text-xs font-bold text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-700/40">{f.group}</p>}
                          <button onMouseDown={e => { e.preventDefault(); insertField(f.key); }}
                            className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${i === dropdownIdx ? "bg-primary/10 text-primary" : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>
                            <span>{f.label}</span>
                            <code className="text-xs text-gray-400 font-mono">{`{{${f.key}}}`}</code>
                          </button>
                        </div>);
                      }); })()}
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TEMPLATE_FIELDS.map(f => (
                  <button key={f.key} type="button" onMouseDown={e => { e.preventDefault(); insertAtCursor(f.key); }}
                    title={`Chèn ${f.label}`}
                    className="px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-mono">
                    {`{{${f.key}}}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/10 rounded-lg text-xs text-amber-700 dark:text-amber-300">
              <Eye className="w-3.5 h-3.5" /> Xem trước với dữ liệu khách hàng mẫu
            </div>
            {!previewData ? <div className="flex justify-center py-8"><Spinner /></div> : (
              <>
                <div className="border dark:border-gray-600 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 dark:bg-gray-700/60 px-4 py-3 border-b dark:border-gray-600">
                    <p className="text-xs text-gray-400 mb-0.5">Tiêu đề:</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{renderTemplate(subject, previewData)}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-gray-400 mb-2">Nội dung:</p>
                    <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                      {highlightVars(renderTemplate(body, previewData))}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border dark:border-gray-600 p-3">
                  <p className="text-xs font-semibold text-gray-400 mb-2">Dữ liệu mẫu được dùng:</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {Object.entries(previewData).map(([k, v]) => (
                      <span key={k} className="text-xs text-gray-500 dark:text-gray-400">
                        <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded font-mono">{`{{${k}}}`}</code>
                        {" → "}<span className="text-gray-700 dark:text-gray-300">{String(v)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-t dark:border-gray-700">
        <Btn variant="secondary" onClick={onClose}>Hủy</Btn>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setActiveTab("preview")}><Eye className="w-3 h-3" />Xem trước</Btn>
          {sentCount !== null ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 dark:bg-green-900/10 text-green-600 text-sm rounded-lg border border-green-200 dark:border-green-800">
              <CheckCircle className="w-4 h-4" /> Đã gửi {sentCount} email!
            </div>
          ) : (
            <Btn disabled={sending} onClick={sendEmails}>
              {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              {ctx.mode === "segment" ? "Gửi cho phân khúc" : "Gửi email"}
            </Btn>
          )}
        </div>
      </div>
    </Modal>
  );
}

// ===== KHACH HANG (CRM) =====
const AI_SUGGESTIONS: Record<string, string> = {
  new: "🎁 Giảm 10% cho đơn thuê đầu tiên",
  potential: "🏍️ Combo ưu đãi: thuê 2 xe giảm 15%",
  loyal: "⭐ Tích điểm đổi quà – nhân đôi điểm tháng này",
  vip: "👑 Ưu đãi riêng + chăm sóc đặc biệt 24/7",
};
function getAiSuggestion(seg: any): string {
  const name = (seg.ten || "").toLowerCase();
  if (name.includes("vip") || Number(seg.min_tong_tien) >= 10000000) return AI_SUGGESTIONS.vip;
  if (name.includes("trung") || name.includes("loyal") || Number(seg.min_so_lan_thue) >= 5) return AI_SUGGESTIONS.loyal;
  if (name.includes("ti") || Number(seg.min_so_lan_thue) >= 2) return AI_SUGGESTIONS.potential;
  return AI_SUGGESTIONS.new;
}
function fmtMaKH(id: number) { return "KH" + String(id).padStart(5, "0"); }
function fmtMaDon(id: number) { return "DH" + String(id).padStart(5, "0"); }
const SEG_COLORS = [
  "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
];

function KhachHangPanel() {
  const [tab, setTab] = useState<"customers" | "segments">("customers");

  // ── Customer list ──────────────────────────────────────────────────
  const [customers, setCustomers] = useState<any[]>([]);
  const [stats, setStats] = useState({ tong_khach: 0, khach_moi_thang: 0, tong_doanh_thu: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // ── Customer detail ────────────────────────────────────────────────
  const [detail, setDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<"info" | "orders">("info");
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ── Create customer ────────────────────────────────────────────────
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ ten: "", sdt: "", email: "", gioi_tinh: "", quoc_tich: "", dia_chi: "", ngay_tao: "" });
  const [creating, setCreating] = useState(false);

  // ── Segments ───────────────────────────────────────────────────────
  const [segments, setSegments] = useState<any[]>([]);
  const [segLoading, setSegLoading] = useState(true);
  const [showCreateSeg, setShowCreateSeg] = useState(false);
  const [createSegForm, setCreateSegForm] = useState({ ten: "", mo_ta: "", min_so_lan_thue: "", min_tong_tien: "" });
  const [creatingSeg, setCreatingSeg] = useState(false);
  const [segPopup, setSegPopup] = useState<any>(null);
  const [segCustomers, setSegCustomers] = useState<any[]>([]);
  const [segCustLoading, setSegCustLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [aiVisible, setAiVisible] = useState<Record<number, boolean>>({});

  // ── Messaging ─────────────────────────────────────────────────────
  const [msgTarget, setMsgTarget] = useState<{ ten: string; sdt: string | null; email: string | null } | null>(null);
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);

  // ── Email template ────────────────────────────────────────────────
  const [emailCtx, setEmailCtx] = useState<EmailCtx | null>(null);

  const loadCustomers = useCallback(async () => {
    setListLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      const r = await fetch(`${API}/khachhang?${params}`);
      const d = await r.json();
      setCustomers(d.data || []);
      setTotalPages(d.total_pages || 1);
      setTotal(d.total || 0);
      if (d.stats) setStats(d.stats);
    } finally { setListLoading(false); }
  }, [page, search]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  const loadSegments = useCallback(async () => {
    setSegLoading(true);
    try {
      const r = await fetch(`${API}/khachhang/phankhuc/list`);
      const d = await r.json();
      setSegments(d.data || []);
    } finally { setSegLoading(false); }
  }, []);

  useEffect(() => { if (tab === "segments") loadSegments(); }, [tab, loadSegments]);

  const openDetail = async (id: number) => {
    setDetail(null); setDetailLoading(true); setDetailTab("info"); setEditing(false); setConfirmDelete(false);
    try {
      const r = await fetch(`${API}/khachhang/${id}`);
      const d = await r.json();
      setDetail(d); setEditForm(d);
    } finally { setDetailLoading(false); }
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await fetch(`${API}/khachhang/${detail.id_khach}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ten: editForm.ten, sdt: editForm.sdt, email: editForm.email, gioi_tinh: editForm.gioi_tinh, quoc_tich: editForm.quoc_tich, dia_chi: editForm.dia_chi }),
      });
      setEditing(false); openDetail(detail.id_khach); loadCustomers();
    } finally { setSaving(false); }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await fetch(`${API}/khachhang/${detail.id_khach}`, { method: "DELETE" });
      setDetail(null); loadCustomers();
    } finally { setDeleting(false); setConfirmDelete(false); }
  };

  const createCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.ten.trim()) return;
    setCreating(true);
    try {
      await fetch(`${API}/khachhang`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(createForm) });
      setShowCreate(false); setCreateForm({ ten: "", sdt: "", email: "", gioi_tinh: "", quoc_tich: "", dia_chi: "", ngay_tao: "" });
      loadCustomers();
    } finally { setCreating(false); }
  };

  const createSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createSegForm.ten.trim()) return;
    setCreatingSeg(true);
    try {
      await fetch(`${API}/khachhang/phankhuc/create`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(createSegForm) });
      setShowCreateSeg(false); setCreateSegForm({ ten: "", mo_ta: "", min_so_lan_thue: "", min_tong_tien: "" });
      loadSegments();
    } finally { setCreatingSeg(false); }
  };

  const runSegmentation = async () => {
    setRunning(true);
    try {
      await fetch(`${API}/khachhang/phankhuc/run`, { method: "POST" });
      loadSegments(); loadCustomers();
    } finally { setRunning(false); }
  };

  const openSegPopup = async (seg: any) => {
    setSegPopup(seg); setSegCustLoading(true); setSegCustomers([]);
    try {
      const r = await fetch(`${API}/khachhang/phankhuc/${seg.id_phankhuc}/khach`);
      const d = await r.json();
      setSegCustomers(d.data || []);
    } finally { setSegCustLoading(false); }
  };

  const getSegCustomers = async (segmentId: number): Promise<any[]> => {
    const r = await fetch(`${API}/khachhang/phankhuc/${segmentId}/khach`);
    const d = await r.json();
    return d.data || [];
  };

  const sendMessage = async () => {
    if (!msgText.trim() || !msgTarget) return;
    setSending(true);
    try {
      await fetch(`${API}/tinnhan`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noi_dung: msgText.replace("{{ten}}", msgTarget.ten) }),
      });
      setMsgTarget(null); setMsgText("");
    } finally { setSending(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Khách Hàng</h2>
        <Btn onClick={() => setShowCreate(true)}><UserPlus className="w-3.5 h-3.5" /> Thêm khách hàng</Btn>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Tổng khách hàng" value={stats.tong_khach.toLocaleString("vi-VN")} icon={Users} color="bg-blue-500" />
        <StatCard title="Khách mới tháng này" value={stats.khach_moi_thang.toLocaleString("vi-VN")} icon={TrendingUp} color="bg-green-500" />
        <StatCard title="Tổng doanh thu" value={fmtCurrency(stats.tong_doanh_thu)} icon={DollarSign} color="bg-primary" />
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="flex border-b border-gray-100 dark:border-gray-700">
          {[["customers", Users, "Thông tin khách hàng"], ["segments", Tag, "Phân khúc khách hàng"]] .map(([id, Icon, label]) => (
            <button key={id as string} onClick={() => setTab(id as any)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors ${tab === id ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
              {/* @ts-ignore */}
              <Icon className="w-4 h-4" />{label as string}
            </button>
          ))}
        </div>

        {/* ── CUSTOMER LIST TAB ── */}
        {tab === "customers" && (
          <div>
            <div className="p-4 border-b border-gray-100 dark:border-gray-700">
              <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1); }} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input type="text" placeholder="Tìm theo tên, SĐT, email..." value={searchInput}
                    onChange={e => setSearchInput(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <Btn><Search className="w-3 h-3" />Tìm</Btn>
                {search && <Btn variant="ghost" onClick={() => { setSearch(""); setSearchInput(""); setPage(1); }}><X className="w-3 h-3" />Xóa lọc</Btn>}
              </form>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-700">
                    {["STT","Ngày tạo","Mã KH","Tên khách hàng","SĐT","Email","Giới tính","Quốc tịch","Địa chỉ","Số đơn","Tổng chi tiêu"].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {listLoading ? [...Array(5)].map((_, i) => (
                    <tr key={i}>{[...Array(11)].map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
                  )) : customers.length === 0 ? (
                    <tr><td colSpan={11} className="py-14 text-center text-gray-400 text-sm">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      {search ? "Không tìm thấy khách hàng" : "Chưa có khách hàng nào"}
                    </td></tr>
                  ) : customers.map((c, i) => (
                    <tr key={c.id_khach} onClick={() => openDetail(c.id_khach)}
                      className="bg-white dark:bg-gray-800 hover:bg-primary/5 dark:hover:bg-primary/5 cursor-pointer transition-colors group">
                      <td className="px-4 py-3 text-gray-400 text-xs">{(page - 1) * 20 + i + 1}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{c.ngay_tao ? new Date(c.ngay_tao).toLocaleDateString("vi-VN") : "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-primary font-semibold">{fmtMaKH(c.id_khach)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                            {c.ten?.charAt(0)?.toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white group-hover:text-primary transition-colors whitespace-nowrap">{c.ten}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">{c.sdt || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.email || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.gioi_tinh || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.quoc_tich || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-[120px] truncate">{c.dia_chi || "—"}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white text-center">{c.so_don}</td>
                      <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">{fmtCurrency(c.tong_chi_tieu || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-700">
                <span className="text-xs text-gray-500">{total} khách hàng</span>
                <div className="flex items-center gap-2">
                  <Btn variant="ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="w-3.5 h-3.5" /></Btn>
                  <span className="text-xs text-gray-600 dark:text-gray-300">Trang {page} / {totalPages}</span>
                  <Btn variant="ghost" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="w-3.5 h-3.5" /></Btn>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── SEGMENT TAB ── */}
        {tab === "segments" && (
          <div className="p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Tự động gán phân khúc theo số đơn và chi tiêu</p>
              </div>
              <div className="flex gap-2">
                <Btn variant="secondary" onClick={() => setShowCreateSeg(true)}><Plus className="w-3.5 h-3.5" /> Thêm phân khúc</Btn>
                <Btn onClick={runSegmentation} disabled={running}>
                  {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  Phân khúc khách hàng
                </Btn>
              </div>
            </div>
            {segLoading ? <Spinner /> : segments.length === 0 ? (
              <div className="text-center py-14 text-gray-400 text-sm">
                <Tag className="w-8 h-8 mx-auto mb-2 opacity-20" />
                Chưa có phân khúc. Bấm "Thêm phân khúc" để tạo mới.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {segments.map((seg, idx) => (
                  <div key={seg.id_phankhuc} className="rounded-xl border border-gray-100 dark:border-gray-700 p-4 hover:border-primary/30 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${SEG_COLORS[idx % SEG_COLORS.length]}`}>{seg.ten}</span>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{seg.so_khach}</p>
                        <p className="text-xs text-gray-400">khách hàng</p>
                      </div>
                    </div>
                    {seg.mo_ta && <p className="text-xs text-gray-400 mb-2">{seg.mo_ta}</p>}
                    <div className="space-y-1 mb-3">
                      {seg.min_so_lan_thue != null && (
                        <p className="text-xs text-gray-500 flex items-center gap-1.5"><ClipboardList className="w-3 h-3" />Số đơn tối thiểu: <span className="font-semibold text-gray-700 dark:text-gray-300">{seg.min_so_lan_thue}</span></p>
                      )}
                      {seg.min_tong_tien != null && (
                        <p className="text-xs text-gray-500 flex items-center gap-1.5"><DollarSign className="w-3 h-3" />Chi tiêu tối thiểu: <span className="font-semibold text-gray-700 dark:text-gray-300">{fmtCurrency(Number(seg.min_tong_tien))}</span></p>
                      )}
                    </div>
                    {/* AI Suggestion */}
                    {aiVisible[seg.id_phankhuc] ? (
                      <div className="mb-3 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Gợi ý AI</p>
                        <p className="text-xs text-amber-800 dark:text-amber-300">{getAiSuggestion(seg)}</p>
                      </div>
                    ) : null}
                    <div className="flex gap-2">
                      <button onClick={() => openSegPopup(seg)}
                        className="flex-1 py-1.5 text-xs font-medium border border-gray-200 dark:border-gray-600 rounded-lg hover:border-primary/40 hover:text-primary transition-colors">
                        Xem khách →
                      </button>
                      <button
                        onClick={() => setEmailCtx({ mode: "segment", segmentId: seg.id_phankhuc, segmentName: seg.ten })}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-blue-200 dark:border-blue-700 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                        <Mail className="w-3 h-3" /> Gửi email
                      </button>
                      <button onClick={() => setAiVisible(v => ({ ...v, [seg.id_phankhuc]: !v[seg.id_phankhuc] }))}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors">
                        <Sparkles className="w-3 h-3" /> Gợi ý AI
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── CUSTOMER DETAIL MODAL ── */}
      <Modal open={!!detail || detailLoading} onClose={() => { setDetail(null); setEditing(false); setConfirmDelete(false); }} title="" wide>
        {detailLoading ? <div className="flex justify-center py-12"><Spinner /></div> : detail && (
          <div>
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">{detail.ten?.charAt(0)?.toUpperCase()}</div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{detail.ten}</p>
                  <p className="text-xs text-gray-400">{fmtMaKH(detail.id_khach)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!editing ? (
                  <>
                    <Btn variant="secondary" onClick={() => { setEditing(true); setEditForm(detail); }}><Pencil className="w-3 h-3" /> Sửa</Btn>
                    {confirmDelete
                      ? <><Btn variant="danger" disabled={deleting} onClick={doDelete}>{deleting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Xác nhận xóa</Btn><Btn variant="ghost" onClick={() => setConfirmDelete(false)}>Hủy</Btn></>
                      : <Btn variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 className="w-3 h-3" /> Xóa</Btn>}
                  </>
                ) : (
                  <>
                    <Btn disabled={saving} onClick={saveEdit}>{saving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />} Lưu</Btn>
                    <Btn variant="ghost" onClick={() => setEditing(false)}>Hủy</Btn>
                  </>
                )}
                <button onClick={() => { setMsgTarget({ ten: detail.ten, sdt: detail.sdt, email: detail.email }); setMsgText(`Chào ${detail.ten}, chúng tôi có ưu đãi dành riêng cho bạn...`); }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-blue-200 dark:border-blue-800 text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <Send className="w-3 h-3" /> Nhắn tin
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b dark:border-gray-700 px-6">
              {(["info","orders"] as const).map(t => (
                <button key={t} onClick={() => setDetailTab(t)}
                  className={`py-3 px-3 text-sm font-medium transition-colors ${detailTab === t ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
                  {t === "info" ? "Thông tin" : "Đơn thuê"}
                </button>
              ))}
            </div>

            <div className="p-6 overflow-y-auto max-h-[55vh]">
              {detailTab === "info" ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-primary/5 dark:bg-primary/10 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-primary">{detail.so_don ?? 0}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Tổng đơn thuê</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/10 rounded-xl p-4 text-center">
                      <p className="text-xl font-bold text-green-600">{fmtCurrency(detail.tong_chi_tieu ?? 0)}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Tổng chi tiêu</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Họ tên", key: "ten", required: true },
                      { label: "Số điện thoại", key: "sdt" },
                      { label: "Email", key: "email" },
                      { label: "Giới tính", key: "gioi_tinh", select: ["Nam", "Nữ", "Khác"] },
                      { label: "Quốc tịch", key: "quoc_tich" },
                    ].map(({ label, key, required, select }) => (
                      <div key={key}>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
                        {editing ? (
                          select ? (
                            <select value={editForm[key] || ""} onChange={e => setEditForm((f: any) => ({ ...f, [key]: e.target.value || null }))}
                              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30">
                              <option value="">— Chọn —</option>{select.map(o => <option key={o}>{o}</option>)}
                            </select>
                          ) : <input type="text" value={editForm[key] || ""} onChange={e => setEditForm((f: any) => ({ ...f, [key]: e.target.value || null }))}
                              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
                        ) : <p className="text-sm text-gray-800 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg">{(detail as any)[key] || "—"}</p>}
                      </div>
                    ))}
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Ngày tạo</label>
                      <p className="text-sm text-gray-800 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg">{detail.ngay_tao ? new Date(detail.ngay_tao).toLocaleDateString("vi-VN") : "—"}</p>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</label>
                      {editing
                        ? <textarea rows={2} value={editForm.dia_chi || ""} onChange={e => setEditForm((f: any) => ({ ...f, dia_chi: e.target.value || null }))}
                            className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
                        : <p className="text-sm text-gray-800 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg">{detail.dia_chi || "—"}</p>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {(!detail.don_thue || detail.don_thue.length === 0) ? (
                    <div className="text-center py-10 text-gray-400 text-sm">
                      <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-20" />Khách hàng chưa có đơn thuê
                    </div>
                  ) : detail.don_thue.map((order: any) => (
                    <div key={order.id_don} className="rounded-xl border border-gray-100 dark:border-gray-700 p-4 hover:border-primary/30 transition-colors cursor-pointer group"
                      onClick={() => window.open(`/admin/don-thue/${order.id_don}`, "_blank")}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-sm text-gray-900 dark:text-white group-hover:text-primary transition-colors">{fmtMaDon(order.id_don)}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{order.ngay_tao ? new Date(order.ngay_tao).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</p>
                        </div>
                        <Badge status={order.trang_thai || ""} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-sm">
                          <span className="text-gray-500 text-xs">Tổng tiền: </span>
                          <span className="font-semibold text-primary">{fmtCurrency(Number(order.tong_tien_du_kien || 0))}</span>
                        </div>
                        <div className="text-sm">
                          <span className="text-gray-500 text-xs">Đã thanh toán: </span>
                          <span className="font-semibold text-green-600">{fmtCurrency(order.da_thanh_toan || 0)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ── CREATE CUSTOMER MODAL ── */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Thêm khách hàng mới">
        <form onSubmit={createCustomer} className="p-6 space-y-4">
          {[
            { label: "Họ tên khách hàng *", key: "ten", type: "text", required: true },
            { label: "Số điện thoại", key: "sdt" },
            { label: "Email", key: "email", type: "email" },
          ].map(({ label, key, type = "text", required }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
              <input type={type} required={required} value={(createForm as any)[key]}
                onChange={e => setCreateForm((f: any) => ({ ...f, [key]: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Giới tính</label>
              <select value={createForm.gioi_tinh} onChange={e => setCreateForm(f => ({ ...f, gioi_tinh: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30">
                <option value="">— Chọn —</option><option>Nam</option><option>Nữ</option><option>Khác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Quốc tịch</label>
              <input type="text" value={createForm.quoc_tich} onChange={e => setCreateForm(f => ({ ...f, quoc_tich: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</label>
            <input type="text" value={createForm.dia_chi} onChange={e => setCreateForm(f => ({ ...f, dia_chi: e.target.value }))}
              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Ngày tạo (tùy chọn)</label>
            <input type="date" value={createForm.ngay_tao} onChange={e => setCreateForm(f => ({ ...f, ngay_tao: e.target.value }))}
              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setShowCreate(false)} className="flex-1 justify-center">Hủy</Btn>
            <button type="submit" disabled={creating}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {creating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}Thêm khách hàng
            </button>
          </div>
        </form>
      </Modal>

      {/* ── CREATE SEGMENT MODAL ── */}
      <Modal open={showCreateSeg} onClose={() => setShowCreateSeg(false)} title="Thêm phân khúc mới">
        <form onSubmit={createSegment} className="p-6 space-y-4">
          {[{ label: "Tên phân khúc *", key: "ten", required: true }, { label: "Mô tả", key: "mo_ta" }].map(({ label, key, required }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
              <input type="text" required={required} value={(createSegForm as any)[key]} onChange={e => setCreateSegForm((f: any) => ({ ...f, [key]: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            {[{ label: "Số lần thuê tối thiểu", key: "min_so_lan_thue" }, { label: "Chi tiêu tối thiểu (VND)", key: "min_tong_tien" }].map(({ label, key }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
                <input type="number" min={0} value={(createSegForm as any)[key]} onChange={e => setCreateSegForm((f: any) => ({ ...f, [key]: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setShowCreateSeg(false)} className="flex-1 justify-center">Hủy</Btn>
            <button type="submit" disabled={creatingSeg}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {creatingSeg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}Thêm phân khúc
            </button>
          </div>
        </form>
      </Modal>

      {/* ── SEGMENT CUSTOMERS POPUP ── */}
      <Modal open={!!segPopup} onClose={() => setSegPopup(null)} title={segPopup ? `Khách hàng — ${segPopup.ten}` : ""} wide>
        {segPopup && !segCustLoading && segCustomers.length > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
            <span className="text-xs text-gray-500">{segCustomers.length} khách trong phân khúc</span>
            <button
              onClick={() => { setSegPopup(null); setEmailCtx({ mode: "segment", segmentId: segPopup.id_phankhuc, segmentName: segPopup.ten }); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Mail className="w-3.5 h-3.5" /> Gửi email cho tất cả
            </button>
          </div>
        )}
        <div className="p-4 max-h-[55vh] overflow-y-auto">
          {segCustLoading ? <div className="flex justify-center py-8"><Spinner /></div>
            : segCustomers.length === 0 ? <p className="text-center py-8 text-sm text-gray-400">Chưa có khách trong phân khúc này</p>
            : <div className="space-y-3">
                {segCustomers.map((c: any) => (
                  <div key={c.id_khach} className="flex items-center gap-4 p-3.5 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-primary/30 hover:bg-primary/5 transition-colors group">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                      {c.ten?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900 dark:text-white group-hover:text-primary transition-colors truncate">{c.ten}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-400">{fmtMaKH(c.id_khach)}</span>
                        {c.sdt && <span className="text-xs text-gray-400">· {c.sdt}</span>}
                        {segPopup && <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${SEG_COLORS[segments.indexOf(segPopup) % SEG_COLORS.length]}`}>{segPopup.ten}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      {c.sdt && (
                        <a href={`tel:${c.sdt}`}
                          className="p-1.5 rounded-lg border border-green-200 dark:border-green-800 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                          onClick={e => e.stopPropagation()} title="Gọi điện">
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => { setMsgTarget({ ten: c.ten, sdt: c.sdt, email: c.email }); setMsgText(`Chào ${c.ten}, chúng tôi có ưu đãi dành riêng cho bạn...`); setSegPopup(null); }}
                        className="p-1.5 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Nhắn tin">
                        <Send className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => { setSegPopup(null); setEmailCtx({ mode: "single", customer: c }); }}
                        className="p-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors" title="Gửi email">
                        <Mail className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { setSegPopup(null); openDetail(c.id_khach); }}
                        className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors" title="Xem chi tiết">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>}
        </div>
      </Modal>

      {/* ── MESSAGING MODAL ── */}
      <Modal open={!!msgTarget} onClose={() => setMsgTarget(null)} title={msgTarget ? `Nhắn tin cho ${msgTarget.ten}` : ""}>
        <div className="p-6 space-y-4">
          <div className="flex gap-3">
            {msgTarget?.sdt && <a href={`tel:${msgTarget.sdt}`} className="flex items-center gap-1.5 px-3 py-2 text-xs border border-green-200 dark:border-green-800 text-green-600 rounded-lg hover:bg-green-50 transition-colors"><Phone className="w-3.5 h-3.5" />{msgTarget.sdt}</a>}
            {msgTarget?.email && <a href={`mailto:${msgTarget.email}`} className="flex items-center gap-1.5 px-3 py-2 text-xs border border-blue-200 dark:border-blue-800 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"><Mail className="w-3.5 h-3.5" />{msgTarget.email}</a>}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nội dung tin nhắn</label>
            <textarea rows={5} value={msgText} onChange={e => setMsgText(e.target.value)}
              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
          </div>
          <div className="flex gap-3">
            <Btn variant="secondary" onClick={() => setMsgTarget(null)} className="flex-1 justify-center">Hủy</Btn>
            <Btn disabled={sending || !msgText.trim()} onClick={sendMessage} className="flex-1 justify-center">
              {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}Gửi
            </Btn>
          </div>
        </div>
      </Modal>

      {/* ── EMAIL TEMPLATE MODAL ── */}
      <EmailTemplateModal ctx={emailCtx} onClose={() => setEmailCtx(null)} getSegCustomers={getSegCustomers} />
    </div>
  );
}

// ===== GIAY TO =====
function GiayToPanel() {
  const [filterGT, setFilterGT] = useState("");
  const [pageGT, setPageGT] = useState(1);
  const gtUrl = `${API}/giayto?limit=20&page=${pageGT}${filterGT ? `&trang_thai=${filterGT}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(gtUrl, [pageGT, filterGT]);

  const handleAction = async (id: number, trang_thai: string) => {
    await fetch(`${API}/giayto/${id}/trang-thai`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trang_thai }),
    });
    refresh();
  };

  const GT_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "cho_duyet", label: "Chờ duyệt" },
    { value: "hop_le", label: "Hợp lệ" },
    { value: "khong_hop_le", label: "Không hợp lệ" },
  ];

  return (
    <div>
      <SectionHeader title="Duyệt Giấy Tờ" action={<Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>} />
      <FilterPills value={filterGT} onChange={v => { setFilterGT(v); setPageGT(1); }} options={GT_FILTERS} />
      {loading ? <Spinner /> : (
        <>
          <Table
            cols={["#", "Người lái", "Loại giấy tờ", "Trạng thái", "File", "Thao tác"]}
            rows={(data?.data || []).map((g: any) => [
              g.id_giayto,
              g.ten_nguoilai || "—",
              g.loai_giay_to || "—",
              <Badge status={g.trang_thai} />,
              (g.file_anh || g.duong_dan) ? (
                <a href={g.file_anh || g.duong_dan} target="_blank" rel="noreferrer" className="text-primary text-xs underline">Xem file</a>
              ) : "—",
              <div className="flex gap-1">
                {g.trang_thai === "cho_duyet" && <>
                  <Btn size="sm" onClick={() => handleAction(g.id_giayto, "hop_le")}><Check className="w-3 h-3" />Duyệt</Btn>
                  <Btn size="sm" variant="danger" onClick={() => handleAction(g.id_giayto, "khong_hop_le")}><X className="w-3 h-3" />Từ chối</Btn>
                </>}
              </div>,
            ])}
          />
          <Pagination page={pageGT} totalPages={Math.ceil((data?.total || 0) / 20) || 1} onPage={setPageGT} />
          <p className="text-xs text-gray-400 mt-2">Tổng: {data?.total || 0} giấy tờ</p>
        </>
      )}
    </div>
  );
}

// ===== SHARED DOC CONFIG COMPONENTS =====

interface DocToggleSet {
  cua_hang: boolean; ngay_giao: boolean; so_dien_thoai: boolean; ghi_chu_don_hang: boolean;
  ten_khach_hang: boolean; dia_chi: boolean; ngay_thue: boolean;
}
interface GlobalDocConfig {
  ten: string; toggles: DocToggleSet;
  chinh_sach: string; huong_dan: string; loi_cam_on: string;
}
const DEFAULT_HOADON_CFG: GlobalDocConfig = {
  ten: "Hóa Đơn Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  chinh_sach: "<p>1. Khách hàng cần xuất trình CCCD/CMND hợp lệ khi nhận xe.</p><p>2. Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ.</p><p>3. Khách hàng chịu trách nhiệm toàn bộ thiệt hại trong thời gian thuê.</p>",
  huong_dan: "<p>1. Đặt xe ít nhất 2 giờ trước thời gian nhận.</p><p>2. Mang theo CCCD/CMND khi đến nhận xe.</p><p>3. Kiểm tra xe trước khi nhận để tránh tranh chấp.</p>",
  loi_cam_on: "<p>Cảm ơn quý khách đã tin tưởng sử dụng dịch vụ MotoRent. Hẹn gặp lại!</p>",
};
const DEFAULT_HOPDONG_CFG: GlobalDocConfig = {
  ten: "Hợp Đồng Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  chinh_sach: "<p>Điều 1: Bên A đồng ý cho bên B thuê xe theo thông tin trên hợp đồng.</p><p>Điều 2: Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p><p>Điều 3: Mọi tranh chấp được giải quyết theo quy định pháp luật Việt Nam.</p>",
  huong_dan: "<p>1. Hợp đồng có hiệu lực từ ngày ký.</p><p>2. Mọi thay đổi phải được hai bên đồng ý bằng văn bản.</p>",
  loi_cam_on: "<p>Hợp đồng này được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau.</p>",
};
const GLOBAL_HOADON_KEY = "global-hoadon-config";
const GLOBAL_HOPDONG_KEY = "global-hopdong-config";
const LEFT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "cua_hang", label: "Cửa hàng" }, { key: "ngay_giao", label: "Ngày giao" },
  { key: "so_dien_thoai", label: "Số điện thoại" }, { key: "ghi_chu_don_hang", label: "Ghi chú đơn hàng" },
];
const RIGHT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "ten_khach_hang", label: "Tên khách hàng" },
  { key: "dia_chi", label: "Địa chỉ" }, { key: "ngay_thue", label: "Ngày thuê" },
];

function AdminToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <div onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full transition-colors relative flex-shrink-0 cursor-pointer ${checked ? "bg-primary" : "bg-gray-300 dark:bg-gray-600"}`}>
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-4" : "translate-x-0"}`} />
      </div>
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    </label>
  );
}

function AdminRichEditor({ value, onChange, editorKey }: { value: string; onChange: (v: string) => void; editorKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  useEffect(() => {
    if (ref.current && !initialized.current) { ref.current.innerHTML = value; initialized.current = true; }
  }, []);
  const exec = (cmd: string) => {
    document.execCommand(cmd, false, undefined);
    if (ref.current) onChange(ref.current.innerHTML);
    ref.current?.focus();
  };
  const ToolBtn = ({ cmd, children }: { cmd: string; children: React.ReactNode }) => (
    <button type="button" onMouseDown={e => { e.preventDefault(); exec(cmd); }}
      className="px-2 py-1 rounded text-xs font-medium hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400 transition-colors">
      {children}
    </button>
  );
  return (
    <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-gray-50 dark:bg-gray-700/60 border-b border-gray-200 dark:border-gray-600">
        <ToolBtn cmd="bold"><strong>B</strong></ToolBtn>
        <ToolBtn cmd="italic"><em>I</em></ToolBtn>
        <ToolBtn cmd="underline"><u>U</u></ToolBtn>
        <div className="w-px h-3.5 bg-gray-300 dark:bg-gray-500 mx-1" />
        <ToolBtn cmd="insertUnorderedList">• List</ToolBtn>
        <ToolBtn cmd="insertOrderedList">1. List</ToolBtn>
        <ToolBtn cmd="removeFormat">Xóa định dạng</ToolBtn>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning
        onInput={() => ref.current && onChange(ref.current.innerHTML)}
        onBlur={() => ref.current && onChange(ref.current.innerHTML)}
        className="min-h-[90px] p-3 text-sm outline-none bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 leading-relaxed [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4"
      />
    </div>
  );
}

function GlobalDocConfigTab({ storageKey, defaultConfig, docLabel }: { storageKey: string; defaultConfig: GlobalDocConfig; docLabel: string }) {
  const [config, setConfig] = useState<GlobalDocConfig>(() => {
    try { const s = localStorage.getItem(storageKey); return s ? JSON.parse(s) : defaultConfig; } catch { return defaultConfig; }
  });
  const [showPreview, setShowPreview] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const setToggle = (key: keyof DocToggleSet, val: boolean) =>
    setConfig(c => ({ ...c, toggles: { ...c.toggles, [key]: val } }));

  const handleSave = () => {
    localStorage.setItem(storageKey, JSON.stringify(config));
    setSavedMsg(true); setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Tên {docLabel}</label>
        <input type="text" value={config.ten} onChange={e => setConfig(c => ({ ...c, ten: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 font-medium"
          placeholder={`Nhập tên ${docLabel.toLowerCase()}...`} />
      </div>

      <div>
        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Hiển thị thông tin</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="space-y-3">
            {LEFT_DOC_TOGGLES.map(t => <AdminToggle key={t.key} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} label={t.label} />)}
          </div>
          <div className="space-y-3">
            {RIGHT_DOC_TOGGLES.map(t => <AdminToggle key={t.key} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} label={t.label} />)}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Chính sách</label>
          <AdminRichEditor editorKey={`${storageKey}-cs`} value={config.chinh_sach} onChange={v => setConfig(c => ({ ...c, chinh_sach: v }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Hướng dẫn</label>
          <AdminRichEditor editorKey={`${storageKey}-hd`} value={config.huong_dan} onChange={v => setConfig(c => ({ ...c, huong_dan: v }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Lời cảm ơn</label>
          <AdminRichEditor editorKey={`${storageKey}-lco`} value={config.loi_cam_on} onChange={v => setConfig(c => ({ ...c, loi_cam_on: v }))} />
        </div>
      </div>

      <div className="flex items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
        <Btn variant="secondary" onClick={() => setConfig(defaultConfig)}><RotateCcw className="w-3 h-3" />Đặt lại mặc định</Btn>
        <Btn variant="ghost" onClick={() => setShowPreview(true)}><Eye className="w-3 h-3" />Xem trước</Btn>
        <Btn className="ml-auto" onClick={handleSave}>
          {savedMsg ? <><Check className="w-3 h-3" />Đã lưu!</> : <><Save className="w-3 h-3" />Lưu cài đặt</>}
        </Btn>
      </div>

      <Modal open={showPreview} onClose={() => setShowPreview(false)} title={`${config.ten} — Xem trước`} wide>
        <div className="text-sm text-gray-800 leading-relaxed">
          <div className="text-center mb-6">
            <div className="text-lg font-bold uppercase tracking-wide">{config.ten}</div>
            <div className="text-xs text-gray-400 mt-1">Ngày: {new Date().toLocaleDateString("vi-VN")}</div>
          </div>
          <div className="grid grid-cols-2 gap-6 mb-5 text-xs bg-gray-50 p-4 rounded-lg">
            <div className="space-y-1.5">
              {config.toggles.cua_hang && <div><span className="font-semibold">Cửa hàng:</span> MotoRent</div>}
              {config.toggles.ngay_giao && <div><span className="font-semibold">Ngày giao:</span> {new Date().toLocaleDateString("vi-VN")}</div>}
              {config.toggles.so_dien_thoai && <div><span className="font-semibold">SĐT:</span> 0900 000 000</div>}
              {config.toggles.ghi_chu_don_hang && <div><span className="font-semibold">Ghi chú:</span> —</div>}
            </div>
            <div className="space-y-1.5">
              {config.toggles.ten_khach_hang && <div><span className="font-semibold">Khách hàng:</span> Nguyễn Văn A</div>}
              {config.toggles.dia_chi && <div><span className="font-semibold">Địa chỉ:</span> 123 Nguyễn Huệ, TP.HCM</div>}
              {config.toggles.ngay_thue && <div><span className="font-semibold">Ngày thuê:</span> 27/03/2026 → 30/03/2026</div>}
            </div>
          </div>
          {config.chinh_sach && <div className="mb-4"><div className="text-xs font-semibold uppercase text-gray-400 mb-2">Chính sách</div><div dangerouslySetInnerHTML={{ __html: config.chinh_sach }} className="[&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4" /></div>}
          {config.huong_dan && <div className="mb-4"><div className="text-xs font-semibold uppercase text-gray-400 mb-2">Hướng dẫn</div><div dangerouslySetInnerHTML={{ __html: config.huong_dan }} className="[&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4" /></div>}
          {config.loi_cam_on && <div className="pt-4 border-t border-gray-100 text-center text-gray-500 text-sm"><div dangerouslySetInnerHTML={{ __html: config.loi_cam_on }} /></div>}
        </div>
      </Modal>
    </div>
  );
}

// ===== HOP DONG =====
function HopDongDetailModal({ hd, onClose, onRefresh }: { hd: any; onClose: () => void; onRefresh: () => void }) {
  const [detailTab, setDetailTab] = useState<"hoadon" | "checklist">("hoadon");
  const [detail, setDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [selectedHD, setSelectedHD] = useState<any>(null);
  const [payMethod, setPayMethod] = useState("offline");
  const [paying, setPaying] = useState(false);

  const [missing, setMissing] = useState<Record<number, boolean>>({});
  const [damaged, setDamaged] = useState<Record<number, boolean>>({});
  const [missingCost, setMissingCost] = useState<Record<number, string>>({});
  const [damagedCost, setDamagedCost] = useState<Record<number, string>>({});
  const [xeCost, setXeCost] = useState("");
  const [treHan, setTreHan] = useState("");
  const [giaHan, setGiaHan] = useState("");
  const [calcResult, setCalcResult] = useState<any>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const loadDetail = async () => {
    setLoadingDetail(true);
    try {
      const d = await authFetch(`${API}/hopdong/${hd.id_hopdong}`).then(r => r.json());
      setDetail(d);
    } finally { setLoadingDetail(false); }
  };

  useEffect(() => { loadDetail(); }, [hd.id_hopdong]);

  const handlePay = async () => {
    if (!selectedHD) return;
    setPaying(true);
    try {
      await authFetch(`${API}/hoadon/${selectedHD.id_hoadon}/thanh-toan`, "POST", { loai_thanh_toan: payMethod });
      await loadDetail();
      setSelectedHD(null);
      onRefresh();
    } finally { setPaying(false); }
  };

  const handleTinhTien = async () => {
    setCalcLoading(true);
    try {
      const pku = detail?.phu_kien || [];
      const phu_kien_thieu = pku
        .filter((p: any) => missing[p.id_phukien])
        .map((p: any) => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(missingCost[p.id_phukien] || 0) }));
      const phu_kien_hu = pku
        .filter((p: any) => damaged[p.id_phukien])
        .map((p: any) => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(damagedCost[p.id_phukien] || 0) }));
      const res = await authFetch(`${API}/hopdong/${hd.id_hopdong}/tinh-tien`, "POST", {
        phu_kien_thieu, phu_kien_hu,
        thiet_hai_xe: Number(xeCost || 0),
        phi_tre_han: Number(treHan || 0),
        phi_gia_han: Number(giaHan || 0),
        loai_thanh_toan: "offline",
      });
      setCalcResult(res);
      await loadDetail();
      onRefresh();
    } finally { setCalcLoading(false); }
  };

  const DETAIL_TABS = [
    { id: "hoadon" as const, label: "Hóa đơn" },
    { id: "checklist" as const, label: "Checklist trả xe" },
  ];

  const fmtV = (n: number) => n.toLocaleString("vi-VN") + "đ";
  const loaiLabel: Record<string, string> = { tien_coc: "Tiền cọc", thanh_toan: "Thanh toán thêm", hoan_tien: "Hoàn tiền" };

  return (
    <Modal open onClose={onClose} title={`Hợp đồng ${hd.ma_hopdong || `#${hd.id_hopdong}`}`}>
      {loadingDetail ? <Spinner /> : (
        <div className="space-y-4 min-w-[600px] max-w-[700px]">
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-500">Khách hàng:</span> <strong>{detail?.ten_khach || "—"}</strong></div>
            <div><span className="text-gray-500">SĐT:</span> <strong>{detail?.sdt_khach || "—"}</strong></div>
            <div><span className="text-gray-500">Đơn thuê:</span> <strong>#{detail?.id_don}</strong></div>
            <div><span className="text-gray-500">Trạng thái:</span> <Badge status={detail?.trang_thai} /></div>
            {detail?.chi_tiet?.length > 0 && <>
              <div><span className="text-gray-500">Xe:</span> <strong>{detail.chi_tiet[0].ten_xe || "—"} ({detail.chi_tiet[0].bien_so || ""})</strong></div>
              <div><span className="text-gray-500">Ngày thuê:</span> <strong>{detail.chi_tiet[0].ngay_thue ? fmtDate(detail.chi_tiet[0].ngay_thue) : "—"}</strong></div>
            </>}
            <div><span className="text-gray-500">Tổng dự kiến:</span> <strong>{fmtCurrency(detail?.tong_tien || 0)}</strong></div>
            <div><span className="text-gray-500">Tiền cọc:</span> <strong>{fmtCurrency(detail?.tien_coc || 0)}</strong></div>
          </div>

          <div className="flex border-b border-gray-200 dark:border-gray-700">
            {DETAIL_TABS.map(t => (
              <button key={t.id} onClick={() => setDetailTab(t.id)}
                className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  detailTab === t.id ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {detailTab === "hoadon" && (
            <div>
              {(!detail?.hoa_don || detail.hoa_don.length === 0) ? (
                <p className="text-sm text-gray-400 py-4 text-center">Chưa có hóa đơn nào</p>
              ) : (
                <div className="space-y-2">
                  {detail.hoa_don.map((h: any) => (
                    <div key={h.id_hoadon}
                      className="flex items-center justify-between bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg p-3 hover:border-primary/40 transition-colors cursor-pointer"
                      onClick={() => setSelectedHD(h)}>
                      <div>
                        <span className="font-mono text-xs text-primary font-bold">{h.ma_hoadon || `#${h.id_hoadon}`}</span>
                        <span className="ml-2 text-xs text-gray-500">{loaiLabel[h.loai] || h.loai_thanh_toan || "—"}</span>
                        {h.ghi_chu && <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{h.ghi_chu}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-sm">{fmtV(h.so_tien)}</span>
                        <Badge status={h.trang_thai} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {detailTab === "checklist" && (
            <div className="space-y-4">
              {detail?.phu_kien?.length > 0 ? (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Phụ kiện xe</h4>
                  <div className="border dark:border-gray-700 rounded-lg divide-y dark:divide-gray-700">
                    {detail.phu_kien.map((pk: any) => (
                      <div key={pk.id_phukien} className="p-3 flex items-center gap-3 flex-wrap">
                        <span className="text-sm flex-1 text-gray-700 dark:text-gray-300 min-w-[120px]">{pk.ten_phu_kien}</span>
                        <label className="flex items-center gap-1 text-xs text-amber-600 cursor-pointer">
                          <input type="checkbox" className="rounded" checked={!!missing[pk.id_phukien]}
                            onChange={e => setMissing(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                          Thiếu
                        </label>
                        {missing[pk.id_phukien] && (
                          <input type="number" placeholder="Phí (đ)" className="w-24 text-xs border dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                            value={missingCost[pk.id_phukien] || ""} onChange={e => setMissingCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
                        )}
                        <label className="flex items-center gap-1 text-xs text-red-600 cursor-pointer">
                          <input type="checkbox" className="rounded" checked={!!damaged[pk.id_phukien]}
                            onChange={e => setDamaged(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                          Hư hỏng
                        </label>
                        {damaged[pk.id_phukien] && (
                          <input type="number" placeholder="Phí (đ)" className="w-24 text-xs border dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                            value={damagedCost[pk.id_phukien] || ""} onChange={e => setDamagedCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Xe này không có phụ kiện ghi nhận</p>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Thiệt hại xe (đ)</label>
                  <input type="number" className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                    value={xeCost} onChange={e => setXeCost(e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Phí trễ hạn (đ)</label>
                  <input type="number" className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                    value={treHan} onChange={e => setTreHan(e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Phí gia hạn (đ)</label>
                  <input type="number" className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                    value={giaHan} onChange={e => setGiaHan(e.target.value)} placeholder="0" />
                </div>
              </div>

              {calcResult && (
                <div className={`p-3 rounded-lg text-sm ${calcResult.hoa_don?.loai === "hoan_tien" ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700" : "bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700"}`}>
                  <p className="font-medium">{calcResult.hoa_don?.loai === "hoan_tien" ? "Hoàn tiền cho khách" : "Khách cần thanh toán thêm"}</p>
                  <p className="text-lg font-bold mt-1">{fmtV(calcResult.hoa_don?.so_tien || 0)}</p>
                  {calcResult.hoa_don && <p className="text-xs text-gray-500 mt-1">Mã hóa đơn: <strong>{calcResult.hoa_don.ma_hoadon}</strong> — đã tạo trong tab Hóa đơn</p>}
                </div>
              )}

              <div className="flex justify-end">
                <Btn onClick={handleTinhTien} disabled={calcLoading}>
                  {calcLoading ? <Spinner /> : <><Calculator className="w-4 h-4" />Tính tiền &amp; Tạo hóa đơn</>}
                </Btn>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedHD && (
        <Modal open onClose={() => setSelectedHD(null)} title={`Hóa đơn ${selectedHD.ma_hoadon || `#${selectedHD.id_hoadon}`}`}>
          <div className="space-y-4 min-w-[360px]">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Loại:</span><strong>{loaiLabel[selectedHD.loai] || selectedHD.loai_thanh_toan || "—"}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Số tiền:</span><strong className="text-lg text-primary">{fmtV(selectedHD.so_tien)}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Trạng thái:</span><Badge status={selectedHD.trang_thai} /></div>
              {selectedHD.ghi_chu && <p className="text-xs text-gray-400 pt-2 border-t dark:border-gray-600">{selectedHD.ghi_chu}</p>}
            </div>
            {selectedHD.trang_thai === "cho_thanh_toan" && (
              <>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Phương thức thanh toán</label>
                  <select className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                    value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                    <option value="offline">Tiền mặt</option>
                    <option value="online">Chuyển khoản</option>
                    <option value="the">Thẻ ngân hàng</option>
                  </select>
                </div>
                <div className="flex gap-2 justify-end">
                  <Btn variant="secondary" onClick={() => setSelectedHD(null)}>Hủy</Btn>
                  <Btn onClick={handlePay} disabled={paying}><CreditCard className="w-4 h-4" />{paying ? "Đang xử lý…" : "Xác nhận thanh toán"}</Btn>
                </div>
              </>
            )}
            {selectedHD.trang_thai !== "cho_thanh_toan" && (
              <div className="flex justify-end"><Btn variant="secondary" onClick={() => setSelectedHD(null)}>Đóng</Btn></div>
            )}
          </div>
        </Modal>
      )}
    </Modal>
  );
}

function HopDongPanel() {
  const [tab, setTab] = useState<"danh_sach" | "cau_hinh">("danh_sach");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(1);
  const [, setLocation] = useLocation();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const url = `${API}/hopdong?page=${page}&limit=15${filterStatus ? `&trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [page, filterStatus]);

  const handleStatusChange = async (id: number, trang_thai: string) => {
    setUpdatingId(id);
    try {
      await authFetch(`${API}/hopdong/${id}/trang-thai`, "PUT", { trang_thai });
      refresh();
    } finally { setUpdatingId(null); }
  };

  const HOPDONG_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "chua_ky", label: "Chưa ký" },
    { value: "da_ky", label: "Đã ký" },
    { value: "da_hoan_thanh", label: "Đã hoàn thành" },
  ];

  const TABS = [
    { id: "danh_sach" as const, label: "Danh sách" },
    { id: "cau_hinh" as const, label: "Cấu hình", icon: Settings },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Hợp Đồng</h2>
        {tab === "danh_sach" && <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>}
      </div>

      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? "border-primary text-primary" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300"
            }`}>
            {t.icon && <t.icon className="w-3.5 h-3.5" />}{t.label}
          </button>
        ))}
      </div>

      {tab === "danh_sach" ? (
        <>
          <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={HOPDONG_FILTERS} />
          {loading ? <Spinner /> : (
            <>
              <Table
                cols={["Mã HĐ", "Khách hàng", "Xe", "Ngày thuê", "Tổng tiền", "Tiền cọc", "Trạng thái"]}
                onRowClick={i => setLocation(`/admin/contracts/${data?.data?.[i]?.id_hopdong}`)}
                rows={(data?.data || []).map((h: any) => [
                  <button
                    className="font-mono text-xs font-bold text-primary underline hover:text-primary/70 transition-colors"
                    onClick={e => { e.stopPropagation(); setLocation(`/admin/contracts/${h.id_hopdong}`); }}>
                    {h.ma_hopdong || `HD${String(h.id_hopdong).padStart(5, "0")}`}
                  </button>,
                  <div>
                    <p className="text-sm font-medium">{h.ten_khach || "—"}</p>
                    <p className="text-xs text-gray-400">{h.sdt_khach || ""}</p>
                  </div>,
                  h.ten_xe || "—",
                  fmtDate(h.ngay_thue || h.ngay_tao),
                  fmtCurrency(h.tong_tien || 0),
                  fmtCurrency(h.tien_coc || 0),
                  <div onClick={e => e.stopPropagation()}>
                    <select
                      value={h.trang_thai}
                      disabled={updatingId === h.id_hopdong}
                      onChange={e => handleStatusChange(h.id_hopdong, e.target.value)}
                      className={`text-xs rounded-lg px-2 py-1 border font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 disabled:opacity-50 ${STATUS_COLORS[h.trang_thai] || "border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-white"}`}>
                      <option value="chua_ky">Chờ ký</option>
                      <option value="da_ky">Đã ký</option>
                      <option value="da_hoan_thanh">Đã hoàn thành</option>
                    </select>
                  </div>,
                ])}
              />
              <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
              <p className="text-xs text-gray-400 mt-2">Tổng: {data?.total || 0} hợp đồng</p>
            </>
          )}
        </>
      ) : (
        <GlobalDocConfigTab storageKey={GLOBAL_HOPDONG_KEY} defaultConfig={DEFAULT_HOPDONG_CFG} docLabel="Hợp đồng" />
      )}

    </div>
  );
}

// ===== HOA DON =====
function HoaDonPanel() {
  const [tab, setTab] = useState<"danh_sach" | "cau_hinh">("danh_sach");
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [, setLocation] = useLocation();
  const url = `${API}/hoadon?page=${page}&limit=15${filterStatus ? `&trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [page, filterStatus]);

  const HOADON_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "nhap", label: "Nháp" },
    { value: "cho_thanh_toan", label: "Chờ thanh toán" },
    { value: "da_thanh_toan", label: "Đã thanh toán" },
  ];

  const handleStatusChange = async (id: number, trang_thai: string) => {
    setUpdatingId(id);
    try {
      await authFetch(`${API}/hoadon/${id}/trang-thai`, "PUT", { trang_thai });
      refresh();
    } finally { setUpdatingId(null); }
  };

  const TABS = [
    { id: "danh_sach" as const, label: "Danh sách" },
    { id: "cau_hinh" as const, label: "Cấu hình", icon: Settings },
  ];

  const LOAI_LABEL: Record<string, string> = { tien_coc: "Tiền cọc", thanh_toan: "Thanh toán thêm", hoan_tien: "Hoàn tiền" };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Hóa Đơn</h2>
        {tab === "danh_sach" && <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>}
      </div>

      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? "border-primary text-primary" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300"
            }`}>
            {t.icon && <t.icon className="w-3.5 h-3.5" />}{t.label}
          </button>
        ))}
      </div>

      {tab === "danh_sach" ? (
        <>
          <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={HOADON_FILTERS} />
          {loading ? <Spinner /> : <>
            <Table
              cols={["Mã phiếu", "Khách hàng", "HĐ thuê", "Loại", "Số tiền", "Trạng thái", "Ngày"]}
              onRowClick={i => setLocation(`/admin/invoices/${data?.data?.[i]?.id_hoadon}`)}
              rows={(data?.data || []).map((h: any) => [
                <button
                  className="font-mono text-xs font-bold text-primary underline hover:text-primary/70 transition-colors"
                  onClick={e => { e.stopPropagation(); setLocation(`/admin/invoices/${h.id_hoadon}`); }}>
                  {h.ma_hoadon || `P${String(h.id_hoadon).padStart(5, "0")}`}
                </button>,
                <div>
                  <p className="text-sm font-medium">{h.ten_khach || "—"}</p>
                  <p className="text-xs text-gray-400">{h.sdt_khach || ""}</p>
                </div>,
                <span className="font-mono text-xs">{h.ma_hopdong || `HD${String(h.id_hopdong).padStart(5, "0")}`}</span>,
                LOAI_LABEL[h.loai] || h.loai_thanh_toan || "—",
                <span className="font-semibold">{fmtCurrency(Number(h.so_tien || 0))}</span>,
                <div onClick={e => e.stopPropagation()}>
                  <select
                    value={h.trang_thai}
                    disabled={updatingId === h.id_hoadon}
                    onChange={e => handleStatusChange(h.id_hoadon, e.target.value)}
                    className={`text-xs rounded-lg px-2 py-1 border font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 disabled:opacity-50 ${STATUS_COLORS[h.trang_thai] || "border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-white"}`}>
                    <option value="nhap">Nháp</option>
                    <option value="cho_thanh_toan">Chờ thanh toán</option>
                    <option value="da_thanh_toan">Đã thanh toán</option>
                  </select>
                </div>,
                fmtDate(h.thoi_gian),
              ])}
            />
            <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
            <p className="text-xs text-gray-400 mt-2">Tổng: {data?.total || 0} hóa đơn</p>
          </>}
        </>
      ) : (
        <GlobalDocConfigTab storageKey={GLOBAL_HOADON_KEY} defaultConfig={DEFAULT_HOADON_CFG} docLabel="Hóa đơn" />
      )}
    </div>
  );
}

// ===== KHUYEN MAI =====
function KhuyenMaiPanel() {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ ma_khuyen_mai: "", mo_ta: "", gia_tri: "", loai_giam: "phan_tram", han_su_dung: "" });
  const [kms, setKms] = useState<any[]>(MOCK_KHUYENMAI);
  const { data } = useFetch<any>(`${API}/khuyenmai?limit=20`);
  useEffect(() => { if (data?.data?.length) setKms(data.data); }, [data]);
  const handleAdd = () => {
    setKms(p => [{ id: Date.now(), ...form, gia_tri: Number(form.gia_tri), trang_thai: "active" }, ...p]);
    setShowAdd(false); setForm({ ma_khuyen_mai: "", mo_ta: "", gia_tri: "", loai_giam: "phan_tram", han_su_dung: "" });
  };
  return (
    <div>
      <SectionHeader title="Quản lý Khuyến Mãi" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm</Btn>} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {kms.map((k: any, i: number) => (
          <div key={k.id || k.id_khuyen_mai || i} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-2">
              <span className="font-mono font-bold text-primary text-lg">{k.ma_khuyen_mai}</span>
              <Badge status={k.trang_thai || "active"} />
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{k.mo_ta}</p>
            <div className="flex justify-between text-xs text-gray-500">
              <span>Giảm: <strong className="text-gray-700 dark:text-gray-200">{k.loai_giam === "phan_tram" ? `${k.gia_tri}%` : fmtCurrency(k.gia_tri)}</strong></span>
              <span>HSD: {k.han_su_dung ? fmtDate(k.han_su_dung) : "—"}</span>
            </div>
          </div>
        ))}
      </div>
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Khuyến Mãi">
        <FieldInput label="Mã khuyến mãi" value={form.ma_khuyen_mai} onChange={v => setForm(p => ({ ...p, ma_khuyen_mai: v }))} required />
        <FieldInput label="Mô tả" value={form.mo_ta} onChange={v => setForm(p => ({ ...p, mo_ta: v }))} />
        <FieldSelect label="Loại giảm" value={form.loai_giam} onChange={v => setForm(p => ({ ...p, loai_giam: v }))} options={[{ value: "phan_tram", label: "Phần trăm (%)" }, { value: "so_tien", label: "Số tiền (VNĐ)" }]} />
        <FieldInput label="Giá trị" value={form.gia_tri} onChange={v => setForm(p => ({ ...p, gia_tri: v }))} type="number" />
        <FieldInput label="Hạn sử dụng" value={form.han_su_dung} onChange={v => setForm(p => ({ ...p, han_su_dung: v }))} type="date" />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!form.ma_khuyen_mai}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== XE =====
function XePanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/xe?limit=20`);
  const [, setLocation] = useLocation();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ bien_so: "", hang_xe: "", ten_xe: "", loai_xe: "tay_ga", gia_thue: "", mau_xe: "", nam_san_xuat: "" });
  const handleAdd = async () => {
    await fetch(`${API}/xe`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, gia_thue: Number(form.gia_thue), nam_san_xuat: form.nam_san_xuat ? Number(form.nam_san_xuat) : null }) });
    refresh(); setShowAdd(false); setForm({ bien_so: "", hang_xe: "", ten_xe: "", loai_xe: "tay_ga", gia_thue: "", mau_xe: "", nam_san_xuat: "" });
  };
  const handleToggle = async (id: number, current: string) => {
    const next = current === "ngung_hoat_dong" ? "san_sang" : "ngung_hoat_dong";
    await fetch(`${API}/xe/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trang_thai: next }) });
    refresh();
  };
  const xeList: any[] = data?.data || [];
  return (
    <div>
      <SectionHeader title="Quản lý Xe" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm xe</Btn>} />
      {loading ? <Spinner /> : (
        <Table
          cols={["#", "Biển số", "Hãng", "Tên xe", "Màu", "Năm SX", "Loại", "Giá/ngày", "Trạng thái", "Thao tác"]}
          onRowClick={i => setLocation(`/admin/vehicles/${xeList[i]?.id_xe}`)}
          rows={xeList.map((x: any) => [
            x.id_xe,
            <span className="font-mono text-xs font-bold text-primary underline hover:text-primary/70 transition-colors">{x.bien_so}</span>,
            x.hang_xe, x.ten_xe,
            x.mau_xe || "—",
            x.nam_san_xuat || "—",
            x.loai_xe === "tay_ga" ? "Tay ga" : x.loai_xe === "xe_so" ? "Xe số" : x.loai_xe === "con_tay" ? "Côn tay" : x.loai_xe || "—",
            fmtCurrency(Number(x.gia_thue || 0)),
            <Badge status={x.trang_thai} />,
            <Btn size="sm" variant={x.trang_thai === "ngung_hoat_dong" ? "secondary" : "danger"} onClick={e => { e.stopPropagation(); handleToggle(x.id_xe, x.trang_thai); }}>
              {x.trang_thai === "ngung_hoat_dong" ? "Kích hoạt" : "Ngừng"}
            </Btn>,
          ])}
        />
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Xe">
        <FieldInput label="Biển số" value={form.bien_so} onChange={v => setForm(p => ({ ...p, bien_so: v }))} required />
        <FieldInput label="Hãng xe" value={form.hang_xe} onChange={v => setForm(p => ({ ...p, hang_xe: v }))} required />
        <FieldInput label="Tên xe" value={form.ten_xe} onChange={v => setForm(p => ({ ...p, ten_xe: v }))} required />
        <FieldSelect label="Loại xe" value={form.loai_xe} onChange={v => setForm(p => ({ ...p, loai_xe: v }))} options={[{ value: "tay_ga", label: "Tay ga" }, { value: "xe_so", label: "Xe số" }, { value: "con_tay", label: "Côn tay" }]} />
        <FieldInput label="Màu xe" value={form.mau_xe} onChange={v => setForm(p => ({ ...p, mau_xe: v }))} placeholder="Đen, Trắng, Đỏ..." />
        <FieldInput label="Năm sản xuất" value={form.nam_san_xuat} onChange={v => setForm(p => ({ ...p, nam_san_xuat: v }))} type="number" placeholder="2022" />
        <FieldInput label="Giá thuê/ngày (VNĐ)" value={form.gia_thue} onChange={v => setForm(p => ({ ...p, gia_thue: v }))} type="number" required />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== PHU KIEN =====
function PhuKienPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/phukien?limit=30`);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ ten_phu_kien: "", loai: "", so_luong: "1", gia_thue: "0", tinh_trang: "tot", trang_thai: "con_hang" });
  const handleAdd = async () => {
    await fetch(`${API}/phukien`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, so_luong: Number(form.so_luong), gia_thue: Number(form.gia_thue) }) });
    refresh(); setShowAdd(false);
  };
  const handleDelete = async (id: number) => { await fetch(`${API}/phukien/${id}`, { method: "DELETE" }); refresh(); };
  const items: any[] = data?.data?.length ? data.data : MOCK_PKS;
  return (
    <div>
      <SectionHeader title="Quản lý Phụ Kiện" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm</Btn>} />
      {loading && !items.length ? <Spinner /> : (
        <Table
          cols={["#", "Tên phụ kiện", "Loại", "SL", "Giá/ngày", "Tình trạng", "Trạng thái", "Xóa"]}
          rows={items.map((p: any) => [
            p.id_phukien, p.ten_phu_kien, p.loai || "—", p.so_luong,
            fmtCurrency(Number(p.gia_thue || 0)),
            p.tinh_trang === "tot" ? "Tốt" : p.tinh_trang === "binh_thuong" ? "BT" : p.tinh_trang || "—",
            <Badge status={p.trang_thai} />,
            <Btn variant="danger" size="sm" onClick={() => handleDelete(p.id_phukien)}><Trash2 className="w-3 h-3" /></Btn>,
          ])}
        />
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Phụ Kiện">
        <FieldInput label="Tên phụ kiện" value={form.ten_phu_kien} onChange={v => setForm(p => ({ ...p, ten_phu_kien: v }))} required />
        <FieldInput label="Loại" value={form.loai} onChange={v => setForm(p => ({ ...p, loai: v }))} placeholder="bao_ho, phu_kien..." />
        <FieldInput label="Số lượng" value={form.so_luong} onChange={v => setForm(p => ({ ...p, so_luong: v }))} type="number" />
        <FieldInput label="Giá thuê/ngày (VNĐ)" value={form.gia_thue} onChange={v => setForm(p => ({ ...p, gia_thue: v }))} type="number" />
        <FieldSelect label="Tình trạng" value={form.tinh_trang} onChange={v => setForm(p => ({ ...p, tinh_trang: v }))} options={[{ value: "tot", label: "Tốt" }, { value: "binh_thuong", label: "Bình thường" }, { value: "hu_hong", label: "Hư hỏng" }]} />
        <FieldSelect label="Trạng thái" value={form.trang_thai} onChange={v => setForm(p => ({ ...p, trang_thai: v }))} options={[{ value: "con_hang", label: "Còn hàng" }, { value: "het_hang", label: "Hết hàng" }]} />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== HINH ANH XE =====
function HinhAnhXePanel() {
  const { data: xeData, loading: xeLoading } = useFetch<any>(`${API}/xe?limit=30`);
  const [selectedXe, setSelectedXe] = useState<any>(null);
  const [images, setImages] = useState<any[]>([]);
  const [loadingImgs, setLoadingImgs] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [isMain, setIsMain] = useState(false);

  const loadImages = useCallback(async (xe: any) => {
    setSelectedXe(xe); setLoadingImgs(true);
    try {
      const r = await fetch(`${API}/xe/${xe.id_xe}/hinhanh`);
      const d = await r.json();
      setImages(d.data || []);
    } finally { setLoadingImgs(false); }
  }, []);

  const addImage = async () => {
    if (!newUrl || !selectedXe) return;
    await fetch(`${API}/xe/${selectedXe.id_xe}/hinhanh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: newUrl, la_anh_chinh: isMain }) });
    setNewUrl(""); setIsMain(false); setShowAdd(false);
    await loadImages(selectedXe);
  };
  const deleteImage = async (id_anh: number) => {
    await fetch(`${API}/xe/${selectedXe.id_xe}/hinhanh/${id_anh}`, { method: "DELETE" });
    setImages(p => p.filter(i => i.id_anh !== id_anh));
  };
  const setMainImage = async (id_anh: number) => {
    await fetch(`${API}/xe/${selectedXe.id_xe}/hinhanh/${id_anh}/anh-chinh`, { method: "PUT" });
    await loadImages(selectedXe);
  };

  return (
    <div className="flex gap-4 min-h-0">
      <div className="w-56 flex-shrink-0 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl overflow-hidden flex flex-col">
        <div className="px-3 py-3 border-b dark:border-gray-700">
          <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Chọn xe</h3>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {xeLoading ? <Spinner /> : (xeData?.data || []).map((x: any) => (
            <button key={x.id_xe} onClick={() => loadImages(x)}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${selectedXe?.id_xe === x.id_xe ? "bg-primary/10 text-primary font-medium" : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>
              <div className="font-medium text-xs">{x.ten_xe}</div>
              <div className="text-xs text-gray-400">{x.bien_so}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        {!selectedXe ? (
          <div className="flex items-center justify-center h-60 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-400">
            <div className="text-center"><Image className="w-10 h-10 mx-auto mb-2 opacity-30" /><p className="text-sm">Chọn xe để xem hình ảnh</p></div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{selectedXe.ten_xe}</h3>
                <p className="text-xs text-gray-400">{selectedXe.bien_so} · {images.length} ảnh</p>
              </div>
              <Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm ảnh</Btn>
            </div>
            {loadingImgs ? <Spinner /> : images.length === 0 ? (
              <div className="flex items-center justify-center h-40 border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl text-gray-400 text-sm">Chưa có hình ảnh nào</div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {images.map(img => (
                  <div key={img.id_anh} className="relative group rounded-xl overflow-hidden border dark:border-gray-700 aspect-square bg-gray-100 dark:bg-gray-700">
                    <img src={img.url} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/200x200?text=No+Image"; }} />
                    {img.la_anh_chinh && (
                      <div className="absolute top-1.5 left-1.5 bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-medium">
                        <Star className="w-2.5 h-2.5 fill-current" />Chính
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      {!img.la_anh_chinh && (
                        <button onClick={() => setMainImage(img.id_anh)} className="bg-yellow-400 text-yellow-900 rounded-lg p-2" title="Đặt làm ảnh chính">
                          <Star className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => deleteImage(img.id_anh)} className="bg-red-500 text-white rounded-lg p-2" title="Xóa">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Hình Ảnh">
        <FieldInput label="URL hình ảnh" value={newUrl} onChange={setNewUrl} placeholder="https://example.com/image.jpg" required />
        {newUrl && (
          <div className="mb-3">
            <p className="text-xs text-gray-500 mb-1">Xem trước:</p>
            <img src={newUrl} alt="preview" className="w-full h-40 object-contain rounded-lg bg-gray-100 dark:bg-gray-700" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          </div>
        )}
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer mb-4">
          <input type="checkbox" checked={isMain} onChange={e => setIsMain(e.target.checked)} className="w-4 h-4" />
          Đặt làm ảnh chính
        </label>
        <div className="flex gap-2 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={addImage} disabled={!newUrl}><Plus className="w-4 h-4" />Thêm ảnh</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== LICH CONG VIEC =====
function LichCongViecPanel() {
  const { data, loading } = useFetch<any>(`${API}/congviec?limit=100`);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const tasks = data?.data?.length ? data.data : MOCK_CVS;
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = (() => { const d = new Date(year, month, 1).getDay(); return d === 0 ? 6 : d - 1; })();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const tasksByDay = tasks.reduce((acc: Record<number, any[]>, t: any) => {
    if (t.ngay_bat_dau) {
      const d = new Date(t.ngay_bat_dau);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!acc[day]) acc[day] = [];
        acc[day].push(t);
      }
    }
    return acc;
  }, {});

  const today = new Date();
  const dayNames = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const selectedTasks = selectedDay ? (tasksByDay[selectedDay] || []) : [];

  return (
    <div className="flex gap-5">
      <div className="flex-1">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            {new Date(year, month).toLocaleDateString("vi-VN", { month: "long", year: "numeric" })}
          </h2>
          <div className="flex gap-2">
            <Btn variant="secondary" size="sm" onClick={() => setCurrentDate(new Date(year, month - 1, 1))}><ChevronLeft className="w-4 h-4" /></Btn>
            <Btn variant="secondary" size="sm" onClick={() => setCurrentDate(new Date())}>Hôm nay</Btn>
            <Btn variant="secondary" size="sm" onClick={() => setCurrentDate(new Date(year, month + 1, 1))}><ChevronRight className="w-4 h-4" /></Btn>
          </div>
        </div>
        {loading ? <Spinner /> : (
          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden">
            <div className="grid grid-cols-7 border-b dark:border-gray-700">
              {dayNames.map(d => <div key={d} className="py-2.5 text-center text-xs font-semibold text-gray-500">{d}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} className="border-r border-b dark:border-gray-700/50 min-h-16 bg-gray-50/50 dark:bg-gray-800/30" />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                const dayTasks = tasksByDay[day] || [];
                const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                const isSelected = selectedDay === day;
                return (
                  <div key={day} onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                    className={`border-r border-b dark:border-gray-700/50 min-h-16 p-1 cursor-pointer transition-colors ${isSelected ? "bg-primary/10" : isToday ? "bg-primary/5" : "hover:bg-gray-50 dark:hover:bg-gray-750"}`}>
                    <div className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium mb-1 ${isToday ? "bg-primary text-white" : "text-gray-700 dark:text-gray-300"}`}>{day}</div>
                    {dayTasks.slice(0, 2).map((t: any, ti: number) => (
                      <div key={ti} className={`text-xs px-1 py-0.5 rounded truncate mb-0.5 ${t.trang_thai === "da_hoan_thanh" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : t.trang_thai === "dang_thuc_hien" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400"}`}>
                        {t.tieu_de || t.mo_ta || "CV"}
                      </div>
                    ))}
                    {dayTasks.length > 2 && <div className="text-xs text-gray-400 pl-1">+{dayTasks.length - 2}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="w-60 flex-shrink-0">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          {selectedDay ? `Ngày ${selectedDay}/${month + 1}` : "Tổng quan"}
        </h3>
        {selectedDay ? (
          selectedTasks.length === 0 ? (
            <div className="text-sm text-gray-400 text-center py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">Không có công việc</div>
          ) : (
            <div className="space-y-2">
              {selectedTasks.map((t: any, i: number) => (
                <div key={i} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg p-3">
                  <div className="font-medium text-sm text-gray-800 dark:text-gray-200 mb-1">{t.tieu_de || t.mo_ta}</div>
                  <Badge status={t.trang_thai} />
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-400 mb-2">Tất cả công việc:</p>
            {tasks.slice(0, 6).map((t: any, i: number) => (
              <div key={i} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg p-2.5">
                <div className="text-xs font-medium text-gray-800 dark:text-gray-200 mb-1 truncate">{t.tieu_de || t.mo_ta}</div>
                <Badge status={t.trang_thai} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== CONG VIEC =====
function CongViecPanel() {
  const [filterStatus, setFilterStatus] = useState("");
  const url = `${API}/congviec?limit=30${filterStatus ? `&trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [filterStatus]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ tieu_de: "", mo_ta: "", loai: "khac", do_uu_tien: "binh_thuong", ngay_bat_dau: "", ngay_ket_thuc: "" });
  const items: any[] = data?.data?.length ? data.data : [];
  const handleAdd = async () => {
    await authFetch(`${API}/congviec`, "POST", form);
    refresh(); setShowAdd(false);
  };
  const handleStatus = async (id: number, trang_thai: string) => {
    console.log("Action:", trang_thai, id);
    await authFetch(`${API}/congviec/${id}`, "PUT", { trang_thai });
    refresh();
  };
  const priorityLabel = (p: string) => p === "cao" ? <span className="text-red-500 font-medium text-xs">🔴 Cao</span> : p === "thap" ? <span className="text-green-500 text-xs">🟢 Thấp</span> : <span className="text-yellow-500 text-xs">🟡 BT</span>;

  const CONGVIEC_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "chua_bat_dau", label: "Chưa bắt đầu" },
    { value: "dang_thuc_hien", label: "Đang thực hiện" },
    { value: "da_hoan_thanh", label: "Hoàn thành" },
    { value: "qua_han", label: "Quá hạn" },
    { value: "huy", label: "Hủy" },
  ];

  return (
    <div>
      <SectionHeader title="Quản lý Công Việc" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Tạo</Btn>} />
      <FilterPills value={filterStatus} onChange={v => setFilterStatus(v)} options={CONGVIEC_FILTERS} />
      {loading && !items.length ? <Spinner /> : (
        <Table
          cols={["#", "Tiêu đề", "Loại", "Ưu tiên", "Ngày BĐ", "Trạng thái", "Thao tác"]}
          rows={items.map((c: any) => [
            c.id_congviec, c.tieu_de || c.mo_ta || "—", c.loai || "—",
            priorityLabel(c.do_uu_tien),
            fmtDate(c.ngay_bat_dau), <Badge status={c.trang_thai} />,
            <div className="flex gap-1">
              {(c.trang_thai === "chua_bat_dau" || c.trang_thai === "chua_thuc_hien") && <Btn size="sm" onClick={() => handleStatus(c.id_congviec, "dang_thuc_hien")}>Bắt đầu</Btn>}
              {c.trang_thai === "dang_thuc_hien" && <Btn size="sm" onClick={() => handleStatus(c.id_congviec, "da_hoan_thanh")}><Check className="w-3 h-3" />HT</Btn>}
              {["chua_bat_dau", "chua_thuc_hien", "dang_thuc_hien"].includes(c.trang_thai) && <Btn size="sm" variant="danger" onClick={() => handleStatus(c.id_congviec, "huy")}><Ban className="w-3 h-3" />Hủy</Btn>}
            </div>,
          ])}
        />
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tạo Công Việc">
        <FieldInput label="Tiêu đề" value={form.tieu_de} onChange={v => setForm(p => ({ ...p, tieu_de: v }))} required />
        <FieldTextarea label="Mô tả" value={form.mo_ta} onChange={v => setForm(p => ({ ...p, mo_ta: v }))} />
        <FieldSelect label="Loại" value={form.loai} onChange={v => setForm(p => ({ ...p, loai: v }))} options={[{ value: "bao_tri", label: "Bảo trì" }, { value: "ve_sinh", label: "Vệ sinh" }, { value: "kiem_ke", label: "Kiểm kê" }, { value: "khac", label: "Khác" }]} />
        <FieldSelect label="Độ ưu tiên" value={form.do_uu_tien} onChange={v => setForm(p => ({ ...p, do_uu_tien: v }))} options={[{ value: "cao", label: "Cao" }, { value: "binh_thuong", label: "Bình thường" }, { value: "thap", label: "Thấp" }]} />
        <FieldInput label="Ngày bắt đầu" value={form.ngay_bat_dau} onChange={v => setForm(p => ({ ...p, ngay_bat_dau: v }))} type="date" />
        <FieldInput label="Ngày kết thúc" value={form.ngay_ket_thuc} onChange={v => setForm(p => ({ ...p, ngay_ket_thuc: v }))} type="date" />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd}><Plus className="w-4 h-4" />Tạo</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== BAO TRI =====
function BaoTriPanel() {
  const [filterStatus, setFilterStatus] = useState("");
  const url = `${API}/baotri${filterStatus ? `?trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [filterStatus]);
  const { data: xeData } = useFetch<any>(`${API}/xe/all?limit=50`);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ id_xe: "", mo_ta: "", ngay_bat_dau: "", loai_bao_tri: "dinh_ky" });

  const BAOTRI_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "cho_xu_ly", label: "Chờ xử lý" },
    { value: "dang_bao_tri", label: "Đang bảo trì" },
    { value: "hoan_thanh", label: "Hoàn thành" },
    { value: "huy", label: "Hủy" },
  ];

  const handleAdd = async () => {
    if (!form.id_xe || !form.mo_ta) return;
    await authFetch(`${API}/baotri`, "POST", { ...form, id_xe: parseInt(form.id_xe) });
    refresh(); setShowAdd(false); setForm({ id_xe: "", mo_ta: "", ngay_bat_dau: "", loai_bao_tri: "dinh_ky" });
  };

  const handleStatus = async (id: number, trang_thai: string) => {
    console.log("Action:", trang_thai, id);
    await authFetch(`${API}/baotri/${id}`, "PUT", { trang_thai });
    refresh();
  };

  const items = data?.data || [];

  return (
    <div>
      <SectionHeader title="Quản lý Bảo Trì" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm</Btn>} />
      <FilterPills value={filterStatus} onChange={v => setFilterStatus(v)} options={BAOTRI_FILTERS} />
      {loading ? <Spinner /> : (
        <Table
          cols={["#", "Xe", "Loại bảo trì", "Mô tả", "Ngày bắt đầu", "Trạng thái", "Thao tác"]}
          rows={items.map((b: any) => [
            b.id_baotri,
            <div><div className="font-medium text-xs">{b.ten_xe || `Xe #${b.id_xe}`}</div><div className="text-xs text-gray-400">{b.bien_so || ""}</div></div>,
            b.loai_bao_tri || "—",
            <span className="text-xs max-w-[150px] truncate block">{b.mo_ta || "—"}</span>,
            fmtDate(b.ngay_bat_dau),
            <Badge status={b.trang_thai} />,
            <div className="flex gap-1">
              {b.trang_thai === "cho_xu_ly" && <Btn size="sm" onClick={() => handleStatus(b.id_baotri, "dang_bao_tri")}>Bắt đầu</Btn>}
              {b.trang_thai === "dang_bao_tri" && <Btn size="sm" onClick={() => handleStatus(b.id_baotri, "hoan_thanh")}><Check className="w-3 h-3" />HT</Btn>}
              {["cho_xu_ly", "dang_bao_tri"].includes(b.trang_thai) && <Btn size="sm" variant="danger" onClick={() => handleStatus(b.id_baotri, "huy")}><Ban className="w-3 h-3" />Hủy</Btn>}
            </div>,
          ])}
        />
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Bảo Trì">
        <FieldSelect label="Xe" value={form.id_xe} onChange={v => setForm(p => ({ ...p, id_xe: v }))} options={[{ value: "", label: "-- Chọn xe --" }, ...(xeData?.data || []).map((x: any) => ({ value: String(x.id_xe), label: `${x.ten_xe} (${x.bien_so})` }))]} />
        <FieldSelect label="Loại bảo trì" value={form.loai_bao_tri} onChange={v => setForm(p => ({ ...p, loai_bao_tri: v }))} options={[{ value: "dinh_ky", label: "Định kỳ" }, { value: "dot_xuat", label: "Đột xuất" }, { value: "sua_chua", label: "Sửa chữa" }]} />
        <FieldTextarea label="Mô tả" value={form.mo_ta} onChange={v => setForm(p => ({ ...p, mo_ta: v }))} />
        <FieldInput label="Ngày bắt đầu" value={form.ngay_bat_dau} onChange={v => setForm(p => ({ ...p, ngay_bat_dau: v }))} type="date" />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!form.id_xe || !form.mo_ta}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== DU LIEU XE =====
function DuLieuXePanel() {
  const { data: xeData } = useFetch<any>(`${API}/xe?limit=30`);
  const { data, loading, refresh } = useFetch<any>(`${API}/dulieu?limit=20`);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ id_xe: "", km_bat_dau: "", km_ket_thuc: "", muc_nhien_lieu: "50" });
  const handleAdd = async () => {
    await fetch(`${API}/dulieu`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id_xe: Number(form.id_xe), km_bat_dau: Number(form.km_bat_dau), km_ket_thuc: form.km_ket_thuc ? Number(form.km_ket_thuc) : undefined, muc_nhien_lieu: Number(form.muc_nhien_lieu) }) });
    refresh(); setShowAdd(false);
  };
  return (
    <div>
      <SectionHeader title="Dữ Liệu Xe" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Ghi nhận</Btn>} />
      {loading ? <Spinner /> : (
        <Table
          cols={["#", "Xe", "KM bắt đầu", "KM kết thúc", "Nhiên liệu", "Ngày ghi"]}
          rows={(data?.data || []).map((d: any) => [
            d.id_dulieu, `Xe #${d.id_xe}`,
            (d.km_bat_dau || 0).toLocaleString(), d.km_ket_thuc?.toLocaleString() || "—",
            <div className="flex items-center gap-2">
              <div className="w-16 h-2 rounded-full bg-gray-200 dark:bg-gray-600 overflow-hidden">
                <div className="h-full rounded-full bg-green-500" style={{ width: `${d.muc_nhien_lieu || 0}%` }} />
              </div>
              <span className="text-xs">{d.muc_nhien_lieu || 0}%</span>
            </div>,
            fmtDate(d.ngay_ghi),
          ])}
        />
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Ghi Nhận Dữ Liệu Xe">
        <FieldSelect label="Xe" value={form.id_xe} onChange={v => setForm(p => ({ ...p, id_xe: v }))} options={[{ value: "", label: "-- Chọn xe --" }, ...(xeData?.data || []).map((x: any) => ({ value: String(x.id_xe), label: `${x.ten_xe} (${x.bien_so})` }))]} />
        <FieldInput label="KM bắt đầu" value={form.km_bat_dau} onChange={v => setForm(p => ({ ...p, km_bat_dau: v }))} type="number" />
        <FieldInput label="KM kết thúc" value={form.km_ket_thuc} onChange={v => setForm(p => ({ ...p, km_ket_thuc: v }))} type="number" />
        <div className="mb-3">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Mức nhiên liệu: {form.muc_nhien_lieu}%</label>
          <input type="range" min="0" max="100" value={form.muc_nhien_lieu} onChange={e => setForm(p => ({ ...p, muc_nhien_lieu: e.target.value }))} className="w-full accent-primary" />
          <div className="flex justify-between text-xs text-gray-400 mt-0.5"><span>Rỗng</span><span>Đầy</span></div>
        </div>
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!form.id_xe}><Plus className="w-4 h-4" />Ghi nhận</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== TIN NHAN =====
function TinNhanPanel() {
  const { data: convsData, loading: convsLoading, refresh: refreshConvs } = useFetch<any>(`${API}/tinnhan/conversations`);
  const [selectedKhach, setSelectedKhach] = useState<{ id: number; ten: string } | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [reply, setReply] = useState("");
  const msgEndRef = useRef<HTMLDivElement>(null);

  const loadMessages = async (id_khach: number) => {
    setLoadingMsgs(true);
    try {
      const r = await fetch(`${API}/tinnhan?id_khach=${id_khach}&limit=100`);
      const d = await r.json();
      setMessages((d.data || []).slice().reverse());
    } finally { setLoadingMsgs(false); }
  };
  const selectConv = (id_khach: number, ten: string) => { setSelectedKhach({ id: id_khach, ten }); loadMessages(id_khach); };
  const sendMessage = async () => {
    if (!reply.trim() || !selectedKhach) return;
    const txt = reply; setReply("");
    setMessages(p => [...p, { id_chat: Date.now(), noi_dung: txt, id_nhanvien: 1, thoi_gian_gui: new Date().toISOString() }]);
    await fetch(`${API}/tinnhan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id_khach: selectedKhach.id, noi_dung: txt }) });
    await loadMessages(selectedKhach.id);
    refreshConvs();
  };
  useEffect(() => { msgEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  const convs = convsData?.data || [];

  return (
    <div className="flex h-[calc(100vh-160px)] border dark:border-gray-700 rounded-xl overflow-hidden bg-white dark:bg-gray-800">
      <div className="w-72 flex-shrink-0 border-r dark:border-gray-700 flex flex-col">
        <div className="px-4 py-3.5 border-b dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Hội thoại</h3>
          <p className="text-xs text-gray-400">{convs.length} khách hàng</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {convsLoading ? <Spinner /> : convs.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />Chưa có tin nhắn
            </div>
          ) : convs.map((c: any) => (
            <button key={c.id_khach} onClick={() => selectConv(c.id_khach, c.ten_khach || `KH#${c.id_khach}`)}
              className={`w-full text-left px-4 py-3.5 border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors ${selectedKhach?.id === c.id_khach ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                  {(c.ten_khach || "?")[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm text-gray-800 dark:text-gray-200 truncate">{c.ten_khach || `KH#${c.id_khach}`}</div>
                  <div className="text-xs text-gray-400 truncate">{c.tin_nhan_cuoi || "—"}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col bg-gray-50/50 dark:bg-gray-900/50">
        {!selectedKhach ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center"><MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-20" /><p className="text-sm">Chọn hội thoại để bắt đầu</p></div>
          </div>
        ) : <>
          <div className="px-5 py-3.5 bg-white dark:bg-gray-800 border-b dark:border-gray-700 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">{selectedKhach.ten[0].toUpperCase()}</div>
            <div><div className="font-semibold text-sm text-gray-900 dark:text-white">{selectedKhach.ten}</div><div className="text-xs text-green-500">Đang hoạt động</div></div>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {loadingMsgs ? <Spinner /> : messages.map((m, i) => {
              const isStaff = !!m.id_nhanvien;
              return (
                <div key={m.id_chat || i} className={`flex ${isStaff ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm shadow-sm ${isStaff ? "bg-primary text-white rounded-br-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm border dark:border-gray-700"}`}>
                    <p>{m.noi_dung}</p>
                    <p className={`text-xs mt-1 ${isStaff ? "text-white/70" : "text-gray-400"}`}>{fmtTime(m.thoi_gian_gui)}</p>
                  </div>
                </div>
              );
            })}
            <div ref={msgEndRef} />
          </div>
          <div className="px-5 py-3 bg-white dark:bg-gray-800 border-t dark:border-gray-700 flex gap-2">
            <input value={reply} onChange={e => setReply(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
              placeholder="Nhập tin nhắn..." className="flex-1 px-4 py-2 text-sm rounded-xl border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <Btn onClick={sendMessage} disabled={!reply.trim()} size="md"><Send className="w-4 h-4" /></Btn>
          </div>
        </>}
      </div>
    </div>
  );
}

// ===== TICKET =====
function TicketPanel() {
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const url = `${API}/ticket?page=${page}&limit=10${filterStatus ? `&trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [page, filterStatus]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);

  const TICKET_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "cho_tiep_nhan", label: "Chờ tiếp nhận" },
    { value: "da_tiep_nhan", label: "Đã tiếp nhận" },
    { value: "dang_xu_ly", label: "Đang xử lý" },
    { value: "da_xu_ly", label: "Đã xử lý" },
    { value: "da_dong", label: "Đã đóng" },
  ];
  const [detail, setDetail] = useState<any>(null);
  const [replyText, setReplyText] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);

  const openTicket = async (t: any) => {
    setSelectedTicket(t); setLoadingDetail(true);
    try {
      const r = await fetch(`${API}/ticket/${t.id_ticket}`);
      const d = await r.json();
      setDetail(d);
    } finally { setLoadingDetail(false); }
  };
  const sendReply = async () => {
    if (!replyText.trim() || !selectedTicket) return;
    await authFetch(`${API}/ticket/${selectedTicket.id_ticket}/reply`, "POST", { noi_dung: replyText });
    setReplyText(""); await openTicket(selectedTicket); refresh();
  };
  const updateStatus = async (id: number, trang_thai: string) => {
    console.log("Action:", trang_thai, id);
    await authFetch(`${API}/ticket/${id}`, "PUT", { trang_thai });
    refresh(); if (selectedTicket?.id_ticket === id) setSelectedTicket((p: any) => ({ ...p, trang_thai }));
  };

  return (
    <div className="flex gap-4 h-[calc(100vh-160px)]">
      <div className={`${selectedTicket ? "w-96" : "w-full"} flex flex-col`}>
        <SectionHeader title="Quản lý Ticket" action={<Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>} />
        <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={TICKET_FILTERS} />
        {loading ? <Spinner /> : (
          <div className="flex-1 overflow-y-auto space-y-2">
            {(data?.data || []).map((t: any) => (
              <div key={t.id_ticket} onClick={() => openTicket(t)}
                className={`flex items-start gap-3 p-4 rounded-xl cursor-pointer border transition-all ${selectedTicket?.id_ticket === t.id_ticket ? "border-primary/50 bg-primary/5" : "border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 bg-white dark:bg-gray-800"}`}>
                <span className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${t.trang_thai === "cho_tiep_nhan" ? "bg-yellow-500" : t.trang_thai === "dang_xu_ly" ? "bg-blue-500" : "bg-gray-400"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-gray-800 dark:text-gray-200 truncate">{t.tieu_de}</span>
                    <Badge status={t.trang_thai} />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">#{t.id_ticket} · KH#{t.id_khach} · {fmtDate(t.thoi_gian_tao)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
      </div>
      {selectedTicket && (
        <div className="flex-1 flex flex-col border dark:border-gray-700 rounded-xl overflow-hidden bg-white dark:bg-gray-800">
          <div className="px-4 py-3 border-b dark:border-gray-700 flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-sm text-gray-900 dark:text-white">{selectedTicket.tieu_de}</h3>
              <div className="flex items-center gap-2 mt-1"><Badge status={selectedTicket.trang_thai} /><span className="text-xs text-gray-400">#{selectedTicket.id_ticket}</span></div>
            </div>
            <div className="flex gap-1">
              {selectedTicket.trang_thai !== "da_dong" && <Btn size="sm" variant="secondary" onClick={() => updateStatus(selectedTicket.id_ticket, "da_dong")}><X className="w-3 h-3" />Đóng</Btn>}
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-600 p-1"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3 bg-gray-50/50 dark:bg-gray-900/50 space-y-3">
            {loadingDetail ? <Spinner /> : <>
              <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border dark:border-gray-700">
                <p className="text-xs font-semibold text-gray-500 mb-1">Nội dung yêu cầu:</p>
                <p className="text-sm text-gray-700 dark:text-gray-300">{detail?.noi_dung || selectedTicket.noi_dung}</p>
              </div>
              {(detail?.phan_hoi || []).map((p: any, i: number) => (
                <div key={i} className={`flex ${p.nguoi_gui === "nhanvien" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-sm px-3 py-2 rounded-xl text-sm ${p.nguoi_gui === "nhanvien" ? "bg-primary text-white" : "bg-white dark:bg-gray-800 border dark:border-gray-700"}`}>
                    <p className={`text-xs font-medium mb-1 ${p.nguoi_gui === "nhanvien" ? "text-white/70" : "text-gray-400"}`}>{p.ten_nguoi || (p.nguoi_gui === "nhanvien" ? "Nhân viên" : "Khách hàng")}</p>
                    <p className={p.nguoi_gui !== "nhanvien" ? "text-gray-700 dark:text-gray-300" : ""}>{p.noi_dung}</p>
                  </div>
                </div>
              ))}
            </>}
          </div>
          {selectedTicket.trang_thai !== "da_dong" && (
            <div className="px-4 py-3 bg-white dark:bg-gray-800 border-t dark:border-gray-700 flex gap-2">
              <input value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendReply())}
                placeholder="Phản hồi ticket..." className="flex-1 px-3 py-2 text-sm rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <Btn onClick={sendReply} disabled={!replyText.trim()}><Send className="w-4 h-4" /></Btn>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ===== NHAN VIEN =====
function NhanVienPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/nhanvien?limit=30`);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ ten: "", sdt: "", email: "", chuc_vu: "nhan_vien", ngay_vao_lam: "" });
  const handleAdd = async () => {
    await fetch(`${API}/nhanvien`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    refresh(); setShowAdd(false);
  };
  return (
    <div>
      <SectionHeader title="Quản lý Nhân Viên" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm</Btn>} />
      {loading ? <Spinner /> : <Table cols={["#", "Họ tên", "SĐT", "Email", "Chức vụ", "Vào làm"]} rows={(data?.data || []).map((n: any) => [n.id_nhanvien, n.ten || "—", n.sdt || "—", n.email || "—", n.chuc_vu || "—", fmtDate(n.ngay_vao_lam)])} />}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Nhân Viên">
        <FieldInput label="Họ tên" value={form.ten} onChange={v => setForm(p => ({ ...p, ten: v }))} required />
        <FieldInput label="SĐT" value={form.sdt} onChange={v => setForm(p => ({ ...p, sdt: v }))} />
        <FieldInput label="Email" value={form.email} onChange={v => setForm(p => ({ ...p, email: v }))} type="email" />
        <FieldInput label="Chức vụ" value={form.chuc_vu} onChange={v => setForm(p => ({ ...p, chuc_vu: v }))} />
        <FieldInput label="Ngày vào làm" value={form.ngay_vao_lam} onChange={v => setForm(p => ({ ...p, ngay_vao_lam: v }))} type="date" />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== TAI KHOAN =====
function TaiKhoanPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/taikhoan?limit=30`);
  const handleToggle = async (id: number, active: boolean) => {
    await fetch(`${API}/taikhoan/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !active }) });
    refresh();
  };
  return (
    <div>
      <SectionHeader title="Quản lý Tài Khoản" action={<Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>} />
      {loading ? <Spinner /> : (
        <Table
          cols={["#", "Tên đăng nhập", "Vai trò", "Liên kết", "Ngày tạo", "Trạng thái"]}
          rows={(data?.data || []).map((t: any) => [
            t.id_taikhoan, t.ten_tai_khoan, <Badge status={t.vai_tro} />,
            t.id_khach ? `KH#${t.id_khach}` : t.id_nhanvien ? `NV#${t.id_nhanvien}` : "—",
            fmtDate(t.ngay_tao),
            <Btn size="sm" variant={t.active !== false ? "danger" : "secondary"} onClick={() => handleToggle(t.id_taikhoan, t.active !== false)}>
              {t.active !== false ? <><Ban className="w-3 h-3" />Khoá</> : <><Check className="w-3 h-3" />Mở</>}
            </Btn>,
          ])}
        />
      )}
    </div>
  );
}

// ===== THONG BAO =====
function ThongBaoPanel() {
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? MOCK_NOTIFICATIONS : MOCK_NOTIFICATIONS.filter(n => n.severity === filter);
  const colorMap: Record<string, string> = { info: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300", warning: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300", success: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300", danger: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" };
  const labelMap: Record<string, string> = { info: "Thông tin", warning: "Cảnh báo", success: "Thành công", danger: "Khẩn cấp" };
  return (
    <div>
      <SectionHeader title="Thông Báo Nội Bộ" action={
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-1.5 text-xs rounded-lg border dark:border-gray-600 bg-white dark:bg-gray-700 dark:text-white">
          {["all", "info", "warning", "success", "danger"].map(v => <option key={v} value={v}>{v === "all" ? "Tất cả" : labelMap[v]}</option>)}
        </select>
      } />
      <div className="space-y-3">
        {filtered.map(n => (
          <div key={n.id} className="flex gap-4 items-start bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700 hover:shadow-md transition-shadow">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-medium flex-shrink-0 ${colorMap[n.severity]}`}>{labelMap[n.severity]}</span>
            <div className="flex-1">
              <p className="text-sm text-gray-800 dark:text-gray-200">{n.msg}</p>
              <p className="text-xs text-gray-400 mt-1">{fmtTime(n.time)} · {fmtDate(n.time)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===== BAO CAO THONG KE =====
const PIE_COLORS = ["#22c55e", "#3b82f6", "#f97316", "#6b7280", "#ec4899"];

function BaoCaoPanel() {
  const { data: stats } = useFetch<any>(`${API}/dashboard/stats`);
  const { data: analytics } = useFetch<any>(`${API}/dashboard/analytics`);
  const ty_le = stats ? Math.round((stats.don_hoan_tat / Math.max(stats.tong_don, 1)) * 100) : 0;
  const monthData = analytics?.months || Array.from({ length: 6 }, (_, i) => ({ thang: `T${i + 1}`, don: 0, doanh_thu: 0 }));
  const xeData = analytics?.xe_by_status?.length
    ? analytics.xe_by_status.map((x: any) => ({ name: STATUS_LABELS[x.trang_thai] || x.trang_thai, value: x.count }))
    : [{ name: "Sẵn sàng", value: stats?.xe_san_sang || 0 }, { name: "Đang dùng", value: stats?.xe_dang_su_dung || 0 }, { name: "Bảo trì", value: stats?.xe_dang_bao_tri || 0 }];

  return (
    <div>
      <SectionHeader title="Báo Cáo Thống Kê" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Tổng đơn" value={stats?.tong_don || 0} sub="Tất cả thời gian" icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Doanh thu tháng" value={fmtCurrency(stats?.doanh_thu_thang || 0)} sub="Tháng này" icon={TrendingUp} color="bg-green-500" />
        <StatCard title="Tỷ lệ hoàn thành" value={`${ty_le}%`} sub={`${stats?.don_hoan_tat || 0}/${stats?.tong_don || 0} đơn`} icon={Activity} color="bg-purple-500" />
        <StatCard title="Tổng xe" value={stats?.tong_xe || 0} sub={`${stats?.xe_san_sang || 0} sẵn sàng`} icon={Bike} color="bg-orange-500" />
      </div>
      <div className="grid grid-cols-2 gap-5 mb-5">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Đơn thuê 6 tháng gần nhất</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="thang" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip formatter={(v: any) => [v, "Đơn"]} />
              <Bar dataKey="don" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Doanh thu 6 tháng (VNĐ)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={monthData} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="thang" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => fmt(v)} />
              <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
              <Area type="monotone" dataKey="doanh_thu" stroke="#22c55e" fill="url(#gr)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Phân bố xe</h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={140}>
              <PieChart>
                <Pie data={xeData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} dataKey="value" paddingAngle={3}>
                  {xeData.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {xeData.map((s: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-gray-600 dark:text-gray-400">{s.name}</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 ml-auto">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Chỉ số hiệu suất</h3>
          <div className="space-y-4">
            {[
              { label: "Xe đang cho thuê", value: stats?.xe_dang_su_dung || 0, max: stats?.tong_xe || 1, color: "bg-blue-500" },
              { label: "Đơn hoàn thành", value: stats?.don_hoan_tat || 0, max: Math.max(1, stats?.tong_don || 1), color: "bg-green-500" },
              { label: "Khách đã có đơn", value: Math.min(stats?.tong_khach || 0, stats?.tong_don || 0), max: Math.max(1, stats?.tong_khach || 1), color: "bg-purple-500" },
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-gray-600 dark:text-gray-400">{item.label}</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{item.value} / {item.max}</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${item.color} transition-all duration-500`} style={{ width: `${Math.min(100, (item.value / item.max) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== PANEL ROUTER =====
function PanelContent({ panel }: { panel: Panel }) {
  switch (panel) {
    case "dashboard": return <DashboardPanel />;
    case "donthue": return <DonThuePanel />;
    case "khachhang": return <KhachHangPanel />;
    case "giayto": return <GiayToPanel />;
    case "hopdong": return <HopDongPanel />;
    case "hoadon": return <HoaDonPanel />;
    case "khuyenmai": return <KhuyenMaiPanel />;
    case "xe": return <XePanel />;
    case "phukien": return <PhuKienPanel />;
    case "hinhanh": return <HinhAnhXePanel />;
    case "lichcongviec": return <LichCongViecPanel />;
    case "congviec": return <CongViecPanel />;
    case "baotri": return <BaoTriPanel />;
    case "dulieu": return <DuLieuXePanel />;
    case "tinnhan": return <TinNhanPanel />;
    case "ticket": return <TicketPanel />;
    case "nhanvien": return <NhanVienPanel />;
    case "taikhoan": return <TaiKhoanPanel />;
    case "thongbao": return <ThongBaoPanel />;
    case "baocao": return <BaoCaoPanel />;
    default: return <div className="text-center text-gray-400 py-20">Chọn mục từ thanh bên</div>;
  }
}

// ===== MAIN LAYOUT =====
export default function AdminDashboard() {
  const { user, isAuthenticated, isAdmin, isStaff, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const [matchPanel, params] = useRoute("/admin/:panel");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activePanel: Panel = (matchPanel && params?.panel && SLUG_TO_PANEL[params.panel])
    ? SLUG_TO_PANEL[params.panel]
    : "dashboard";

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); return; }
    if (!matchPanel) { setLocation("/admin/dashboard"); }
  }, [isAuthenticated, isAdmin, isStaff, matchPanel]);

  const handleNav = (id: Panel) => { setLocation(`/admin/${PANEL_TO_SLUG[id]}`); setMobileOpen(false); };
  const currentLabel = SIDEBAR_SECTIONS.flatMap(s => s.items).find(i => i.id === activePanel)?.label || "Dashboard";

  const SidebarContent = (
    <aside className={`${collapsed ? "w-16" : "w-56"} bg-white dark:bg-gray-900 border-r dark:border-gray-800 flex flex-col h-full transition-all duration-300 flex-shrink-0`}>
      <div className={`flex items-center ${collapsed ? "justify-center px-3" : "justify-between px-4"} py-4 border-b dark:border-gray-800`}>
        {!collapsed && <span className="font-bold text-gray-900 dark:text-white text-sm truncate">MotoRent Admin</span>}
        <button onClick={() => setCollapsed(p => !p)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0">
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {SIDEBAR_SECTIONS.map((section, si) => (
          <div key={si} className={si > 0 ? "mt-1.5" : ""}>
            {section.label && !collapsed && (
              <div className="px-2 py-1.5 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{section.label}</div>
            )}
            {section.label && collapsed && <div className="border-t dark:border-gray-700/50 my-1.5 mx-2" />}
            {section.items.map(item => {
              const active = activePanel === item.id;
              return (
                <button key={item.id} onClick={() => handleNav(item.id)} title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2.5"} px-2 py-2 rounded-lg text-sm font-medium transition-all mb-0.5 ${active ? "bg-primary/10 text-primary" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"}`}>
                  <item.icon className={`${collapsed ? "w-5 h-5" : "w-4 h-4"} flex-shrink-0`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className={`px-2 pb-3 pt-2 border-t dark:border-gray-800 space-y-1`}>
        <button onClick={toggleTheme} className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2"} px-2 py-2 text-xs text-gray-500 dark:text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`}>
          {theme === "dark" ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
          {!collapsed && (theme === "dark" ? "Chế độ sáng" : "Chế độ tối")}
        </button>
        <button onClick={logout} className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2"} px-2 py-2 text-xs text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20`}>
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && "Đăng xuất"}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      <div className="hidden md:flex h-full">{SidebarContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{SidebarContent}</div>
        </div>
      )}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 bg-white dark:bg-gray-900 border-b dark:border-gray-800 flex items-center px-4 gap-3 flex-shrink-0">
          <button className="md:hidden text-gray-500 p-1" onClick={() => setMobileOpen(true)}>
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-gray-400 hidden sm:block">Admin</span>
            <ChevronRight className="w-3 h-3 text-gray-300 hidden sm:block" />
            <span className="font-semibold text-gray-900 dark:text-white truncate">{currentLabel}</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-medium text-gray-900 dark:text-white">{user?.ten || user?.ten_tai_khoan || "Admin"}</div>
              <div className="text-xs text-gray-400">{user?.vai_tro === "admin" ? "Quản trị viên" : "Nhân viên"}</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold">
              {(user?.ten || user?.ten_tai_khoan || "A")[0].toUpperCase()}
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-5 md:p-6">
          <PanelContent panel={activePanel} />
        </div>
      </main>
    </div>
  );
}
