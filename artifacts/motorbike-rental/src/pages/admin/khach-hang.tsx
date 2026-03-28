import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import {
  Search, UserPlus, X, ChevronLeft, ChevronRight, Loader2,
  Users, TrendingUp, DollarSign, Pencil, Trash2, Tag, Play,
  Phone, Mail, MapPin, Globe, User, Calendar, ClipboardList,
  CheckCircle, Plus, ChevronDown, ChevronUp,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}
function fmtDate(s: string | Date | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function fmtMaKH(id: number) {
  return "KH" + String(id).padStart(5, "0");
}

type Customer = {
  id_khach: number;
  ten: string;
  sdt: string | null;
  email: string | null;
  gioi_tinh: string | null;
  quoc_tich: string | null;
  dia_chi: string | null;
  ngay_tao: string | null;
  id_phankhuc: number | null;
  so_don: number;
  tong_chi_tieu: number;
};

type CustomerDetail = Customer & { don_thue: Order[] };

type Order = {
  id_don: number;
  ngay_tao: string | null;
  tong_tien_du_kien: string | null;
  trang_thai: string | null;
  han_ky_hop_dong: string | null;
};

type Segment = {
  id_phankhuc: number;
  ten: string;
  mo_ta: string | null;
  min_so_lan_thue: number | null;
  min_tong_tien: string | null;
  so_khach: number;
};

type Stats = {
  tong_khach: number;
  khach_moi_thang: number;
  tong_doanh_thu: number;
};

const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  cho_xac_nhan: { label: "Chờ xác nhận", cls: "bg-yellow-100 text-yellow-700" },
  da_xac_nhan: { label: "Đã xác nhận", cls: "bg-blue-100 text-blue-700" },
  dang_thue: { label: "Đang thuê", cls: "bg-green-100 text-green-700" },
  hoan_tat: { label: "Hoàn tất", cls: "bg-gray-100 text-gray-600" },
  huy: { label: "Đã hủy", cls: "bg-red-100 text-red-600" },
};

