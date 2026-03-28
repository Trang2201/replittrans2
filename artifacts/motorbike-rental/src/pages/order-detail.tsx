import { useRef, useState, useEffect, useCallback } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useParams, Link } from "wouter";
import { useGetDonThue, useUpdateDonThueTrangThai } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { format } from "date-fns";
import {
  Loader2, ArrowLeft, CheckCircle, Receipt, FileSignature, RotateCcw, Eye,
  Save, X, Calendar, MapPin, CreditCard, Banknote, QrCode, FileText, PenLine,
  User, History, ClipboardList, Clock, Check, Ban, Bike, Phone, Mail, IdCard,
  Home, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const formatDate = (val: string | null | undefined) => {
  if (!val) return "N/A";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "N/A" : format(d, "dd/MM/yyyy");
};

const formatDateTime = (val: string | null | undefined) => {
  if (!val) return "N/A";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "N/A" : format(d, "dd/MM/yyyy HH:mm");
};

const fmtMoney = (v: number) => (v || 0).toLocaleString("vi-VN") + "đ";

const STATUS_LABELS: Record<string, string> = {
  cho_xac_nhan: "Chờ xác nhận", da_xac_nhan: "Đã xác nhận",
  cho_ky_hop_dong: "Chờ ký HĐ", cho_nhan_xe: "Chờ nhận xe",
  dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", hoan_thanh: "Hoàn thành",
  da_huy: "Đã hủy", huy: "Đã hủy",
};

// ===== STAFF: Doc config types & defaults =====
interface ToggleSet {
  cua_hang: boolean; ngay_giao: boolean; so_dien_thoai: boolean; ghi_chu_don_hang: boolean;
  ten_khach_hang: boolean; dia_chi: boolean; ngay_thue: boolean;
}
interface DocConfig {
  ten: string; toggles: ToggleSet; noi_dung: string; chinh_sach: string; loi_cam_on: string;
}
const DEFAULT_HOA_DON: DocConfig = {
  ten: "Hóa Đơn Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  noi_dung: "<p>Cảm ơn quý khách đã tin tưởng sử dụng dịch vụ thuê xe của chúng tôi.</p>",
  chinh_sach: "<p>1. Khách hàng cần xuất trình CCCD/CMND hợp lệ khi nhận xe.</p><p>2. Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ.</p>",
  loi_cam_on: "<p>Chân thành cảm ơn quý khách! Hẹn gặp lại lần sau.</p>",
};
const DEFAULT_HOP_DONG: DocConfig = {
  ten: "Hợp Đồng Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  noi_dung: "<p>Hai bên thống nhất ký kết hợp đồng thuê xe với các điều khoản sau đây.</p>",
  chinh_sach: "<p>Điều 1: Bên A đồng ý cho bên B thuê xe theo thông tin trên hợp đồng.</p><p>Điều 2: Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p>",
  loi_cam_on: "<p>Hợp đồng này được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau.</p>",
};
const LEFT_TOGGLES: { key: keyof ToggleSet; label: string }[] = [
  { key: "cua_hang", label: "Cửa hàng" }, { key: "ngay_giao", label: "Ngày giao" },
  { key: "so_dien_thoai", label: "Số điện thoại" }, { key: "ghi_chu_don_hang", label: "Ghi chú đơn hàng" },
];
const RIGHT_TOGGLES: { key: keyof ToggleSet; label: string }[] = [
  { key: "ten_khach_hang", label: "Tên khách hàng" }, { key: "dia_chi", label: "Địa chỉ" }, { key: "ngay_thue", label: "Ngày thuê" },
];
const STORAGE_KEY = (id: number) => `order-doc-config-${id}`;

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <div onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full transition-colors relative flex-shrink-0 ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}>
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : "translate-x-0"}`} />
      </div>
      <span className="text-sm text-foreground">{label}</span>
    </label>
  );
}

function RichEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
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
  const BtnTool = ({ cmd, children }: { cmd: string; children: React.ReactNode }) => (
    <button type="button" onMouseDown={e => { e.preventDefault(); exec(cmd); }}
      className="px-2 py-1 rounded text-xs font-medium hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
      {children}
    </button>
  );
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-muted/40 border-b border-border">
        <BtnTool cmd="bold"><strong>B</strong></BtnTool>
        <BtnTool cmd="italic"><em>I</em></BtnTool>
        <BtnTool cmd="underline"><u>U</u></BtnTool>
        <div className="w-px h-4 bg-border mx-1" />
        <BtnTool cmd="insertUnorderedList">• Danh sách</BtnTool>
        <BtnTool cmd="removeFormat">Xóa định dạng</BtnTool>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning
        onInput={() => ref.current && onChange(ref.current.innerHTML)}
        onBlur={() => ref.current && onChange(ref.current.innerHTML)}
        className="min-h-[80px] p-3 text-sm outline-none bg-background text-foreground leading-relaxed [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-4"
      />
    </div>
  );
}

function DocTab({ order, docType, config, onChange, onReset, onSave }: {
  order: any; docType: "hoa_don" | "hop_dong"; config: DocConfig;
  onChange: (c: DocConfig) => void; onReset: () => void; onSave: () => void;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const o = order;
  const ct = o.chi_tiet?.[0];
  const k = o.khach_hang;

  const setToggle = (key: keyof ToggleSet, val: boolean) =>
    onChange({ ...config, toggles: { ...config.toggles, [key]: val } });

  const preview = (
    <div className="font-serif text-sm leading-relaxed space-y-4 p-6 bg-white text-black rounded-xl border border-border/50">
      <div className="text-center space-y-1 pb-3 border-b border-gray-200">
        {config.toggles.cua_hang && <p className="font-bold text-base uppercase tracking-wide">MotoRent</p>}
        {config.toggles.so_dien_thoai && <p className="text-xs text-gray-500">0905 123 456 | motoRent@email.com</p>}
        <p className="font-bold text-lg uppercase mt-2">{config.ten}</p>
        <p className="text-xs text-gray-500">Mã đơn: #{o.id_don?.toString().padStart(5, "0")}</p>
        {config.toggles.ngay_giao && <p className="text-xs text-gray-500">Ngày in: {format(new Date(), "dd/MM/yyyy")}</p>}
      </div>
      {(config.toggles.ten_khach_hang || config.toggles.dia_chi || config.toggles.ngay_thue) && (
        <div className="space-y-1.5">
          {config.toggles.ten_khach_hang && <div className="flex justify-between text-xs"><span className="text-gray-500">Khách hàng:</span><span className="font-medium">{k?.ten || "—"}</span></div>}
          {config.toggles.ten_khach_hang && <div className="flex justify-between text-xs"><span className="text-gray-500">SĐT:</span><span>{k?.sdt || "—"}</span></div>}
          {config.toggles.dia_chi && <div className="flex justify-between text-xs"><span className="text-gray-500">Địa chỉ:</span><span>{k?.dia_chi || "—"}</span></div>}
          {config.toggles.ngay_thue && <div className="flex justify-between text-xs"><span className="text-gray-500">Ngày thuê:</span><span>{formatDateTime(ct?.ngay_thue)}</span></div>}
          {config.toggles.ngay_thue && <div className="flex justify-between text-xs"><span className="text-gray-500">Ngày trả:</span><span>{formatDateTime(ct?.ngay_tra)}</span></div>}
        </div>
      )}
      {ct?.xe && (
        <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1">
          <p className="font-semibold">{ct.xe.ten_xe} ({ct.xe.bien_so})</p>
          <div className="flex justify-between"><span className="text-gray-500">Đơn giá:</span><span>{fmtMoney(Number(ct.gia_thue || ct.xe.gia_thue || 0))}</span></div>
          <div className="flex justify-between font-bold pt-1 border-t border-gray-200 mt-1"><span>Tổng tiền:</span><span>{fmtMoney(Number(o.tong_tien_du_kien || 0))}</span></div>
          <div className="flex justify-between text-orange-600"><span>Tiền cọc:</span><span>{fmtMoney(Number(o.tien_coc || 0))}</span></div>
        </div>
      )}
      {config.noi_dung && <div className="text-xs text-gray-600 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: config.noi_dung }} />}
      {config.chinh_sach && <div className="text-xs text-gray-600 border-t border-gray-100 pt-3 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: config.chinh_sach }} />}
      {config.loi_cam_on && docType === "hop_dong" && (
        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-gray-200 text-xs text-center">
          <div><p className="font-semibold mb-8">BÊN A (Cho thuê)</p><div className="border-t border-gray-400 pt-1 text-gray-500">Ký tên</div></div>
          <div><p className="font-semibold mb-8">BÊN B (Thuê xe)</p><div className="border-t border-gray-400 pt-1 text-gray-500">Ký tên</div></div>
        </div>
      )}
      {docType === "hoa_don" && config.loi_cam_on && (
        <div className="text-center text-xs text-gray-500 border-t border-gray-100 pt-3 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: config.loi_cam_on }} />
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-foreground text-sm">{config.ten}</h3>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => setShowPreview(v => !v)}>
            <Eye className="w-3.5 h-3.5" />{showPreview ? "Ẩn xem trước" : "Xem trước"}
          </Button>
          <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={onReset}>
            <RotateCcw className="w-3 h-3" />Đặt lại
          </Button>
          <Button type="button" size="sm" className="gap-1.5 text-xs" onClick={onSave}>
            <Save className="w-3.5 h-3.5" />Lưu
          </Button>
        </div>
      </div>

      {showPreview && preview}

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Tên tài liệu</p>
        <input value={config.ten} onChange={e => onChange({ ...config, ten: e.target.value })}
          className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Thông tin bên trái</p>
          {LEFT_TOGGLES.map(t => <Toggle key={t.key} label={t.label} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} />)}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Thông tin khách hàng</p>
          {RIGHT_TOGGLES.map(t => <Toggle key={t.key} label={t.label} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} />)}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Nội dung</p>
        <RichEditor key="noi_dung" value={config.noi_dung} onChange={v => onChange({ ...config, noi_dung: v })} />
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Chính sách / Điều khoản</p>
        <RichEditor key="chinh_sach" value={config.chinh_sach} onChange={v => onChange({ ...config, chinh_sach: v })} />
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">{docType === "hoa_don" ? "Lời cảm ơn" : "Chân trang"}</p>
        <RichEditor key="loi_cam_on" value={config.loi_cam_on} onChange={v => onChange({ ...config, loi_cam_on: v })} />
      </div>
    </div>
  );
}

// ── helpers ──────────────────────────────────────────────────────────────────
function authToken() { return localStorage.getItem("token") || sessionStorage.getItem("token") || ""; }
function apiFetch(path: string, method = "GET", body?: any) {
  return fetch(path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken()}` },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

