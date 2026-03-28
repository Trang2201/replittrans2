import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import AdminShell from "@/components/admin-shell";
import {
  ArrowLeft, RefreshCw, CreditCard, Calculator, X,
  FileText, ClipboardList, User, Bike, Calendar, DollarSign,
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
  return new Date(d).toLocaleDateString("vi-VN");
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  chua_ky:        { label: "Chờ ký",          cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  da_ky:          { label: "Đã ký",            cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  da_hoan_thanh:  { label: "Đã hoàn thành",    cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  nhap:           { label: "Nháp",             cls: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
  cho_thanh_toan: { label: "Chờ thanh toán",   cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  da_thanh_toan:  { label: "Đã thanh toán",    cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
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

const LOAI_LABEL: Record<string, string> = {
  tien_coc: "Tiền cọc",
  thanh_toan: "Thanh toán thêm",
  hoan_tien: "Hoàn tiền",
};

function InvoicePayModal({ invoice, onClose, onDone }: { invoice: any; onClose: () => void; onDone: () => void }) {
  const [method, setMethod] = useState("offline");
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      await authFetch(`${API}/hoadon/${invoice.id_hoadon}/thanh-toan`, "POST", { loai_thanh_toan: method });
      onDone();
      onClose();
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">Xác nhận thanh toán</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Mã hóa đơn:</span><strong className="font-mono text-primary">{invoice.ma_hoadon}</strong></div>
            <div className="flex justify-between"><span className="text-gray-500">Loại:</span><strong>{LOAI_LABEL[invoice.loai] || invoice.loai || "—"}</strong></div>
            <div className="flex justify-between items-center"><span className="text-gray-500">Số tiền:</span><strong className="text-xl text-primary">{fmtCurrency(invoice.so_tien)}</strong></div>
            {invoice.ghi_chu && <p className="text-xs text-gray-400 border-t dark:border-gray-600 pt-2">{invoice.ghi_chu}</p>}
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Phương thức thanh toán</label>
            <select className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              value={method} onChange={e => setMethod(e.target.value)}>
              <option value="offline">Tiền mặt</option>
              <option value="online">Chuyển khoản</option>
              <option value="the">Thẻ ngân hàng</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={onClose}>Hủy</Btn>
            <Btn onClick={handlePay} disabled={loading}>
              <CreditCard className="w-4 h-4" />{loading ? "Đang xử lý…" : "Xác nhận"}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function InvoicesTab({ contract }: { contract: any; onRefresh: () => void }) {
  const [, setLocation] = useLocation();
  const hoadon: any[] = contract.hoa_don || [];

  return (
    <div>
      {hoadon.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Chưa có hóa đơn nào</p>
        </div>
      ) : (
        <div className="space-y-2">
          {hoadon.map((h: any) => (
            <div key={h.id_hoadon}
              className="flex items-center justify-between bg-white dark:bg-gray-800/50 border dark:border-gray-700 rounded-xl p-4 hover:border-primary/40 transition-colors cursor-pointer"
              onClick={() => setLocation(`/admin/invoices/${h.id_hoadon}`)}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">{h.ma_hoadon}</span>
                  <span className="text-xs text-gray-400">{LOAI_LABEL[h.loai] || h.loai || "—"}</span>
                </div>
                {h.ghi_chu && <p className="text-xs text-gray-400 mt-0.5 max-w-sm truncate">{h.ghi_chu}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{fmtDate(h.thoi_gian)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{fmtCurrency(Number(h.so_tien))}</span>
                <Badge status={h.trang_thai} />
                <Btn size="sm" onClick={e => { e.stopPropagation(); setLocation(`/admin/invoices/${h.id_hoadon}`); }}>
                  Xem chi tiết
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChecklistTab({ contract, onRefresh }: { contract: any; onRefresh: () => void }) {
  const [missing, setMissing] = useState<Record<number, boolean>>({});
  const [damaged, setDamaged] = useState<Record<number, boolean>>({});
  const [missingCost, setMissingCost] = useState<Record<number, string>>({});
  const [damagedCost, setDamagedCost] = useState<Record<number, string>>({});
  const [xeCost, setXeCost] = useState("");
  const [treHan, setTreHan] = useState("");
  const [giaHan, setGiaHan] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const phuKien: any[] = contract.phu_kien || [];
  const fmtV = (n: number) => n.toLocaleString("vi-VN") + "đ";

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const phu_kien_thieu = phuKien
        .filter(p => missing[p.id_phukien])
        .map(p => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(missingCost[p.id_phukien] || 0) }));
      const phu_kien_hu = phuKien
        .filter(p => damaged[p.id_phukien])
        .map(p => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(damagedCost[p.id_phukien] || 0) }));

      const res = await authFetch(`${API}/hopdong/${contract.id_hopdong}/tinh-tien`, "POST", {
        phu_kien_thieu,
        phu_kien_hu,
        thiet_hai_xe: Number(xeCost || 0),
        phi_tre_han: Number(treHan || 0),
        phi_gia_han: Number(giaHan || 0),
      });
      const data = await res.json();
      setResult(data);
      onRefresh();
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      {phuKien.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Kiểm tra phụ kiện</h3>
          <div className="border dark:border-gray-700 rounded-xl divide-y dark:divide-gray-700 overflow-hidden">
            {phuKien.map((pk: any) => (
              <div key={pk.id_phukien} className="px-4 py-3 bg-white dark:bg-gray-800 flex items-center gap-4 flex-wrap">
                <span className="text-sm flex-1 min-w-[140px] text-gray-800 dark:text-gray-200">{pk.ten_phu_kien}</span>
                <label className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 cursor-pointer select-none">
                  <input type="checkbox" className="rounded accent-amber-500"
                    checked={!!missing[pk.id_phukien]}
                    onChange={e => setMissing(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                  Thiếu
                </label>
                {missing[pk.id_phukien] && (
                  <input type="number" min="0" placeholder="Phí (đ)"
                    className="w-28 text-xs border dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700 dark:text-white focus:outline-none"
                    value={missingCost[pk.id_phukien] || ""}
                    onChange={e => setMissingCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
                )}
                <label className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 cursor-pointer select-none">
                  <input type="checkbox" className="rounded accent-red-500"
                    checked={!!damaged[pk.id_phukien]}
                    onChange={e => setDamaged(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                  Hư hỏng
                </label>
                {damaged[pk.id_phukien] && (
                  <input type="number" min="0" placeholder="Phí (đ)"
                    className="w-28 text-xs border dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700 dark:text-white focus:outline-none"
                    value={damagedCost[pk.id_phukien] || ""}
                    onChange={e => setDamagedCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-sm text-gray-400 text-center">
          Xe này không có phụ kiện ghi nhận
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Chi phí phát sinh</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Thiệt hại xe (đ)", value: xeCost, set: setXeCost },
            { label: "Phí trễ hạn (đ)", value: treHan, set: setTreHan },
            { label: "Phí gia hạn (đ)", value: giaHan, set: setGiaHan },
          ].map(f => (
            <div key={f.label}>
              <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
              <input type="number" min="0" placeholder="0"
                className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                value={f.value} onChange={e => f.set(e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      {result && (
        <div className={`rounded-xl p-4 border ${
          result.hoa_don?.loai === "hoan_tien"
            ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300"
            : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
        }`}>
          <p className="font-semibold text-sm">
            {result.hoa_don?.loai === "hoan_tien" ? "Hoàn tiền cho khách" : "Khách cần thanh toán thêm"}
          </p>
          <p className="text-2xl font-bold mt-1">{fmtV(Number(result.hoa_don?.so_tien || 0))}</p>
          {result.hoa_don && (
            <p className="text-xs opacity-70 mt-1">
              Mã hóa đơn: <strong>{result.hoa_don.ma_hoadon}</strong> — đã tạo trong tab Hóa đơn
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Btn onClick={handleCalculate} disabled={loading}>
          {loading
            ? <><div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />Đang tính…</>
            : <><Calculator className="w-4 h-4" />Tính tiền &amp; Tạo hóa đơn</>
          }
        </Btn>
      </div>
    </div>
  );
}

const TABS = [
  { id: "hoadon" as const, label: "Hóa đơn", icon: FileText },
  { id: "checklist" as const, label: "Checklist trả xe", icon: ClipboardList },
];

export default function ContractDetailPage() {
  const [, params] = useRoute("/admin/contracts/:id");
  const [, setLocation] = useLocation();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"hoadon" | "checklist">("hoadon");

  const id = params?.id;

  const loadContract = async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await authFetch(`${API}/hopdong/${id}`);
      if (!res.ok) {
        setError("Không tìm thấy hợp đồng");
        return;
      }
      setContract(await res.json());
    } catch {
      setError("Không thể tải dữ liệu hợp đồng");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); return; }
    loadContract();
  }, [id, isAuthenticated]);

  const headerContent = (
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <button
        onClick={() => setLocation("/admin/hop-dong")}
        className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors flex-shrink-0">
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:block">Quay lại danh sách</span>
      </button>
      <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
      <span className="text-xs text-gray-400 flex-shrink-0">Hợp đồng</span>
      <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">/</span>
      <span className="text-sm font-semibold truncate">{contract?.ma_hopdong || `#${id}`}</span>
      <div className="flex-1" />
      <button onClick={loadContract} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0">
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <AdminShell activeSlug="hop-dong" headerContent={headerContent}>
      <div className="p-6 max-w-4xl mx-auto">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-gray-400 mb-4">{error}</p>
            <Btn variant="secondary" onClick={() => setLocation("/admin/hop-dong")}>
              <ArrowLeft className="w-4 h-4" />Quay lại danh sách
            </Btn>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold">{contract.ma_hopdong}</h1>
                  <Badge status={contract.trang_thai} />
                </div>
                <button
                  onClick={() => setLocation(`/admin/orders/${contract.id_don}`)}
                  className="text-sm text-primary underline hover:text-primary/70 mt-1 font-mono transition-colors">
                  DH{String(contract.id_don).padStart(5, "0")}
                </button>
              </div>
              <button
                onClick={() => setLocation("/admin/hop-dong")}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary transition-colors flex-shrink-0 border dark:border-gray-700 rounded-lg px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800">
                <ArrowLeft className="w-4 h-4" />
                Quay lại danh sách
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Khách hàng</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Tên:</dt><dd className="font-medium">{contract.ten_khach || "—"}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">SĐT:</dt><dd className="font-medium">{contract.sdt_khach || "—"}</dd></div>
                  {contract.email_khach && <div className="flex justify-between"><dt className="text-gray-500">Email:</dt><dd className="font-medium truncate max-w-[160px]">{contract.email_khach}</dd></div>}
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Bike className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Xe thuê</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Tên xe:</dt><dd className="font-medium">{contract.ten_xe || "—"}</dd></div>
                  {contract.bien_so && <div className="flex justify-between"><dt className="text-gray-500">Biển số:</dt><dd className="font-mono font-medium">{contract.bien_so}</dd></div>}
                  {contract.hang_xe && <div className="flex justify-between"><dt className="text-gray-500">Hãng:</dt><dd className="font-medium">{contract.hang_xe}</dd></div>}
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Thời gian</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Ngày tạo HĐ:</dt><dd className="font-medium">{fmtDate(contract.ngay_tao)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Ngày thuê:</dt><dd className="font-medium">{fmtDate(contract.ngay_thue)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Ngày trả:</dt><dd className="font-medium">{fmtDate(contract.ngay_tra)}</dd></div>
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Tài chính</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Tổng dự kiến:</dt><dd className="font-medium">{fmtCurrency(Number(contract.tong_tien) || 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Tiền cọc:</dt><dd className="font-medium text-primary">{fmtCurrency(Number(contract.tien_coc) || 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Số hóa đơn:</dt><dd className="font-medium">{(contract.hoa_don || []).length}</dd></div>
                </dl>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 overflow-hidden">
              <div className="flex border-b dark:border-gray-800">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setActiveTab(t.id)}
                    className={`flex items-center gap-2 px-6 py-3.5 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === t.id
                        ? "border-primary text-primary"
                        : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    }`}>
                    <t.icon className="w-4 h-4" />{t.label}
                  </button>
                ))}
              </div>
              <div className="p-6">
                {activeTab === "hoadon"    && <InvoicesTab contract={contract} onRefresh={loadContract} />}
                {activeTab === "checklist" && <ChecklistTab contract={contract} onRefresh={loadContract} />}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