// ═══════════════════════════════════════════════════════════════════════════
// Customer Detail Popup
// ═══════════════════════════════════════════════════════════════════════════
function CustomerDetailPopup({
  id,
  onClose,
  onDeleted,
}: {
  id: number;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [tab, setTab] = useState<"info" | "orders">("info");
  const [data, setData] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Customer>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API}/khachhang/${id}`);
      const d = await r.json();
      setData(d);
      setForm(d);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch(`${API}/khachhang/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (r.ok) {
        toast({ title: "Đã lưu thông tin khách hàng" });
        setEditing(false);
        load();
      } else {
        toast({ title: "Lỗi khi lưu", variant: "destructive" });
      }
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      const r = await fetch(`${API}/khachhang/${id}`, { method: "DELETE" });
      if (r.ok) {
        toast({ title: "Đã xóa khách hàng" });
        onDeleted();
        onClose();
      } else {
        const e = await r.json();
        toast({ title: e.message || "Lỗi khi xóa", variant: "destructive" });
      }
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-800">
          <div>
            {loading ? (
              <div className="w-32 h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                  {data?.ten?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-base">{data?.ten}</p>
                  <p className="text-xs text-gray-400">{fmtMaKH(id)}</p>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!editing && (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" /> Sửa
                </button>
                {confirmDelete ? (
                  <div className="flex items-center gap-1">
                    <button onClick={doDelete} disabled={deleting} className="px-3 py-1.5 text-xs font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors">
                      {deleting ? "Đang xóa..." : "Xác nhận xóa"}
                    </button>
                    <button onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 text-xs rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                  </button>
                )}
              </>
            )}
            {editing && (
              <>
                <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                  Lưu
                </button>
                <button onClick={() => { setEditing(false); setForm(data || {}); }} className="px-3 py-1.5 text-xs rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                  Hủy
                </button>
              </>
            )}
            <button onClick={onClose} className="ml-1 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b dark:border-gray-800">
          {(["info", "orders"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-medium transition-colors ${tab === t ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
            >
              {t === "info" ? "Thông tin" : "Đơn thuê"}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />)}
            </div>
          ) : tab === "info" ? (
            <div className="space-y-5">
              {/* Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-primary/5 dark:bg-primary/10 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-primary">{data?.so_don ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-1">Tổng đơn thuê</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/10 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-green-600">{fmtCurrency(data?.tong_chi_tieu ?? 0)}</p>
                  <p className="text-xs text-gray-500 mt-1">Tổng chi tiêu</p>
                </div>
              </div>

              {/* Fields */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Họ tên", key: "ten", icon: <User className="w-3.5 h-3.5" />, required: true },
                  { label: "SĐT", key: "sdt", icon: <Phone className="w-3.5 h-3.5" /> },
                  { label: "Email", key: "email", icon: <Mail className="w-3.5 h-3.5" /> },
                  { label: "Giới tính", key: "gioi_tinh", icon: <User className="w-3.5 h-3.5" />, select: ["Nam", "Nữ", "Khác"] },
                  { label: "Quốc tịch", key: "quoc_tich", icon: <Globe className="w-3.5 h-3.5" /> },
                  { label: "Ngày tạo", key: "ngay_tao", icon: <Calendar className="w-3.5 h-3.5" />, readOnly: true },
                ].map(({ label, key, icon, required, select, readOnly }) => (
                  <div key={key} className={key === "dia_chi" ? "col-span-2" : ""}>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                      {icon} {label}
                    </label>
                    {editing && !readOnly ? (
                      select ? (
                        <select
                          value={(form as any)[key] || ""}
                          onChange={e => setForm(f => ({ ...f, [key]: e.target.value || null }))}
                          className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                        >
                          <option value="">— Chọn —</option>
                          {select.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={(form as any)[key] || ""}
                          onChange={e => setForm(f => ({ ...f, [key]: e.target.value || null }))}
                          className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                      )
                    ) : (
                      <p className="text-sm text-gray-900 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                        {key === "ngay_tao" ? fmtDate((data as any)?.[key]) : ((data as any)?.[key] || "—")}
                      </p>
                    )}
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Địa chỉ
                  </label>
                  {editing ? (
                    <textarea
                      rows={2}
                      value={form.dia_chi || ""}
                      onChange={e => setForm(f => ({ ...f, dia_chi: e.target.value || null }))}
                      className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded-xl">{data?.dia_chi || "—"}</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {data?.don_thue?.length === 0 ? (
                <div className="text-center py-10 text-sm text-gray-400">Khách hàng chưa có đơn thuê nào</div>
              ) : (
                data?.don_thue?.map(order => {
                  const status = ORDER_STATUS[order.trang_thai || ""] || { label: order.trang_thai, cls: "bg-gray-100 text-gray-600" };
                  return (
                    <div key={order.id_don} className="flex items-center justify-between p-4 rounded-xl border dark:border-gray-800 hover:border-primary/30 transition-colors">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">Đơn #{order.id_don}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{fmtDate(order.ngay_tao)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-primary">{fmtCurrency(Number(order.tong_tien_du_kien || 0))}</p>
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${status.cls}`}>{status.label}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Create Customer Modal
// ═══════════════════════════════════════════════════════════════════════════
function CreateCustomerModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ ten: "", sdt: "", email: "", gioi_tinh: "", quoc_tich: "", dia_chi: "", ngay_tao: "" });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ten.trim()) { toast({ title: "Họ tên là bắt buộc", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const r = await fetch(`${API}/khachhang`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          ten: form.ten.trim(),
          ngay_tao: form.ngay_tao || undefined,
        }),
      });
      if (r.ok) {
        toast({ title: "Đã thêm khách hàng mới" });
        onCreated();
        onClose();
      } else {
        const e = await r.json();
        toast({ title: e.message || "Lỗi khi tạo", variant: "destructive" });
      }
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, key: keyof typeof form, type = "text", required = false) => (
    <div>
      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      <input
        type={type}
        required={required}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-800">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Thêm khách hàng</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {field("Họ tên khách hàng", "ten", "text", true)}
          <div className="grid grid-cols-2 gap-3">
            {field("Số điện thoại", "sdt")}
            {field("Email", "email", "email")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Giới tính</label>
              <select
                value={form.gioi_tinh}
                onChange={e => setForm(f => ({ ...f, gioi_tinh: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">— Chọn —</option>
                <option>Nam</option>
                <option>Nữ</option>
                <option>Khác</option>
              </select>
            </div>
            {field("Quốc tịch", "quoc_tich")}
          </div>
          {field("Địa chỉ", "dia_chi")}
          {field("Ngày tạo (tùy chọn)", "ngay_tao", "date")}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 text-sm rounded-xl border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 text-sm font-semibold bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              Thêm khách hàng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Create Segment Modal
// ═══════════════════════════════════════════════════════════════════════════
function CreateSegmentModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ ten: "", mo_ta: "", min_so_lan_thue: "", min_tong_tien: "" });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ten.trim()) { toast({ title: "Tên phân khúc là bắt buộc", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const r = await fetch(`${API}/khachhang/phankhuc/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (r.ok) {
        toast({ title: "Đã thêm phân khúc" });
        onCreated();
        onClose();
      } else {
        const e = await r.json();
        toast({ title: e.message || "Lỗi", variant: "destructive" });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Thêm phân khúc</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tên phân khúc <span className="text-red-500">*</span></label>
            <input type="text" required value={form.ten} onChange={e => setForm(f => ({ ...f, ten: e.target.value }))} className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Mô tả</label>
            <input type="text" value={form.mo_ta} onChange={e => setForm(f => ({ ...f, mo_ta: e.target.value }))} className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Số lần thuê tối thiểu</label>
              <input type="number" min={0} value={form.min_so_lan_thue} onChange={e => setForm(f => ({ ...f, min_so_lan_thue: e.target.value }))} className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tổng chi tiêu tối thiểu (VND)</label>
              <input type="number" min={0} value={form.min_tong_tien} onChange={e => setForm(f => ({ ...f, min_tong_tien: e.target.value }))} className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 text-sm rounded-xl border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Hủy</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 text-sm font-semibold bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Thêm phân khúc
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Segment Customer List Popup
// ═══════════════════════════════════════════════════════════════════════════
function SegmentCustomersPopup({ segment, onClose }: { segment: Segment; onClose: () => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/khachhang/phankhuc/${segment.id_phankhuc}/khach`)
      .then(r => r.json())
      .then(d => setCustomers(d.data || []))
      .finally(() => setLoading(false));
  }, [segment.id_phankhuc]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-800">
          <div>
            <p className="font-semibold text-gray-900 dark:text-white">{segment.ten}</p>
            <p className="text-xs text-gray-400">{segment.so_khach} khách hàng</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto divide-y dark:divide-gray-800">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : customers.length === 0 ? (
            <div className="text-center py-12 text-sm text-gray-400">Chưa có khách hàng trong phân khúc này</div>
          ) : (
            customers.map(c => (
              <div key={c.id_khach} className="flex items-center gap-3 px-6 py-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                  {c.ten.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{c.ten}</p>
                  <p className="text-xs text-gray-400">{fmtMaKH(c.id_khach)}{c.sdt ? ` · ${c.sdt}` : ""}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Main Page
// ═══════════════════════════════════════════════════════════════════════════
export default function KhachHangPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  // ── Customer list state ────────────────────────────────────────────
  const [tab, setTab] = useState<"customers" | "segments">("customers");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState<Stats>({ tong_khach: 0, khach_moi_thang: 0, tong_doanh_thu: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // ── Popup / modal state ────────────────────────────────────────────
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // ── Segment state ──────────────────────────────────────────────────
  const [segments, setSegments] = useState<Segment[]>([]);
  const [segLoading, setSegLoading] = useState(true);
  const [showCreateSeg, setShowCreateSeg] = useState(false);
  const [segPopup, setSegPopup] = useState<Segment | null>(null);
  const [running, setRunning] = useState(false);

  // ── Load customers ─────────────────────────────────────────────────
  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      const r = await fetch(`${API}/khachhang?${params}`);
      const d = await r.json();
      setCustomers(d.data || []);
      setTotalPages(d.total_pages || 1);
      setTotal(d.total || 0);
      if (d.stats) setStats(d.stats);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  // ── Load segments ──────────────────────────────────────────────────
  const loadSegments = useCallback(async () => {
    setSegLoading(true);
    try {
      const r = await fetch(`${API}/khachhang/phankhuc/list`);
      const d = await r.json();
      setSegments(d.data || []);
    } finally {
      setSegLoading(false);
    }
  }, []);

  useEffect(() => { if (tab === "segments") loadSegments(); }, [tab, loadSegments]);

  const runSegmentation = async () => {
    setRunning(true);
    try {
      const r = await fetch(`${API}/khachhang/phankhuc/run`, { method: "POST" });
      const d = await r.json();
      if (r.ok) {
        toast({ title: `Phân khúc hoàn tất — ${d.assigned} khách được cập nhật` });
        loadSegments();
        loadCustomers();
      } else {
        toast({ title: "Lỗi khi chạy phân khúc", variant: "destructive" });
      }
    } finally {
      setRunning(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const segmentColors = [
    "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ── Page Header ── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Quản lý khách hàng</h1>
            <p className="text-sm text-gray-500 mt-0.5">Danh sách và phân khúc khách hàng</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Thêm khách hàng
          </button>
        </div>

        {/* ── Stats Cards ── */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.tong_khach.toLocaleString("vi-VN")}</p>
              <p className="text-xs text-gray-500 mt-0.5">Tổng khách hàng</p>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-50 dark:bg-green-900/20 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.khach_moi_thang.toLocaleString("vi-VN")}</p>
              <p className="text-xs text-gray-500 mt-0.5">Khách mới tháng này</p>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{fmtCurrency(stats.tong_doanh_thu)}</p>
              <p className="text-xs text-gray-500 mt-0.5">Tổng doanh thu</p>
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 overflow-hidden">
          <div className="flex border-b dark:border-gray-800">
            <button
              onClick={() => setTab("customers")}
              className={`px-6 py-4 text-sm font-medium transition-colors flex items-center gap-2 ${tab === "customers" ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
            >
              <Users className="w-4 h-4" /> Thông tin khách hàng
            </button>
            <button
              onClick={() => setTab("segments")}
              className={`px-6 py-4 text-sm font-medium transition-colors flex items-center gap-2 ${tab === "segments" ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
            >
              <Tag className="w-4 h-4" /> Phân khúc khách hàng
            </button>
          </div>

          {/* ── Customer Tab ── */}
          {tab === "customers" && (
            <div>
              {/* Search bar */}
              <div className="px-6 py-4 border-b dark:border-gray-800">
                <form onSubmit={handleSearch} className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên, SĐT, email..."
                      value={searchInput}
                      onChange={e => setSearchInput(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary/90 transition-colors">
                    Tìm
                  </button>
                  {search && (
                    <button type="button" onClick={() => { setSearch(""); setSearchInput(""); setPage(1); }} className="px-4 py-2 border dark:border-gray-700 text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      Xóa lọc
                    </button>
                  )}
                </form>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                      {["STT", "Ngày tạo", "Mã KH", "Tên khách hàng", "SĐT", "Email", "Giới tính", "Quốc tịch", "Địa chỉ", "Số đơn", "Tổng chi tiêu"].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      [...Array(6)].map((_, i) => (
                        <tr key={i} className="border-b dark:border-gray-800">
                          {[...Array(11)].map((_, j) => (
                            <td key={j} className="px-4 py-3">
                              <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" style={{ width: j === 3 ? "140px" : "80px" }} />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : customers.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="text-center py-16 text-sm text-gray-400">
                          {search ? "Không tìm thấy khách hàng phù hợp" : "Chưa có khách hàng nào"}
                        </td>
                      </tr>
                    ) : (
                      customers.map((c, i) => (
                        <tr
                          key={c.id_khach}
                          onClick={() => setSelectedId(c.id_khach)}
                          className="border-b dark:border-gray-800 hover:bg-primary/5 dark:hover:bg-primary/5 cursor-pointer transition-colors group"
                        >
                          <td className="px-4 py-3 text-gray-400">{(page - 1) * 20 + i + 1}</td>
                          <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{fmtDate(c.ngay_tao)}</td>
                          <td className="px-4 py-3 font-mono text-xs text-primary font-semibold">{fmtMaKH(c.id_khach)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                                {c.ten.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium text-gray-900 dark:text-white whitespace-nowrap group-hover:text-primary transition-colors">{c.ten}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">{c.sdt || "—"}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.email || "—"}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.gioi_tinh || "—"}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.quoc_tich || "—"}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-[140px] truncate">{c.dia_chi || "—"}</td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-gray-900 dark:text-white">{c.so_don}</span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">{fmtCurrency(c.tong_chi_tieu)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t dark:border-gray-800">
                  <p className="text-sm text-gray-500">{total.toLocaleString("vi-VN")} khách hàng</p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-2 rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-gray-600 dark:text-gray-300 px-2">Trang {page} / {totalPages}</span>
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="p-2 rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Segments Tab ── */}
          {tab === "segments" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Phân khúc khách hàng</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Tự động gán phân khúc dựa trên số đơn và chi tiêu</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowCreateSeg(true)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium border dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Thêm phân khúc
                  </button>
                  <button
                    onClick={runSegmentation}
                    disabled={running}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
                  >
                    {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    Phân khúc khách hàng
                  </button>
                </div>
              </div>

              {segLoading ? (
                <div className="grid grid-cols-2 gap-4">
                  {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse" />)}
                </div>
              ) : segments.length === 0 ? (
                <div className="text-center py-16 text-sm text-gray-400">
                  <Tag className="w-10 h-10 mx-auto mb-3 text-gray-200 dark:text-gray-700" />
                  Chưa có phân khúc nào. Bấm "Thêm phân khúc" để tạo mới.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {segments.map((seg, idx) => (
                    <div key={seg.id_phankhuc} className="rounded-2xl border dark:border-gray-800 p-5 hover:border-primary/30 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded-lg ${segmentColors[idx % segmentColors.length]}`}>
                            {seg.ten}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-gray-900 dark:text-white">{seg.so_khach}</p>
                          <p className="text-xs text-gray-400">khách hàng</p>
                        </div>
                      </div>
                      {seg.mo_ta && <p className="text-xs text-gray-500 mb-3">{seg.mo_ta}</p>}
                      <div className="space-y-1.5">
                        {seg.min_so_lan_thue !== null && (
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                            Số đơn tối thiểu: <span className="font-semibold text-gray-700 dark:text-gray-300">{seg.min_so_lan_thue}</span>
                          </div>
                        )}
                        {seg.min_tong_tien !== null && (
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <DollarSign className="w-3.5 h-3.5 shrink-0" />
                            Chi tiêu tối thiểu: <span className="font-semibold text-gray-700 dark:text-gray-300">{fmtCurrency(Number(seg.min_tong_tien))}</span>
                          </div>
                        )}
                        {seg.min_so_lan_thue === null && seg.min_tong_tien === null && (
                          <p className="text-xs text-gray-400 italic">Không có điều kiện</p>
                        )}
                      </div>
                      <button
                        onClick={() => setSegPopup(seg)}
                        className="mt-4 w-full py-2 text-xs font-medium border dark:border-gray-700 rounded-xl hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-colors"
                      >
                        Xem danh sách khách →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Modals & Popups ── */}
      {selectedId !== null && (
        <CustomerDetailPopup
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onDeleted={loadCustomers}
        />
      )}
      {showCreate && (
        <CreateCustomerModal
          onClose={() => setShowCreate(false)}
          onCreated={loadCustomers}
        />
      )}
      {showCreateSeg && (
        <CreateSegmentModal
          onClose={() => setShowCreateSeg(false)}
          onCreated={loadSegments}
        />
      )}
      {segPopup && (
        <SegmentCustomersPopup
          segment={segPopup}
          onClose={() => setSegPopup(null)}
        />
      )}
    </div>
  );
}