// ── Sign contract modal ───────────────────────────────────────────────────────
function KyHopDongModal({ o, hopDong, onClose, onDone }: { o: any; hopDong: any; onClose: () => void; onDone: () => void }) {
  const ct = o.chi_tiet?.[0];
  const xe = ct?.xe;
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const CONTRACT_CONTENT = `<p>Hai bên thống nhất ký kết hợp đồng thuê xe với các điều khoản sau đây.</p>`;
  const CONTRACT_POLICY = `<p><strong>Điều 1:</strong> Bên A đồng ý cho Bên B thuê xe theo thông tin trên hợp đồng.</p><p><strong>Điều 2:</strong> Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p><p><strong>Điều 3:</strong> Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ. Bên B chịu mọi chi phí hư hỏng trong thời gian thuê.</p>`;

  const handleSign = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/hopdong/${hopDong.id_hopdong}/ky-khach`, "POST");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Ký thất bại");
      toast({ title: "Ký hợp đồng thành công" });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <PenLine className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Hợp Đồng Thuê Xe</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">
          {/* Contract content */}
          <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-foreground"
            dangerouslySetInnerHTML={{ __html: CONTRACT_CONTENT }} />

          {/* Info summary */}
          <div className="bg-secondary/20 rounded-xl p-4 space-y-2 text-sm">
            <p className="font-semibold text-foreground mb-1">Thông tin hợp đồng</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              <span className="text-muted-foreground">Khách hàng</span>
              <span className="font-medium">{o.khach_hang?.ten || "—"}</span>
              <span className="text-muted-foreground">Xe thuê</span>
              <span className="font-medium">{xe?.ten_xe || "—"}</span>
              {xe?.bien_so && (<><span className="text-muted-foreground">Biển số</span><span className="font-mono font-medium">{xe.bien_so}</span></>)}
              <span className="text-muted-foreground">Ngày thuê</span>
              <span className="font-medium">{formatDateTime(ct?.ngay_thue)}</span>
              <span className="text-muted-foreground">Ngày trả</span>
              <span className="font-medium">{formatDateTime(ct?.ngay_tra)}</span>
              <span className="text-muted-foreground">Tổng tiền</span>
              <span className="font-semibold text-primary">{fmtMoney(Number(o.tong_tien_du_kien || 0))}</span>
              <span className="text-muted-foreground">Tiền cọc</span>
              <span className="font-semibold text-orange-600">{fmtMoney(Number(o.tien_coc || 0))}</span>
            </div>
          </div>

          {/* Policy */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Điều khoản</p>
            <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-foreground border border-border rounded-xl p-3"
              dangerouslySetInnerHTML={{ __html: CONTRACT_POLICY }} />
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Bằng cách nhấn <strong>Xác nhận ký</strong>, bạn đồng ý với tất cả các điều khoản trong hợp đồng.
          </p>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-border flex-shrink-0">
          <Button variant="outline" className="flex-1" onClick={onClose}>Hủy</Button>
          <Button className="flex-1 gap-1.5" onClick={handleSign} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {loading ? "Đang xử lý…" : "Xác nhận ký"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Deposit modal ─────────────────────────────────────────────────────────────
function DatCocModal({ o, hopDong, onClose, onDone }: { o: any; hopDong: any; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const [method, setMethod] = useState<"online" | "offline">("online");
  const [step, setStep] = useState<"choose" | "bank">("choose");
  const [loading, setLoading] = useState(false);

  const tienCoc = Number(hopDong.tien_coc || o.tien_coc || 0);

  const handleConfirm = async () => {
    if (method === "online") {
      setStep("bank");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/hopdong/${hopDong.id_hopdong}/dat-coc`, "POST", { phuong_thuc: "offline" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đặt cọc thất bại");
      toast({ title: "Đặt cọc thành công!", description: "Chúng tôi sẽ xác nhận đơn thuê của bạn." });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setLoading(false); }
  };

  const handleBankDone = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/hopdong/${hopDong.id_hopdong}/dat-coc`, "POST", { phuong_thuc: "online" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Xác nhận thất bại");
      toast({ title: "Đã ghi nhận thanh toán", description: "Chúng tôi sẽ kiểm tra và xác nhận đơn của bạn." });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Đặt cọc</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {step === "choose" ? (
            <>
              <div className="bg-secondary/20 rounded-xl p-4 text-center">
                <p className="text-sm text-muted-foreground mb-1">Số tiền cọc</p>
                <p className="text-2xl font-bold text-orange-600">{fmtMoney(tienCoc)}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-foreground mb-3">Chọn phương thức thanh toán</p>
                <div className="space-y-2">
                  <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${method === "online" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                    <input type="radio" name="paymethod" value="online" className="accent-primary" checked={method === "online"} onChange={() => setMethod("online")} />
                    <QrCode className="w-5 h-5 text-primary flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm text-foreground">Thanh toán Online</div>
                      <div className="text-xs text-muted-foreground">Chuyển khoản ngân hàng</div>
                    </div>
                  </label>
                  <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${method === "offline" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                    <input type="radio" name="paymethod" value="offline" className="accent-primary" checked={method === "offline"} onChange={() => setMethod("offline")} />
                    <Banknote className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm text-foreground">Thanh toán trực tiếp</div>
                      <div className="text-xs text-muted-foreground">Trả tiền mặt khi đến nhận xe</div>
                    </div>
                  </label>
                </div>
              </div>

              {method === "offline" && (
                <p className="text-xs text-muted-foreground bg-secondary/30 rounded-xl p-3 text-center">
                  Bạn sẽ thanh toán tiền mặt khi đến nhận xe tại cửa hàng MotoRent.
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <Button variant="outline" className="flex-1" onClick={onClose}>Hủy</Button>
                <Button className="flex-1 gap-1.5" onClick={handleConfirm} disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {method === "online" ? "Tiếp tục" : "Xác nhận"}
                </Button>
              </div>
            </>
          ) : (
            /* Bank transfer info */
            <>
              <div className="p-4 bg-secondary/30 rounded-xl space-y-2.5 text-sm">
                <p className="font-semibold text-center text-foreground mb-2">Thông tin chuyển khoản</p>
                <div className="flex justify-between"><span className="text-muted-foreground">Ngân hàng</span><span className="font-medium">Vietcombank</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tên TK</span><span className="font-medium">MOTORENT CO., LTD</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Số TK</span><span className="font-mono font-bold">1234 5678 9012</span></div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Số tiền</span>
                  <span className="font-bold text-orange-600">{fmtMoney(tienCoc)}</span>
                </div>
                <div className="flex justify-between"><span className="text-muted-foreground">Nội dung</span><span className="font-mono font-bold text-primary">DATCOC {o.id_don}</span></div>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Sau khi chuyển khoản, nhấn <strong>"Đã chuyển khoản"</strong> để xác nhận.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setStep("choose")}>Quay lại</Button>
                <Button className="flex-1 bg-amber-600 hover:bg-amber-700 text-white gap-1.5" onClick={handleBankDone} disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {loading ? "Đang xử lý…" : "Đã chuyển khoản"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== CUSTOMER ORDER VIEW =====
function CustomerOrderView({ o, onCancel, onRefresh }: { o: any; onCancel: () => void; onRefresh: () => void }) {
  const [showSignModal, setShowSignModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);

  const ct = o.chi_tiet?.[0];
  const xe = ct?.xe;
  const hopDong = o.hop_dong;

  // Local state for immediate UI update — synced from server data
  const [contractStatus, setContractStatus] = useState<string>(hopDong?.trang_thai || "");

  // Keep local state in sync when server data changes
  useEffect(() => {
    if (hopDong?.trang_thai) setContractStatus(hopDong.trang_thai);
  }, [hopDong?.trang_thai]);

  const handleSigned = () => {
    setContractStatus("da_ky");
    onRefresh();
  };

  const handleDeposited = () => {
    setContractStatus("da_dat_coc");
    onRefresh();
  };

  // Derived UI flags
  const showSignBtn    = o.trang_thai === "cho_ky_hop_dong" && contractStatus === "chua_ky";
  const showDepositBtn = contractStatus === "da_ky";
  const depositDone    = o.trang_thai === "cho_nhan_xe" || o.trang_thai === "dang_thue" || o.trang_thai === "hoan_tat";

  return (
    <div className="p-6 space-y-5">
      {xe && (
        <div className="bg-secondary/40 rounded-xl p-4 flex gap-4 items-start">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Bike className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground">{xe.ten_xe}</p>
            <p className="text-sm text-muted-foreground">{xe.bien_so} {xe.mau_sac && `· ${xe.mau_sac}`}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-secondary/20 rounded-xl p-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
            <Calendar className="w-3.5 h-3.5" /><span className="text-xs font-medium">Thời gian thuê</span>
          </div>
          <p className="text-sm font-medium">{formatDateTime(ct?.ngay_thue)}</p>
          <p className="text-xs text-muted-foreground">đến {formatDateTime(ct?.ngay_tra)}</p>
        </div>
        <div className="bg-secondary/20 rounded-xl p-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
            <MapPin className="w-3.5 h-3.5" /><span className="text-xs font-medium">Địa điểm</span>
          </div>
          <p className="text-sm font-medium">{ct?.noi_nhan_xe || "—"}</p>
          <p className="text-xs text-muted-foreground">Trả: {ct?.noi_tra_xe || "—"}</p>
        </div>
      </div>

      <div className="bg-secondary/20 rounded-xl p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Tổng tiền dự kiến</span>
          <span className="font-semibold">{fmtMoney(Number(o.tong_tien_du_kien || 0))}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Tiền cọc</span>
          <span className="font-semibold text-orange-600">{fmtMoney(Number(o.tien_coc || 0))}</span>
        </div>
      </div>

      {/* Status-based actions */}
      {o.trang_thai === "cho_xac_nhan" && o.trang_thai !== "cho_nhan_xe" && (
        <button onClick={onCancel}
          disabled={hopDong?.trang_thai === "da_ky"}
          className="w-full py-2.5 rounded-xl border border-destructive/40 text-destructive text-sm font-medium hover:bg-destructive/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
          Hủy đơn thuê
        </button>
      )}

      {showSignBtn && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Hợp đồng chờ ký</p>
          </div>
          <p className="text-xs text-blue-700/70 dark:text-blue-400/70">Vui lòng ký hợp đồng để tiến hành đặt cọc và nhận xe.</p>
          <Button className="w-full gap-2" onClick={() => setShowSignModal(true)}>
            <PenLine className="w-4 h-4" />Ký hợp đồng
          </Button>
        </div>
      )}

      {showDepositBtn && (
        <div className="rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <p className="text-sm font-medium text-orange-800 dark:text-orange-300">Hợp đồng đã ký — Đặt cọc</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Số tiền cọc: <span className="font-bold text-foreground">{fmtMoney(Number(o.tien_coc || 0))}</span>
          </p>
          <Button className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white" onClick={() => setShowDepositModal(true)}>
            <CreditCard className="w-4 h-4" />Đặt cọc ngay
          </Button>
        </div>
      )}

      {depositDone && (
        <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-green-800 dark:text-green-300">Đặt cọc thành công</p>
            <p className="text-xs text-green-700/70 dark:text-green-400/70">Đơn thuê đã được xác nhận, vui lòng đến nhận xe.</p>
          </div>
        </div>
      )}

      {o.trang_thai === "dang_thue" && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex items-center gap-3">
          <Bike className="w-5 h-5 text-primary flex-shrink-0" />
          <p className="text-sm font-medium text-primary">Xe đang trong quá trình thuê</p>
        </div>
      )}

      {/* Modals */}
      {showSignModal && hopDong && (
        <KyHopDongModal o={o} hopDong={hopDong} onClose={() => setShowSignModal(false)} onDone={handleSigned} />
      )}
      {showDepositModal && hopDong && (
        <DatCocModal o={o} hopDong={hopDong} onClose={() => setShowDepositModal(false)} onDone={handleDeposited} />
      )}
    </div>
  );
}

// ===== STAFF TABS =====
type TabId = "thong_tin" | "khach_hang" | "lich_su";

function InfoRow({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: any }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
      {Icon && <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />}
      <span className="text-muted-foreground text-sm min-w-[120px]">{label}</span>
      <span className="text-sm font-medium text-foreground flex-1">{value || "—"}</span>
    </div>
  );
}

function ThongTinTab({ order, onUpdateStatus, isPending }: { order: any; onUpdateStatus: (s: string) => void; isPending: boolean }) {
  const o = order;
  const ct = o.chi_tiet?.[0];
  const xe = ct?.xe;

  return (
    <div className="space-y-5">
      {/* Xe info */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <Bike className="w-3.5 h-3.5" />Thông tin xe
        </h4>
        {xe ? (
          <div className="bg-secondary/30 rounded-xl p-4 space-y-0">
            <InfoRow label="Tên xe" value={<span className="font-bold">{xe.ten_xe}</span>} />
            <InfoRow label="Biển số" value={<span className="font-mono">{xe.bien_so}</span>} />
            {xe.loai_xe && <InfoRow label="Loại xe" value={xe.loai_xe} />}
            {xe.mau_sac && <InfoRow label="Màu sắc" value={xe.mau_sac} />}
            {xe.gia_thue && <InfoRow label="Giá thuê/ngày" value={<span className="font-medium text-primary">{fmtMoney(Number(xe.gia_thue))}</span>} />}
          </div>
        ) : (
          <div className="bg-secondary/30 rounded-xl p-4 text-sm text-muted-foreground italic">
            Chưa có thông tin xe
          </div>
        )}
      </div>

      {/* Time & location */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />Thời gian & địa điểm
        </h4>
        {ct ? (
          <div className="bg-secondary/30 rounded-xl p-4">
            <InfoRow label="Ngày thuê" value={formatDateTime(ct.ngay_thue)} icon={Calendar} />
            <InfoRow label="Ngày trả" value={formatDateTime(ct.ngay_tra)} icon={Calendar} />
            <InfoRow label="Nơi nhận xe" value={ct.noi_nhan_xe || "—"} icon={MapPin} />
            <InfoRow label="Nơi trả xe" value={ct.noi_tra_xe || "—"} icon={MapPin} />
          </div>
        ) : (
          <div className="bg-secondary/30 rounded-xl p-4 text-sm text-muted-foreground italic">
            Chưa có thông tin thời gian
          </div>
        )}
      </div>

      {/* Financial */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5" />Tài chính
        </h4>
        <div className="bg-secondary/30 rounded-xl p-4">
          <InfoRow label="Tổng tiền dự kiến" value={<span className="font-bold text-primary">{fmtMoney(Number(o.tong_tien_du_kien || 0))}</span>} />
          <InfoRow label="Tiền cọc" value={<span className="font-semibold text-orange-600">{fmtMoney(Number(o.tien_coc || 0))}</span>} />
          {ct?.gia_thue && <InfoRow label="Đơn giá thuê" value={fmtMoney(Number(ct.gia_thue))} />}
        </div>
      </div>

      {/* Status actions */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <ClipboardList className="w-3.5 h-3.5" />Cập nhật trạng thái
        </h4>
        <div className="flex flex-wrap gap-2">
          {o.trang_thai === "cho_xac_nhan" && (
            <Button onClick={() => onUpdateStatus("da_xac_nhan")} disabled={isPending} size="sm" className="gap-1.5">
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Xác nhận đơn
            </Button>
          )}
          {(o.trang_thai === "cho_ky_hop_dong" || o.trang_thai === "cho_nhan_xe") && (
            <Button onClick={() => onUpdateStatus("dang_thue")} disabled={isPending} size="sm" variant="outline" className="gap-1.5">
              Bàn giao xe
            </Button>
          )}
          {o.trang_thai === "dang_thue" && (
            <Button onClick={() => onUpdateStatus("hoan_tat")} disabled={isPending} size="sm" variant="outline" className="gap-1.5">
              <Check className="w-3.5 h-3.5" />Hoàn tất
            </Button>
          )}
          {["cho_xac_nhan", "da_xac_nhan", "cho_ky_hop_dong"].includes(o.trang_thai) && o.trang_thai !== "cho_nhan_xe" && (
            <Button
              onClick={() => onUpdateStatus("huy")}
              disabled={isPending || o.hop_dong?.trang_thai === "da_ky"}
              size="sm" variant="outline" className="text-destructive border-destructive/30 gap-1.5">
              <Ban className="w-3.5 h-3.5" />Hủy đơn
            </Button>
          )}
          {["cho_xac_nhan", "da_xac_nhan", "cho_ky_hop_dong", "dang_thue", "hoan_tat", "huy"].includes(o.trang_thai) && (
            <p className="text-xs text-muted-foreground self-center ml-1">
              Trạng thái hiện tại: <span className="font-medium text-foreground">{STATUS_LABELS[o.trang_thai] || o.trang_thai}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function KhachHangTab({ order }: { order: any }) {
  const kh = order.khach_hang;
  if (!kh) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <User className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Không tìm thấy thông tin khách hàng</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 p-4 bg-secondary/30 rounded-xl">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <User className="w-6 h-6 text-primary" />
        </div>
        <div>
          <p className="font-bold text-foreground text-lg">{kh.ten || "—"}</p>
          <p className="text-sm text-muted-foreground">KH #{kh.id_khach}</p>
        </div>
      </div>
      <div className="bg-secondary/30 rounded-xl p-4">
        <InfoRow label="Số điện thoại" value={kh.sdt} icon={Phone} />
        <InfoRow label="Email" value={kh.email} icon={Mail} />
        <InfoRow label="CCCD/CMND" value={kh.so_cccd} icon={IdCard} />
        <InfoRow label="Địa chỉ" value={kh.dia_chi} icon={Home} />
        <InfoRow label="Ngày tạo TK" value={kh.ngay_tao ? formatDate(kh.ngay_tao) : "—"} icon={Calendar} />
      </div>
    </div>
  );
}

function LichSuTab({ orderId }: { orderId: number }) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API}/donthue/${orderId}/lich-su`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.data || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, [orderId]);

  const ACTION_ICONS: Record<string, any> = {
    tao_don: ClipboardList,
    cap_nhat_trang_thai: ChevronRight,
    huy_don: Ban,
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Chưa có lịch sử hoạt động</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {history.map((item, idx) => {
        const Icon = ACTION_ICONS[item.hanh_dong] || Clock;
        const isLast = idx === history.length - 1;
        return (
          <div key={item.id_lichsu} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                item.hanh_dong === "tao_don" ? "bg-blue-100 dark:bg-blue-900/30" :
                item.hanh_dong === "huy_don" ? "bg-red-100 dark:bg-red-900/30" :
                "bg-primary/10"
              }`}>
                <Icon className={`w-3.5 h-3.5 ${
                  item.hanh_dong === "tao_don" ? "text-blue-600 dark:text-blue-400" :
                  item.hanh_dong === "huy_don" ? "text-red-600 dark:text-red-400" :
                  "text-primary"
                }`} />
              </div>
              {!isLast && <div className="w-px bg-border flex-1 my-1" style={{ minHeight: "24px" }} />}
            </div>
            <div className={`pb-4 flex-1 ${isLast ? "" : ""}`}>
              <p className="text-sm font-medium text-foreground leading-snug">{item.noi_dung || item.hanh_dong}</p>
              <div className="flex items-center gap-2 mt-1">
                {item.nguoi_thuc_hien && (
                  <span className="text-xs text-muted-foreground">{item.nguoi_thuc_hien}</span>
                )}
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">
                  {item.thoi_gian ? formatDateTime(item.thoi_gian) : "—"}
                </span>
              </div>
            </div>
          </div>
        );
      })}
      <button onClick={fetchHistory} className="text-xs text-primary hover:underline mt-2 flex items-center gap-1">
        <RotateCcw className="w-3 h-3" />Làm mới
      </button>
    </div>
  );
}

// ===== MAIN EXPORT =====
export default function OrderDetail() {
  const { id } = useParams();
  const orderId = Number(id);
  const { isStaff, isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TabId>("thong_tin");
  const [hoaDonConfig, setHoaDonConfig] = useState<DocConfig>(DEFAULT_HOA_DON);
  const [hopDongConfig, setHopDongConfig] = useState<DocConfig>(DEFAULT_HOP_DONG);

  const { data: order, isLoading } = useGetDonThue(orderId);
  const { mutateAsync: updateStatus, isPending } = useUpdateDonThueTrangThai();

  const isStaffOrAdmin = isStaff || isAdmin;

  useEffect(() => {
    if (!isStaffOrAdmin) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY(orderId));
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.hoa_don) setHoaDonConfig(parsed.hoa_don);
        if (parsed.hop_dong) setHopDongConfig(parsed.hop_dong);
      }
    } catch {}
  }, [orderId, isStaffOrAdmin]);

  const handleSave = useCallback((type: "hoa_don" | "hop_dong") => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY(orderId)) || "{}");
      if (type === "hoa_don") saved.hoa_don = hoaDonConfig;
      else saved.hop_dong = hopDongConfig;
      localStorage.setItem(STORAGE_KEY(orderId), JSON.stringify(saved));
      toast({ title: "Đã lưu cài đặt" });
    } catch {
      toast({ variant: "destructive", title: "Lưu thất bại" });
    }
  }, [orderId, hoaDonConfig, hopDongConfig, toast]);

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      await updateStatus({ id: orderId, data: { trang_thai: newStatus } });
      toast({ title: "Cập nhật thành công!" });
      queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không thể cập nhật" });
    }
  };

  const handleCancel = async () => {
    try {
      const res = await fetch(`${API}/donthue/${orderId}/huy`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể hủy");
      toast({ title: "Đã hủy đơn thuê" });
      queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    }
  };

  if (isLoading) return <MainLayout><div className="flex justify-center py-24"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div></MainLayout>;
  if (!order) return <MainLayout><div className="text-center py-24 text-muted-foreground">Không tìm thấy đơn hàng</div></MainLayout>;

  const o = order as any;
  const maDon = `DH${String(o.id_don).padStart(5, "0")}`;

  const STAFF_TABS: { id: TabId; label: string; icon: any }[] = [
    { id: "thong_tin", label: "Thông tin đơn", icon: ClipboardList },
    { id: "khach_hang", label: "Khách hàng", icon: User },
    { id: "lich_su", label: "Lịch sử", icon: History },
  ];

  return (
    <MainLayout>
      <div className="bg-secondary/10 min-h-[80vh] py-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href={isStaffOrAdmin ? "/admin/don-thue" : "/dashboard"}
            className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors font-medium mb-6 text-sm">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Quay lại
          </Link>

          <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-border/60 bg-gradient-to-r from-card to-secondary/10">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-3 mb-1.5">
                    <h1 className="text-xl font-bold font-mono text-foreground">{maDon}</h1>
                    <StatusBadge status={o.trang_thai} className="text-xs" />
                  </div>
                  <div className="text-xs text-muted-foreground space-x-2">
                    <span>Đặt ngày: {formatDateTime(o.ngay_dat)}</span>
                    {o.han_ky_hop_dong && <span>· Trả xe: {formatDate(o.han_ky_hop_dong)}</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* STAFF: Tab layout */}
            {isStaffOrAdmin ? (
              <>
                <div className="flex border-b border-border overflow-x-auto">
                  {STAFF_TABS.map(tab => (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
                        activeTab === tab.id
                          ? "border-primary text-primary bg-primary/5"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
                      }`}>
                      <tab.icon className="w-3.5 h-3.5" />{tab.label}
                    </button>
                  ))}
                </div>
                <div className="p-6">
                  {activeTab === "thong_tin" && <ThongTinTab order={o} onUpdateStatus={handleUpdateStatus} isPending={isPending} />}
                  {activeTab === "khach_hang" && <KhachHangTab order={o} />}
                  {activeTab === "lich_su" && <LichSuTab orderId={orderId} />}
                </div>
              </>
            ) : (
              /* CUSTOMER VIEW */
              <CustomerOrderView o={o} onCancel={handleCancel}
                onRefresh={() => queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] })} />
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
