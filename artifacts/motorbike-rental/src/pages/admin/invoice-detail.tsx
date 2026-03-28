import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import AdminShell from "@/components/admin-shell";
import {
  ArrowLeft, RefreshCw, CreditCard, Receipt,
  User, Calendar, DollarSign, FileText, CheckCircle, Clock, FileSignature,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function authFetch(path: string, method = "GET", body?: any) {
  const token = localStorage.getItem("token");
  return fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}
function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  nhap:          { label: "Nháp",           cls: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
  cho_thanh_toan:{ label: "Chờ thanh toán", cls: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  da_thanh_toan: { label: "Đã thanh toán",  cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

const LOAI_LABEL: Record<string, string> = {
  tien_coc: "Tiền cọc",
  thanh_toan: "Thanh toán thêm",
  hoan_tien: "Hoàn tiền",
};

const LOAI_THANH_TOAN_LABEL: Record<string, string> = {
  offline: "Tiền mặt",
  online: "Chuyển khoản",
  the: "Thẻ ngân hàng",
  tien_coc: "Tiền cọc",
};

function Badge({ status }: { status: string }) {
  const s = STATUS_MAP[status] || { label: status, cls: "bg-gray-100 text-gray-600" };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-40">
      <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = "primary", size = "md", className = "" }: any) {
  const base = "inline-flex items-center gap-1.5 font-medium rounded-lg transition-all focus:outline-none disabled:opacity-50 cursor-pointer";
  const sizes: Record<string, string> = { sm: "px-2.5 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants: Record<string, string> = {
    primary:   "bg-primary text-black hover:bg-primary/90",
    secondary: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600",
    danger:    "bg-red-500 text-white hover:bg-red-600",
    ghost:     "bg-transparent text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800",
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

export default function InvoiceDetailPage() {
  const [, params] = useRoute("/admin/invoices/:id");
  const [, setLocation] = useLocation();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);

  const id = params?.id;

  const loadInvoice = async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await authFetch(`${API}/hoadon/${id}`);
      if (!res.ok) { setError("Không tìm thấy hóa đơn"); return; }
      setInvoice(await res.json());
    } catch {
      setError("Không thể tải dữ liệu hóa đơn");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); return; }
    loadInvoice();
  }, [id, isAuthenticated]);

  const handleStatusChange = async (trang_thai: string) => {
    if (!invoice) return;
    setStatusLoading(true);
    try {
      await authFetch(`${API}/hoadon/${id}/trang-thai`, "PUT", { trang_thai });
      await loadInvoice();
    } finally { setStatusLoading(false); }
  };

  const handleMarkPaid = async () => {
    if (!invoice) return;
    setStatusLoading(true);
    try {
      await authFetch(`${API}/hoadon/${id}/thanh-toan`, "POST", { loai_thanh_toan: "offline" });
      await loadInvoice();
    } finally { setStatusLoading(false); }
  };

  const headerContent = (
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <button
        onClick={() => setLocation("/admin/hoa-don")}
        className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors flex-shrink-0">
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:block">Quay lại danh sách</span>
      </button>
      <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
      <span className="text-xs text-gray-400 flex-shrink-0">Hóa đơn</span>
      <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">/</span>
      <span className="text-sm font-semibold truncate">{invoice?.ma_hoadon || `#${id}`}</span>
      <div className="flex-1" />
      <button onClick={loadInvoice} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0">
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <AdminShell activeSlug="hoa-don" headerContent={headerContent}>
      <div className="p-6 max-w-3xl mx-auto">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-gray-400 mb-4">{error}</p>
            <Btn variant="secondary" onClick={() => setLocation("/admin/hoa-don")}>
              <ArrowLeft className="w-4 h-4" />Quay lại danh sách
            </Btn>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold font-mono">{invoice.ma_hoadon}</h1>
                  <Badge status={invoice.trang_thai} />
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Hợp đồng:{" "}
                  <button
                    onClick={() => setLocation(`/admin/contracts/${invoice.id_hopdong}`)}
                    className="text-primary underline hover:text-primary/70 font-mono font-medium transition-colors">
                    {invoice.ma_hopdong}
                  </button>
                  {invoice.id_don && (
                    <>
                      {" · "}Đơn thuê:{" "}
                      <button
                        onClick={() => setLocation(`/admin/orders/${invoice.id_don}`)}
                        className="text-primary underline hover:text-primary/70 font-mono font-medium transition-colors">
                        DH{String(invoice.id_don).padStart(5, "0")}
                      </button>
                    </>
                  )}
                </p>
              </div>
              <Btn variant="secondary" onClick={() => setLocation("/admin/hoa-don")}>
                <ArrowLeft className="w-4 h-4" />Quay lại
              </Btn>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Receipt className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Thông tin hóa đơn</span>
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Mã hóa đơn</dt>
                    <dd className="font-mono font-bold text-gray-900 dark:text-white">{invoice.ma_hoadon}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Loại</dt>
                    <dd className="font-medium">{LOAI_LABEL[invoice.loai] || invoice.loai || "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Phương thức</dt>
                    <dd className="font-medium">{LOAI_THANH_TOAN_LABEL[invoice.loai_thanh_toan] || invoice.loai_thanh_toan || "—"}</dd>
                  </div>
                  {invoice.ghi_chu && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">Ghi chú</dt>
                      <dd className="font-medium max-w-[160px] text-right">{invoice.ghi_chu}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Tài chính</span>
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                    <dt className="text-gray-500">Số tiền</dt>
                    <dd className="text-2xl font-bold text-primary">{fmtCurrency(invoice.so_tien)}</dd>
                  </div>
                  <div className="flex justify-between items-center">
                    <dt className="text-gray-500">Trạng thái</dt>
                    <dd>
                      <select
                        value={invoice.trang_thai}
                        disabled={statusLoading}
                        onChange={e => handleStatusChange(e.target.value)}
                        className="text-xs rounded-lg px-2 py-1 border dark:border-gray-600 bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary/40 disabled:opacity-50">
                        <option value="nhap">Nháp</option>
                        <option value="cho_thanh_toan">Chờ thanh toán</option>
                        <option value="da_thanh_toan">Đã thanh toán</option>
                      </select>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Khách hàng</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Tên</dt><dd className="font-medium">{invoice.ten_khach || "—"}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">SĐT</dt><dd className="font-medium">{invoice.sdt_khach || "—"}</dd></div>
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Thời gian</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Ngày tạo</dt><dd className="font-medium">{fmtDate(invoice.thoi_gian)}</dd></div>
                </dl>
              </div>
            </div>

            {invoice.trang_thai === "cho_thanh_toan" && (
              <div className="flex gap-3 justify-end">
                <Btn onClick={handleMarkPaid} disabled={statusLoading}>
                  <CheckCircle className="w-4 h-4" />
                  {statusLoading ? "Đang xử lý…" : "Xác nhận đã thanh toán"}
                </Btn>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
