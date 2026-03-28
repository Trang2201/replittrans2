import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import {
  ArrowLeft, Search, UserPlus, User, Bike, Calendar, MapPin,
  X, Check, AlertCircle, Loader2, Upload, FileText, ChevronDown,
  IdCard, Car, Phone,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}

function fmtDate(s: string) {
  if (!s) return "";
  return new Date(s).toLocaleString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function calcDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (ms <= 0) return 0;
  const hours = ms / 3600000;
  if (hours <= 8) return 0.5;
  return Math.ceil(ms / 86400000);
}

type KhachHang = {
  id_khach: number;
  ten: string;
  sdt: string | null;
  email: string | null;
  dia_chi: string | null;
  gioi_tinh: string | null;
};

type XeItem = {
  id_xe: number;
  ten_xe: string;
  bien_so: string;
  hang_xe: string;
  loai_xe: string | null;
  gia_thue: number;
  trang_thai: string;
  anh_chinh: string | null;
  mau_xe: string | null;
};

type DocUpload = { file: File | null; url: string | null; uploading: boolean };

type VehicleDetail = {
  noi_nhan: string;
  noi_tra: string;
  driver_ten: string;
  driver_sdt: string;
  cccd_truoc: DocUpload;
  cccd_sau: DocUpload;
  ho_chieu: DocUpload;
  bang_lai: DocUpload;
};

function emptyDoc(): DocUpload {
  return { file: null, url: null, uploading: false };
}

function emptyDetail(): VehicleDetail {
  return {
    noi_nhan: "Đà Nẵng",
    noi_tra: "Đà Nẵng",
    driver_ten: "",
    driver_sdt: "",
    cccd_truoc: emptyDoc(),
    cccd_sau: emptyDoc(),
    ho_chieu: emptyDoc(),
    bang_lai: emptyDoc(),
  };
}

function DocUploadField({
  label, required, value, onChange,
}: {
  label: string;
  required?: boolean;
  value: DocUpload;
  onChange: (file: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <p className="text-xs text-gray-500 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </p>
      <div
        onClick={() => ref.current?.click()}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors
          ${value.url ? "bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700"
            : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-primary/50"}`}
      >
        {value.uploading ? (
          <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
        ) : value.url ? (
          <Check className="w-4 h-4 text-green-500 shrink-0" />
        ) : (
          <Upload className="w-4 h-4 text-gray-400 shrink-0" />
        )}
        <span className="text-xs text-gray-600 dark:text-gray-400 truncate">
          {value.uploading ? "Đang tải lên..." : value.file ? value.file.name : "Chọn ảnh"}
        </span>
        <input
          ref={ref}
          type="file"
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onChange(f);
          }}
        />
      </div>
    </div>
  );
}

export default function CreateOrderPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); }
  }, [isAuthenticated, isStaff, isAdmin]);

  const [submitting, setSubmitting] = useState(false);

  // ─── Customer ──────────────────────────────────────────────────────
  const [allCusts, setAllCusts] = useState<KhachHang[]>([]);
  const [custsLoading, setCustsLoading] = useState(false);
  const [custSearch, setCustSearch] = useState("");
  const [showCustDrop, setShowCustDrop] = useState(false);
  const [selectedCust, setSelectedCust] = useState<KhachHang | null>(null);
  const [custMode, setCustMode] = useState<"select" | "new">("select");
  const [newCust, setNewCust] = useState({ ten: "", sdt: "", email: "", dia_chi: "", gioi_tinh: "nam", so_cmnd: "" });
  const [creatingCust, setCreatingCust] = useState(false);
  const custDropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setCustsLoading(true);
    fetch(`${API}/khachhang?limit=500`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(r => r.json())
      .then(d => setAllCusts(d.data || []))
      .catch(() => {})
      .finally(() => setCustsLoading(false));
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (custDropRef.current && !custDropRef.current.contains(e.target as Node)) {
        setShowCustDrop(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filteredCusts = allCusts.filter(c =>
    !custSearch ||
    c.ten.toLowerCase().includes(custSearch.toLowerCase()) ||
    (c.sdt || "").includes(custSearch)
  );

  const handleCreateCust = async () => {
    if (!newCust.ten || !newCust.sdt) {
      toast({ variant: "destructive", title: "Thiếu thông tin", description: "Vui lòng nhập họ tên và số điện thoại" });
      return;
    }
    setCreatingCust(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/khachhang`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ ten: newCust.ten, sdt: newCust.sdt, email: newCust.email || undefined, dia_chi: newCust.dia_chi || undefined, gioi_tinh: newCust.gioi_tinh }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Lỗi tạo khách hàng");
      const created: KhachHang = {
        id_khach: data.id_khach,
        ten: data.ten || newCust.ten,
        sdt: data.sdt || newCust.sdt,
        email: data.email || newCust.email || null,
        dia_chi: data.dia_chi || newCust.dia_chi || null,
        gioi_tinh: data.gioi_tinh || newCust.gioi_tinh || null,
      };
      setAllCusts(prev => [created, ...prev]);
      setSelectedCust(created);
      setCustSearch(`${created.ten}${created.sdt ? ` (${created.sdt})` : ""}`);
      setCustMode("select");
      setShowCustDrop(false);
      toast({ title: "Đã tạo khách hàng", description: `${created.ten} đã được thêm vào hệ thống` });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setCreatingCust(false);
    }
  };

  // ─── Vehicles ──────────────────────────────────────────────────────
  const [allXe, setAllXe] = useState<XeItem[]>([]);
  const [xeLoading, setXeLoading] = useState(false);
  const [xeSearch, setXeSearch] = useState("");
  const [selectedXeIds, setSelectedXeIds] = useState<number[]>([]);
  const [showXeDrop, setShowXeDrop] = useState(false);
  const xeDropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setXeLoading(true);
    fetch(`${API}/xe/all?limit=200`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(r => r.json())
      .then(d => {
        const list = (d.data || []).map((x: any) => ({ ...x, gia_thue: Number(x.gia_thue) }));
        console.log("[MotoRent] Loaded vehicles:", list.length, list);
        setAllXe(list);
      })
      .catch(err => console.error("[MotoRent] Failed to load vehicles:", err))
      .finally(() => setXeLoading(false));
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (xeDropRef.current && !xeDropRef.current.contains(e.target as Node)) {
        setShowXeDrop(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredXe = allXe.filter(x =>
    !xeSearch ||
    x.ten_xe.toLowerCase().includes(xeSearch.toLowerCase()) ||
    x.bien_so.toLowerCase().includes(xeSearch.toLowerCase()) ||
    (x.hang_xe || "").toLowerCase().includes(xeSearch.toLowerCase())
  );

  const toggleXe = (id_xe: number) => {
    setSelectedXeIds(prev => {
      const next = prev.includes(id_xe) ? prev.filter(id => id !== id_xe) : [...prev, id_xe];
      console.log("[MotoRent] Selected vehicles:", next);
      return next;
    });
  };

  // ─── Dates & Availability ─────────────────────────────────────────
  const [ngayThue, setNgayThue] = useState("");
  const [ngayTra, setNgayTra] = useState("");
  const [bookedRanges, setBookedRanges] = useState<{ id_xe: number; ngay_thue: string | Date; ngay_tra: string | Date; id_don: number }[]>([]);
  const [availChecking, setAvailChecking] = useState(false);
  const [availError, setAvailError] = useState<string | null>(null);

  // Fetch all booked ranges for selected vehicles whenever vehicle selection changes
  useEffect(() => {
    if (selectedXeIds.length === 0) {
      setBookedRanges([]);
      setAvailError(null);
      return;
    }
    setAvailChecking(true);
    const token = localStorage.getItem("token");
    fetch(`${API}/xe/booked-ranges?vehicleIds=${selectedXeIds.join(",")}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(r => r.json())
      .then(d => {
        const ranges = d.ranges || [];
        console.log("Booked ranges:", ranges);
        setBookedRanges(ranges);
      })
      .catch(() => {})
      .finally(() => setAvailChecking(false));
  }, [selectedXeIds]);

  // Check overlap using standard algorithm whenever dates or ranges change
  useEffect(() => {
    if (!ngayThue || !ngayTra || new Date(ngayThue) >= new Date(ngayTra) || bookedRanges.length === 0) {
      setAvailError(null);
      return;
    }
    const newStart = new Date(ngayThue).getTime();
    const newEnd = new Date(ngayTra).getTime();

    const conflictIds: number[] = [];
    for (const r of bookedRanges) {
      if (!selectedXeIds.includes(r.id_xe)) continue;
      const existStart = new Date(r.ngay_thue).getTime();
      const existEnd = new Date(r.ngay_tra).getTime();
      // Standard overlap: new_start < existing_end AND new_end > existing_start
      if (newStart < existEnd && newEnd > existStart) {
        if (!conflictIds.includes(r.id_xe)) conflictIds.push(r.id_xe);
      }
    }

    if (conflictIds.length > 0) {
      const names = conflictIds.map(id => allXe.find(x => x.id_xe === id)?.ten_xe || `Xe #${id}`).join(", ");
      setAvailError(`Xe đã được đặt trong thời gian này: ${names}`);
    } else {
      setAvailError(null);
    }
  }, [ngayThue, ngayTra, bookedRanges, selectedXeIds]);

  // ─── Per-vehicle details ──────────────────────────────────────────
  const [xeDetails, setXeDetails] = useState<Record<number, VehicleDetail>>({});

  useEffect(() => {
    setXeDetails(prev => {
      const next = { ...prev };
      selectedXeIds.forEach(id => {
        if (!next[id]) next[id] = emptyDetail();
      });
      return next;
    });
  }, [selectedXeIds]);

  const updateDetail = (id_xe: number, patch: Partial<VehicleDetail>) => {
    setXeDetails(prev => ({ ...prev, [id_xe]: { ...prev[id_xe], ...patch } }));
  };

  const handleFileUpload = async (id_xe: number, docKey: keyof Pick<VehicleDetail, "cccd_truoc" | "cccd_sau" | "ho_chieu" | "bang_lai">, file: File) => {
    setXeDetails(prev => ({
      ...prev,
      [id_xe]: { ...prev[id_xe], [docKey]: { file, url: null, uploading: true } },
    }));
    try {
      const token = localStorage.getItem("token");
      const fd = new FormData();
      fd.append("file", file);
      fd.append("loai_giay_to", docKey);
      const res = await fetch(`${API}/upload/giayto`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json();
      setXeDetails(prev => ({
        ...prev,
        [id_xe]: { ...prev[id_xe], [docKey]: { file, url: data.file_anh || null, uploading: false } },
      }));
    } catch {
      setXeDetails(prev => ({
        ...prev,
        [id_xe]: { ...prev[id_xe], [docKey]: { file, url: null, uploading: false } },
      }));
      toast({ variant: "destructive", title: "Lỗi tải file", description: "Không thể tải lên tệp, vui lòng thử lại" });
    }
  };

  // ─── Derived values ───────────────────────────────────────────────
  const days = calcDays(ngayThue, ngayTra);
  const selectedXeItems = allXe.filter(x => selectedXeIds.includes(x.id_xe));
  const tongTienXe = Math.round(days * selectedXeItems.reduce((sum, x) => sum + x.gia_thue, 0));
  const tienCoc = 1000000;
  const tongTien = tongTienXe + tienCoc;

  // ─── Submit ───────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!selectedCust) {
      toast({ variant: "destructive", title: "Thiếu thông tin", description: "Vui lòng chọn hoặc tạo khách hàng" });
      return;
    }
    if (selectedXeIds.length === 0) {
      toast({ variant: "destructive", title: "Chưa chọn xe", description: "Vui lòng chọn ít nhất 1 xe" });
      return;
    }
    if (!ngayThue || !ngayTra) {
      toast({ variant: "destructive", title: "Chưa chọn thời gian", description: "Vui lòng chọn ngày thuê và ngày trả" });
      return;
    }
    if (new Date(ngayThue) >= new Date(ngayTra)) {
      toast({ variant: "destructive", title: "Thời gian không hợp lệ", description: "Ngày thuê phải trước ngày trả" });
      return;
    }
    if (availError) {
      toast({ variant: "destructive", title: "Xe không khả dụng", description: availError });
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const chi_tiet = selectedXeIds.map(id_xe => {
        const xe = allXe.find(x => x.id_xe === id_xe)!;
        const det = xeDetails[id_xe] || emptyDetail();
        const giay_to: { loai: string; url: string }[] = [];
        if (det.cccd_truoc.url) giay_to.push({ loai: "cccd_truoc", url: det.cccd_truoc.url });
        if (det.cccd_sau.url) giay_to.push({ loai: "cccd_sau", url: det.cccd_sau.url });
        if (det.ho_chieu.url) giay_to.push({ loai: "ho_chieu", url: det.ho_chieu.url });
        if (det.bang_lai.url) giay_to.push({ loai: "bang_lai_xe", url: det.bang_lai.url });
        return {
          id_xe,
          gia_thue: xe.gia_thue,
          noi_nhan_xe: det.noi_nhan || "Đà Nẵng",
          noi_tra_xe: det.noi_tra || "Đà Nẵng",
          ten_nguoi_lai: det.driver_ten || undefined,
          giay_to: giay_to.length > 0 ? giay_to : undefined,
        };
      });

      const res = await fetch(`${API}/donthue/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          id_khach: selectedCust.id_khach,
          ngay_thue: ngayThue,
          ngay_tra: ngayTra,
          tong_tien: tongTienXe,
          tien_coc: tienCoc,
          chi_tiet,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Lỗi tạo đơn");
      toast({ title: "Tạo đơn thành công!", description: `Đơn thuê #${data.id_don} đã được tạo` });
      setLocation("/admin/don-thue");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi tạo đơn", description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = !!selectedCust && selectedXeIds.length > 0 && !!ngayThue && !!ngayTra
    && new Date(ngayThue) < new Date(ngayTra) && !availError && !submitting;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b dark:border-gray-800 sticky top-0 z-40 shadow-sm">
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setLocation("/admin/don-thue")}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">Tạo đơn thuê mới</h1>
            <p className="text-xs text-gray-400">Chọn xe → thời gian → thông tin khách & người lái</p>
          </div>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {submitting ? "Đang tạo..." : "Tạo đơn thuê"}
          </button>
        </div>
      </header>

      <div className="max-w-screen-xl mx-auto px-4 py-6">
        <div className="flex gap-6 items-start">

          {/* ── Left Column ── */}
          <div className="flex-1 min-w-0 space-y-5">

            {/* ── SECTION 1: Select Vehicles ── */}
            <section className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">1</div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Chọn xe</h2>
                {selectedXeIds.length > 0 && (
                  <span className="ml-auto text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                    {selectedXeIds.length} xe đã chọn
                  </span>
                )}
              </div>

              {/* Vehicle dropdown */}
              <div className="relative" ref={xeDropRef}>
                <button
                  type="button"
                  onClick={() => setShowXeDrop(v => !v)}
                  className="w-full flex items-center justify-between px-4 py-3 border-2 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 hover:border-primary/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {xeLoading ? (
                      <><Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" /><span className="text-sm text-gray-400">Đang tải danh sách xe...</span></>
                    ) : selectedXeIds.length === 0 ? (
                      <><Bike className="w-4 h-4 text-gray-400 shrink-0" /><span className="text-sm text-gray-400">Bấm để chọn xe...</span></>
                    ) : (
                      <><Bike className="w-4 h-4 text-primary shrink-0" /><span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {selectedXeItems.map(x => x.ten_xe).join(", ")}
                      </span></>
                    )}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 ml-2 transition-transform ${showXeDrop ? "rotate-180" : ""}`} />
                </button>

                {showXeDrop && (
                  <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
                    {/* Search inside dropdown */}
                    <div className="p-2 border-b dark:border-gray-700">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Tìm theo tên, biển số..."
                          value={xeSearch}
                          onChange={e => setXeSearch(e.target.value)}
                          autoFocus
                          className="w-full pl-8 pr-3 py-1.5 text-sm border dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto">
                      {filteredXe.length === 0 ? (
                        <p className="text-center text-sm text-gray-400 py-6">
                          {allXe.length === 0 ? "Không có xe nào trong hệ thống" : "Không tìm thấy xe"}
                        </p>
                      ) : (
                        filteredXe.map(xe => {
                          const isSelected = selectedXeIds.includes(xe.id_xe);
                          const isBooked = ngayThue && ngayTra && new Date(ngayThue) < new Date(ngayTra)
                            ? bookedRanges.some(r => r.id_xe === xe.id_xe &&
                                new Date(ngayThue).getTime() < new Date(r.ngay_tra).getTime() &&
                                new Date(ngayTra).getTime() > new Date(r.ngay_thue).getTime())
                            : false;
                          return (
                            <button
                              key={xe.id_xe}
                              type="button"
                              onClick={() => toggleXe(xe.id_xe)}
                              className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left
                                ${isSelected ? "bg-primary/5 dark:bg-primary/10" : ""}
                              `}
                            >
                              {/* Checkbox */}
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors
                                ${isSelected ? "bg-primary border-primary" : "border-gray-300 dark:border-gray-600"}`}>
                                {isSelected && <Check className="w-3 h-3 text-white" />}
                              </div>
                              {/* Thumbnail */}
                              <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0">
                                {xe.anh_chinh ? (
                                  <img src={xe.anh_chinh} alt={xe.ten_xe} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Bike className="w-5 h-5 text-gray-300 dark:text-gray-600" />
                                  </div>
                                )}
                              </div>
                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{xe.ten_xe}</p>
                                <p className="text-xs text-gray-400">{xe.bien_so}{xe.mau_xe ? ` · ${xe.mau_xe}` : ""}</p>
                              </div>
                              {/* Price + booked badge */}
                              <div className="text-right shrink-0">
                                <p className="text-xs font-semibold text-primary">{fmtCurrency(xe.gia_thue)}<span className="text-gray-400 font-normal">/ngày</span></p>
                                {isBooked && (
                                  <span className="text-[10px] font-bold text-red-500 bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 rounded-full">Đã đặt</span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="p-2 border-t dark:border-gray-700 flex justify-between items-center">
                      <span className="text-xs text-gray-400">{allXe.length} xe trong hệ thống · {selectedXeIds.length} đã chọn</span>
                      <button
                        type="button"
                        onClick={() => setShowXeDrop(false)}
                        className="text-xs text-primary font-medium hover:underline px-2 py-1"
                      >
                        Xong
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Selected vehicle chips */}
              {selectedXeIds.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedXeItems.map(xe => (
                    <div key={xe.id_xe} className="flex items-center gap-1.5 bg-primary/10 text-primary text-xs px-3 py-1.5 rounded-full font-medium">
                      <Bike className="w-3 h-3" />
                      <span>{xe.ten_xe}</span>
                      <span className="text-primary/60">·</span>
                      <span>{xe.bien_so}</span>
                      <button
                        type="button"
                        onClick={() => toggleXe(xe.id_xe)}
                        className="ml-1 text-primary/60 hover:text-primary transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ── SECTION 2: Select Dates ── */}
            <section className={`bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5 transition-opacity ${selectedXeIds.length === 0 ? "opacity-50 pointer-events-none" : ""}`}>
              <div className="flex items-center gap-2 mb-4">
                <div className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${selectedXeIds.length > 0 ? "bg-primary text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-400"}`}>2</div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Thời gian thuê</h2>
                {selectedXeIds.length === 0 && (
                  <span className="text-xs text-gray-400 italic ml-1">(Chọn xe trước)</span>
                )}
                {availChecking && <Loader2 className="w-4 h-4 animate-spin text-primary ml-auto" />}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1 font-medium">Ngày nhận xe <span className="text-red-500">*</span></label>
                  <input
                    type="datetime-local"
                    value={ngayThue}
                    onChange={e => setNgayThue(e.target.value)}
                    className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1 font-medium">Ngày trả xe <span className="text-red-500">*</span></label>
                  <input
                    type="datetime-local"
                    value={ngayTra}
                    min={ngayThue}
                    onChange={e => setNgayTra(e.target.value)}
                    className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                  />
                </div>
              </div>

              {days > 0 && (
                <p className="mt-2 text-sm text-primary font-medium">
                  Thời gian thuê: {days < 1 ? "0.5 ngày (≤8 giờ)" : `${days} ngày`}
                </p>
              )}

              {/* Booked schedule for selected vehicles */}
              {bookedRanges.length > 0 && (
                <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Lịch xe đã đặt (cần tránh)
                  </p>
                  <div className="space-y-1">
                    {bookedRanges.map((r, i) => {
                      const xeName = allXe.find(x => x.id_xe === r.id_xe)?.ten_xe || `Xe #${r.id_xe}`;
                      const formatDT = (d: string | Date) => {
                        const dt = new Date(d);
                        return dt.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
                      };
                      // Determine if this range overlaps with currently selected dates
                      let isConflict = false;
                      if (ngayThue && ngayTra && new Date(ngayThue) < new Date(ngayTra)) {
                        const ns = new Date(ngayThue).getTime();
                        const ne = new Date(ngayTra).getTime();
                        const es = new Date(r.ngay_thue).getTime();
                        const ee = new Date(r.ngay_tra).getTime();
                        isConflict = ns < ee && ne > es;
                      }
                      return (
                        <div key={i} className={`flex items-center gap-2 text-xs rounded-lg px-2 py-1 ${isConflict ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 font-medium" : "text-amber-700 dark:text-amber-400"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isConflict ? "bg-red-500" : "bg-amber-400"}`}></span>
                          <span className="font-medium">{xeName}:</span>
                          <span>{formatDT(r.ngay_thue)} → {formatDT(r.ngay_tra)}</span>
                          {isConflict && <span className="ml-auto font-bold text-red-500">⚠ Trùng</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {availError && (
                <div className="mt-3 flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{availError}</span>
                </div>
              )}
            </section>

            {/* ── SECTION 3: Customer Selection ── */}
            <section className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">3</div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Thông tin khách hàng</h2>
              </div>

              {custMode === "select" ? (
                <div>
                  <div className="relative" ref={custDropRef}>
                    <label className="block text-xs text-gray-500 mb-1 font-medium">Chọn khách hàng <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder={custsLoading ? "Đang tải danh sách..." : "Tìm theo tên hoặc số điện thoại..."}
                        value={selectedCust ? `${selectedCust.ten}${selectedCust.sdt ? ` (${selectedCust.sdt})` : ""}` : custSearch}
                        onChange={e => {
                          setCustSearch(e.target.value);
                          setSelectedCust(null);
                          setShowCustDrop(true);
                        }}
                        onFocus={() => setShowCustDrop(true)}
                        className="w-full pl-9 pr-10 py-2.5 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                      />
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                    {showCustDrop && (
                      <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-xl max-h-52 overflow-y-auto">
                        {filteredCusts.slice(0, 20).map(c => (
                          <button
                            key={c.id_khach}
                            onClick={() => {
                              setSelectedCust(c);
                              setCustSearch("");
                              setShowCustDrop(false);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-3 transition-colors"
                          >
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <span className="text-xs font-bold text-primary">{c.ten.charAt(0).toUpperCase()}</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">{c.ten}</p>
                              <p className="text-xs text-gray-400">{c.sdt || "Chưa có SĐT"}{c.email ? ` · ${c.email}` : ""}</p>
                            </div>
                          </button>
                        ))}
                        {filteredCusts.length === 0 && (
                          <div className="px-4 py-3 text-sm text-gray-400 text-center">Không tìm thấy khách hàng</div>
                        )}
                        <div className="border-t dark:border-gray-700 mt-1">
                          <button
                            onClick={() => { setCustMode("new"); setShowCustDrop(false); }}
                            className="w-full text-left px-4 py-3 hover:bg-primary/5 flex items-center gap-2 text-sm font-medium text-primary transition-colors"
                          >
                            <UserPlus className="w-4 h-4" />
                            ➕ Tạo khách hàng mới
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedCust && (
                    <div className="mt-3 flex items-center justify-between p-3 bg-primary/5 dark:bg-primary/10 rounded-xl border border-primary/20">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
                          <span className="text-sm font-bold text-white">{selectedCust.ten.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{selectedCust.ten}</p>
                          <p className="text-xs text-gray-400">{selectedCust.sdt || "—"}{selectedCust.email ? ` · ${selectedCust.email}` : ""}</p>
                        </div>
                      </div>
                      <button onClick={() => { setSelectedCust(null); setCustSearch(""); }} className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Tạo khách hàng mới</p>
                    <button onClick={() => setCustMode("select")} className="text-xs text-primary hover:underline">
                      ← Chọn từ danh sách
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Họ và tên <span className="text-red-500">*</span></label>
                      <input type="text" placeholder="Nguyễn Văn A" value={newCust.ten} onChange={e => setNewCust(p => ({ ...p, ten: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Số điện thoại <span className="text-red-500">*</span></label>
                      <input type="tel" placeholder="0901234567" value={newCust.sdt} onChange={e => setNewCust(p => ({ ...p, sdt: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Email</label>
                      <input type="email" placeholder="email@example.com" value={newCust.email} onChange={e => setNewCust(p => ({ ...p, email: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Giới tính</label>
                      <select value={newCust.gioi_tinh} onChange={e => setNewCust(p => ({ ...p, gioi_tinh: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white">
                        <option value="nam">Nam</option>
                        <option value="nu">Nữ</option>
                        <option value="khac">Khác</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Số CCCD / Hộ chiếu</label>
                      <input type="text" placeholder="012345678901" value={newCust.so_cmnd} onChange={e => setNewCust(p => ({ ...p, so_cmnd: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Địa chỉ</label>
                      <input type="text" placeholder="Số nhà, đường, quận, thành phố" value={newCust.dia_chi} onChange={e => setNewCust(p => ({ ...p, dia_chi: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white" />
                    </div>
                  </div>
                  <button
                    onClick={handleCreateCust}
                    disabled={creatingCust || !newCust.ten || !newCust.sdt}
                    className="mt-1 flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {creatingCust ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                    {creatingCust ? "Đang tạo..." : "Tạo khách hàng"}
                  </button>
                </div>
              )}
            </section>

            {/* ── SECTION 4: Per-vehicle details ── */}
            {selectedXeIds.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">4</div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-white">Thông tin chi tiết theo xe</h2>
                </div>

                {selectedXeItems.map((xe, idx) => {
                  const det = xeDetails[xe.id_xe] || emptyDetail();
                  return (
                    <div key={xe.id_xe} className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                      {/* Vehicle header */}
                      <div className="flex items-center gap-3 mb-4 pb-3 border-b dark:border-gray-800">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0">
                          {xe.anh_chinh ? (
                            <img src={xe.anh_chinh} alt={xe.ten_xe} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Bike className="w-5 h-5 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{xe.ten_xe}</p>
                          <p className="text-xs text-gray-400">{xe.bien_so}{xe.mau_xe ? ` · ${xe.mau_xe}` : ""}</p>
                        </div>
                        <span className="ml-auto text-xs text-primary font-medium">{fmtCurrency(xe.gia_thue)}/ngày</span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1 font-medium flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> Địa điểm nhận xe
                          </label>
                          <input
                            type="text"
                            value={det.noi_nhan}
                            onChange={e => updateDetail(xe.id_xe, { noi_nhan: e.target.value })}
                            className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1 font-medium flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> Địa điểm trả xe
                          </label>
                          <input
                            type="text"
                            value={det.noi_tra}
                            onChange={e => updateDetail(xe.id_xe, { noi_tra: e.target.value })}
                            className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                          />
                        </div>
                      </div>

                      {/* Driver info */}
                      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4">
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5" />
                          Người lái xe #{idx + 1}
                        </p>
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Họ và tên</label>
                            <input
                              type="text"
                              placeholder="Tên người lái"
                              value={det.driver_ten}
                              onChange={e => updateDetail(xe.id_xe, { driver_ten: e.target.value })}
                              className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Số điện thoại</label>
                            <input
                              type="tel"
                              placeholder="0901234567"
                              value={det.driver_sdt}
                              onChange={e => updateDetail(xe.id_xe, { driver_sdt: e.target.value })}
                              className="w-full px-3 py-2 text-sm border dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-white"
                            />
                          </div>
                        </div>

                        {/* Document uploads */}
                        <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1.5">
                          <IdCard className="w-3.5 h-3.5" />
                          Giấy tờ tùy thân
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <DocUploadField
                            label="CCCD mặt trước *"
                            required
                            value={det.cccd_truoc}
                            onChange={f => handleFileUpload(xe.id_xe, "cccd_truoc", f)}
                          />
                          <DocUploadField
                            label="CCCD mặt sau *"
                            required
                            value={det.cccd_sau}
                            onChange={f => handleFileUpload(xe.id_xe, "cccd_sau", f)}
                          />
                          <DocUploadField
                            label="Hộ chiếu (tùy chọn)"
                            value={det.ho_chieu}
                            onChange={f => handleFileUpload(xe.id_xe, "ho_chieu", f)}
                          />
                          <DocUploadField
                            label="Bằng lái xe (tùy chọn)"
                            value={det.bang_lai}
                            onChange={f => handleFileUpload(xe.id_xe, "bang_lai", f)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>
            )}
          </div>

          {/* ── Right Column: Summary ── */}
          <div className="w-72 flex-shrink-0 sticky top-24">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5 space-y-4">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide">Tóm tắt đơn thuê</h3>

              {/* Customer */}
              <div>
                <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide font-medium">Khách hàng</p>
                {selectedCust ? (
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-white">{selectedCust.ten.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white leading-tight">{selectedCust.ten}</p>
                      <p className="text-xs text-gray-400">{selectedCust.sdt || "—"}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-300 dark:text-gray-600 italic">Chưa chọn</p>
                )}
              </div>

              <div className="border-t dark:border-gray-800" />

              {/* Vehicles */}
              <div>
                <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide font-medium">Xe thuê ({selectedXeItems.length})</p>
                {selectedXeItems.length > 0 ? (
                  <div className="space-y-2">
                    {selectedXeItems.map(xe => (
                      <div key={xe.id_xe} className="flex items-center justify-between text-xs">
                        <span className="text-gray-700 dark:text-gray-300 flex-1 truncate">{xe.ten_xe}</span>
                        <span className="text-gray-500 shrink-0 ml-2">{fmtCurrency(xe.gia_thue)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-300 dark:text-gray-600 italic">Chưa chọn</p>
                )}
              </div>

              <div className="border-t dark:border-gray-800" />

              {/* Dates */}
              <div>
                <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide font-medium">Thời gian</p>
                {ngayThue ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Nhận xe:</span>
                      <span className="text-gray-900 dark:text-white font-medium text-right">{fmtDate(ngayThue)}</span>
                    </div>
                    {ngayTra && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Trả xe:</span>
                        <span className="text-gray-900 dark:text-white font-medium text-right">{fmtDate(ngayTra)}</span>
                      </div>
                    )}
                    {days > 0 && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Số ngày:</span>
                        <span className="text-primary font-semibold">{days < 1 ? "0.5 ngày" : `${days} ngày`}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-300 dark:text-gray-600 italic">Chưa chọn</p>
                )}
              </div>

              <div className="border-t dark:border-gray-800" />

              {/* Price */}
              <div className="space-y-2">
                {selectedXeItems.length > 0 && days > 0 && selectedXeItems.map(xe => (
                  <div key={xe.id_xe} className="flex justify-between text-xs">
                    <span className="text-gray-500 truncate flex-1">{xe.ten_xe.split(" ").slice(0, 2).join(" ")} × {days < 1 ? "0.5" : days}n</span>
                    <span className="text-gray-700 dark:text-gray-300 shrink-0 ml-2">{fmtCurrency(xe.gia_thue * days)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Tiền cọc:</span>
                  <span>{fmtCurrency(tienCoc)}</span>
                </div>
              </div>

              <div className="border-t dark:border-gray-800" />

              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">Tổng dự kiến</span>
                <span className="text-base font-bold text-primary">
                  {tongTien > 0 ? fmtCurrency(tongTien) : "—"}
                </span>
              </div>

              {availError && (
                <div className="flex items-start gap-1.5 p-2.5 bg-red-50 dark:bg-red-900/20 rounded-lg text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{availError}</span>
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="w-full py-2.5 bg-primary text-white font-semibold text-sm rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {submitting ? "Đang tạo đơn..." : "Tạo đơn thuê"}
              </button>

              <p className="text-[10px] text-gray-400 text-center">
                Đơn sẽ được tạo với trạng thái <strong>Chờ xác nhận</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
