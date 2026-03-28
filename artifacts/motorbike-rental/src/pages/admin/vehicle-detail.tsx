import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import AdminShell from "@/components/admin-shell";
import {
  ArrowLeft, Edit2, Trash2, Bike, Calendar, Package,
  ChevronLeft, ChevronRight, X, Save,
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

const XE_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  san_sang:        { label: "Sẵn sàng",       cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  da_dat:          { label: "Đã đặt",          cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  dang_su_dung:    { label: "Đang sử dụng",    cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  dang_bao_tri:    { label: "Đang bảo trì",    cls: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  ngung_hoat_dong: { label: "Ngừng hoạt động", cls: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
};

const LOAI_XE_OPTIONS = [
  { value: "tay_ga", label: "Tay ga" },
  { value: "xe_so",  label: "Xe số"  },
  { value: "con_tay",label: "Côn tay"},
];
const LOAI_XE_LABEL: Record<string, string> = { tay_ga: "Tay ga", xe_so: "Xe số", con_tay: "Côn tay" };

const PK_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  con_hang:    { label: "Còn hàng",    cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  het_hang:    { label: "Hết hàng",    cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  tot:         { label: "Tốt",         cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  binh_thuong: { label: "Bình thường", cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  hu_hong:     { label: "Hư hỏng",     cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
};

function Badge({ status, map }: { status: string; map: Record<string, { label: string; cls: string }> }) {
  const s = map[status] || { label: status, cls: "bg-gray-100 text-gray-600" };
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
    danger:    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50",
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      {children}
    </div>
  );
}

// ===== INFO TAB =====
function InfoTab({ xe, onEdit }: { xe: any; onEdit: () => void }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Biển số"><p className="text-sm font-medium font-mono">{xe.bien_so}</p></Field>
        <Field label="Tên xe"><p className="text-sm font-medium">{xe.ten_xe}</p></Field>
        <Field label="Hãng xe"><p className="text-sm font-medium">{xe.hang_xe}</p></Field>
        <Field label="Màu xe"><p className="text-sm font-medium">{xe.mau_xe || "—"}</p></Field>
        <Field label="Năm sản xuất"><p className="text-sm font-medium">{xe.nam_san_xuat || "—"}</p></Field>
        <Field label="Loại xe"><p className="text-sm font-medium">{LOAI_XE_LABEL[xe.loai_xe] || xe.loai_xe || "—"}</p></Field>
        <Field label="Giá thuê/ngày"><p className="text-sm font-medium">{fmtCurrency(Number(xe.gia_thue || 0))}</p></Field>
        <Field label="Trạng thái"><Badge status={xe.trang_thai} map={XE_STATUS_MAP} /></Field>
        {xe.mo_ta && (
          <div className="md:col-span-2">
            <Field label="Mô tả"><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">{xe.mo_ta}</p></Field>
          </div>
        )}
        {xe.anh_chinh && (
          <div className="md:col-span-2">
            <Field label="Ảnh xe">
              <img src={xe.anh_chinh} alt={xe.ten_xe} className="h-48 w-auto rounded-lg object-cover mt-1" />
            </Field>
          </div>
        )}
      </div>
    </div>
  );
}

// ===== EDIT MODE =====
function EditTab({ xe, onSave, onCancel }: { xe: any; onSave: (updated: any) => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    bien_so: xe.bien_so || "",
    ten_xe: xe.ten_xe || "",
    hang_xe: xe.hang_xe || "",
    mau_xe: xe.mau_xe || "",
    nam_san_xuat: xe.nam_san_xuat?.toString() || "",
    loai_xe: xe.loai_xe || "tay_ga",
    gia_thue: xe.gia_thue?.toString() || "",
    mo_ta: xe.mo_ta || "",
    trang_thai: xe.trang_thai || "san_sang",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inp = "w-full bg-gray-50 dark:bg-gray-700 border dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50";
  const lbl = "block text-xs text-gray-400 mb-1";

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.bien_so || !form.ten_xe || !form.hang_xe || !form.gia_thue) {
      setError("Vui lòng điền đầy đủ thông tin bắt buộc (*)"); return;
    }
    setSaving(true);
    try {
      const body = {
        bien_so: form.bien_so,
        ten_xe: form.ten_xe,
        hang_xe: form.hang_xe,
        mau_xe: form.mau_xe || null,
        nam_san_xuat: form.nam_san_xuat ? parseInt(form.nam_san_xuat) : null,
        loai_xe: form.loai_xe,
        gia_thue: parseFloat(form.gia_thue),
        mo_ta: form.mo_ta || null,
        trang_thai: form.trang_thai,
      };
      const r = await authFetch(`${API}/xe/${xe.id_xe}`, "PUT", body);
      const updated = await r.json();
      if (updated.error) { setError(updated.message || "Lỗi lưu dữ liệu"); setSaving(false); return; }
      onSave(updated);
    } catch {
      setError("Lỗi kết nối, thử lại sau");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={lbl}>Biển số *</label>
          <input className={inp} value={form.bien_so} onChange={e => set("bien_so", e.target.value)} placeholder="51A-12345" />
        </div>
        <div>
          <label className={lbl}>Tên xe *</label>
          <input className={inp} value={form.ten_xe} onChange={e => set("ten_xe", e.target.value)} placeholder="Honda Wave" />
        </div>
        <div>
          <label className={lbl}>Hãng xe *</label>
          <input className={inp} value={form.hang_xe} onChange={e => set("hang_xe", e.target.value)} placeholder="Honda" />
        </div>
        <div>
          <label className={lbl}>Màu xe</label>
          <input className={inp} value={form.mau_xe} onChange={e => set("mau_xe", e.target.value)} placeholder="Đen, Trắng, Đỏ..." />
        </div>
        <div>
          <label className={lbl}>Năm sản xuất</label>
          <input className={inp} type="number" value={form.nam_san_xuat} onChange={e => set("nam_san_xuat", e.target.value)} placeholder="2022" />
        </div>
        <div>
          <label className={lbl}>Loại xe</label>
          <select className={inp} value={form.loai_xe} onChange={e => set("loai_xe", e.target.value)}>
            {LOAI_XE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Giá thuê/ngày (VNĐ) *</label>
          <input className={inp} type="number" value={form.gia_thue} onChange={e => set("gia_thue", e.target.value)} placeholder="200000" />
        </div>
        <div>
          <label className={lbl}>Trạng thái</label>
          <select className={inp} value={form.trang_thai} onChange={e => set("trang_thai", e.target.value)}>
            {Object.entries(XE_STATUS_MAP).map(([v, { label }]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className={lbl}>Mô tả</label>
          <textarea className={`${inp} h-28 resize-none`} value={form.mo_ta} onChange={e => set("mo_ta", e.target.value)} placeholder="Mô tả xe..." />
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <Btn onClick={handleSave} disabled={saving}>
          <Save className="w-4 h-4" />{saving ? "Đang lưu..." : "Lưu"}
        </Btn>
        <Btn variant="secondary" onClick={onCancel} disabled={saving}>Hủy</Btn>
      </div>
    </div>
  );
}

// ===== CALENDAR TAB =====
const DAYS_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const MONTHS_VI = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];

type EventType = "booking_wait" | "booking_active" | "maintenance";
interface CalEvent {
  start: Date; end: Date; type: EventType;
  label: string; ma_don?: string; ten_khach?: string; sdt?: string;
}

const BOOKING_WAIT_STATUSES = new Set(["cho_xac_nhan","da_xac_nhan","cho_ky_hop_dong","cho_nhan_xe"]);

function buildEvents(calData: any): CalEvent[] {
  if (!calData) return [];
  const events: CalEvent[] = [];

  (calData.bookings || []).forEach((b: any) => {
    if (!b.ngay_thue || !b.ngay_tra) return;
    const isActive = b.trang_thai === "dang_thue";
    events.push({
      start: new Date(b.ngay_thue),
      end: new Date(b.ngay_tra),
      type: isActive ? "booking_active" : "booking_wait",
      label: b.ten_khach || b.ma_don || "Đặt xe",
      ma_don: b.ma_don,
      ten_khach: b.ten_khach,
      sdt: b.sdt_khach,
    });
  });

  (calData.contracts || []).forEach((c: any) => {
    if (!c.ngay_thue || !c.ngay_tra) return;
    events.push({
      start: new Date(c.ngay_thue),
      end: new Date(c.ngay_tra),
      type: "booking_active",
      label: c.ma_don || "Hợp đồng",
      ma_don: c.ma_don,
    });
  });

  (calData.maintenance || []).forEach((m: any) => {
    if (!m.ngay_bat_dau) return;
    const s = new Date(m.ngay_bat_dau);
    const e = new Date(s); e.setDate(e.getDate() + 1);
    events.push({
      start: s, end: e,
      type: "maintenance",
      label: m.loai_bao_tri || "Bảo trì",
    });
  });

  return events;
}

function getEventsForDay(date: Date, events: CalEvent[]): CalEvent[] {
  const dayStart = new Date(date); dayStart.setHours(0,0,0,0);
  const dayEnd   = new Date(date); dayEnd.setHours(23,59,59,999);
  return events.filter(ev => {
    const s = new Date(ev.start); s.setHours(0,0,0,0);
    const e = new Date(ev.end);   e.setHours(23,59,59,999);
    return dayStart <= e && dayEnd >= s;
  });
}

const EVENT_STYLE: Record<EventType, { bar: string; bg: string; text: string; dot: string }> = {
  booking_wait:   { bar: "bg-yellow-400", bg: "bg-yellow-50 dark:bg-yellow-900/20", text: "text-yellow-800 dark:text-yellow-300", dot: "bg-yellow-400" },
  booking_active: { bar: "bg-blue-500",   bg: "bg-blue-50 dark:bg-blue-900/20",     text: "text-blue-800 dark:text-blue-300",   dot: "bg-blue-500" },
  maintenance:    { bar: "bg-gray-400",   bg: "bg-gray-100 dark:bg-gray-700",       text: "text-gray-700 dark:text-gray-300",  dot: "bg-gray-400" },
};

interface DayPopupProps { date: Date; events: CalEvent[]; onClose: () => void }
function DayPopup({ date, events, onClose }: DayPopupProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <p className="font-semibold text-sm text-gray-900 dark:text-white">
            {date.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        {events.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Không có sự kiện</p>
        ) : (
          <div className="space-y-3">
            {events.map((ev, i) => {
              const st = EVENT_STYLE[ev.type];
              return (
                <div key={i} className={`rounded-xl p-3 ${st.bg}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${st.dot}`} />
                    <span className={`text-xs font-bold ${st.text}`}>
                      {ev.type === "booking_wait" ? "Chờ nhận xe" : ev.type === "booking_active" ? "Đang thuê" : "Bảo trì"}
                    </span>
                  </div>
                  {ev.ma_don && (
                    <p className={`font-mono font-bold text-sm ${st.text}`}>{ev.ma_don}</p>
                  )}
                  {ev.ten_khach && (
                    <p className={`text-sm ${st.text}`}>{ev.ten_khach}{ev.sdt ? ` · ${ev.sdt}` : ""}</p>
                  )}
                  {!ev.ten_khach && !ev.ma_don && (
                    <p className={`text-sm ${st.text}`}>{ev.label}</p>
                  )}
                  <p className={`text-xs mt-1 opacity-70 ${st.text}`}>
                    {fmtDate(ev.start)} → {fmtDate(ev.end)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function CalendarTab({ id }: { id: number }) {
  const today = new Date();
  const [year, setYear]     = useState(today.getFullYear());
  const [month, setMonth]   = useState(today.getMonth());
  const [calData, setCalData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [popup, setPopup]   = useState<{ date: Date; events: CalEvent[] } | null>(null);

  useEffect(() => {
    setLoading(true);
    authFetch(`${API}/xe/${id}/calendar`)
      .then(r => r.json())
      .then(d => { setCalData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  const events = buildEvents(calData);

  const prevMonth = () => { if (month === 0) { setYear(y => y - 1); setMonth(11); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setYear(y => y + 1); setMonth(0); } else setMonth(m => m + 1); };

  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  if (loading) return <Spinner />;

  return (
    <>
      {popup && <DayPopup date={popup.date} events={popup.events} onClose={() => setPopup(null)} />}
      <div className="space-y-3">
        <div className="flex items-center gap-4">
          {(["booking_wait","booking_active","maintenance"] as EventType[]).map(t => (
            <div key={t} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <span className={`w-2.5 h-2.5 rounded-full ${EVENT_STYLE[t].dot}`} />
              {t === "booking_wait" ? "Chờ nhận xe" : t === "booking_active" ? "Đang thuê" : "Bảo trì"}
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b dark:border-gray-700">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-primary transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="font-semibold text-sm">{MONTHS_VI[month]} {year}</span>
            <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-primary transition-colors">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            {DAYS_VI.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-gray-400 py-2">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y dark:divide-gray-700/50">
            {cells.map((date, i) => {
              if (!date) return <div key={`e-${i}`} className="h-20 bg-gray-50/50 dark:bg-gray-900/20" />;
              const dayEvents = getEventsForDay(date, events);
              const isToday = date.toDateString() === today.toDateString();
              const hasEvents = dayEvents.length > 0;
              return (
                <button
                  key={date.getTime()}
                  onClick={() => setPopup({ date, events: dayEvents })}
                  className={`h-20 flex flex-col text-left p-1.5 transition-colors
                    ${hasEvents ? "hover:bg-gray-50 dark:hover:bg-gray-700/30 cursor-pointer" : "hover:bg-gray-50/50 dark:hover:bg-gray-700/20 cursor-default"}`}
                >
                  <span className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full mb-0.5 flex-shrink-0
                    ${isToday ? "bg-primary text-black font-bold" : "text-gray-600 dark:text-gray-300"}`}>
                    {date.getDate()}
                  </span>
                  <div className="flex flex-col gap-0.5 w-full overflow-hidden">
                    {dayEvents.slice(0, 2).map((ev, ei) => {
                      const st = EVENT_STYLE[ev.type];
                      return (
                        <div key={ei} className={`flex items-center gap-1 rounded px-1 py-0.5 ${st.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${st.dot}`} />
                          <span className={`text-[10px] truncate leading-none ${st.text} font-medium`}>
                            {ev.ten_khach || ev.ma_don || ev.label}
                          </span>
                        </div>
                      );
                    })}
                    {dayEvents.length > 2 && (
                      <span className="text-[10px] text-gray-400 px-1">+{dayEvents.length - 2} nữa</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

// ===== PHU KIEN TAB =====
function AccessoryPopup({ item, onClose }: { item: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{item.ten_phu_kien}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Phụ kiện #PK{String(item.id_phukien).padStart(4,"0")}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b dark:border-gray-700">
            <span className="text-sm text-gray-500">Tình trạng</span>
            {item.tinh_trang
              ? <Badge status={item.tinh_trang} map={PK_STATUS_MAP} />
              : <span className="text-sm text-gray-400">—</span>}
          </div>
          <div className="flex justify-between items-center py-2 border-b dark:border-gray-700">
            <span className="text-sm text-gray-500">Trạng thái</span>
            {item.trang_thai
              ? <Badge status={item.trang_thai} map={PK_STATUS_MAP} />
              : <span className="text-sm text-gray-400">—</span>}
          </div>
          {item.mo_ta && (
            <div className="py-2">
              <p className="text-xs text-gray-400 mb-1">Mô tả</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">{item.mo_ta}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AccessoriesTab({ id }: { id: number }) {
  const [items, setItems]     = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [popup, setPopup]     = useState<any>(null);

  useEffect(() => {
    setLoading(true);
    authFetch(`${API}/phukien/by-xe/${id}`)
      .then(r => r.json())
      .then(d => { setItems(d.phu_kien || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;

  return (
    <>
      {popup && <AccessoryPopup item={popup} onClose={() => setPopup(null)} />}
      {items.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Xe chưa có phụ kiện nào</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(pk => (
            <div
              key={pk.id_phukien}
              onClick={() => setPopup(pk)}
              className="flex items-center justify-between bg-white dark:bg-gray-800 border dark:border-gray-700 border-l-2 border-l-transparent rounded-xl px-4 py-3 cursor-pointer hover:border-l-primary transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{pk.ten_phu_kien}</p>
                <p className="text-xs text-gray-400 mt-0.5">#PK{String(pk.id_phukien).padStart(4,"0")}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {pk.tinh_trang && <Badge status={pk.tinh_trang} map={PK_STATUS_MAP} />}
                {pk.trang_thai && <Badge status={pk.trang_thai} map={PK_STATUS_MAP} />}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ===== MAIN PAGE =====
type Tab = "info" | "calendar" | "accessories";
const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "info",        label: "Thông tin xe", icon: Bike },
  { id: "calendar",    label: "Lịch",         icon: Calendar },
  { id: "accessories", label: "Phụ kiện",     icon: Package },
];

export default function VehicleDetail() {
  const [, params]    = useRoute("/admin/vehicles/:id");
  const [, setLocation] = useLocation();
  const id = parseInt(params?.id || "0");

  const [xe, setXe]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]     = useState<Tab>("info");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadXe = () => {
    if (!id) return;
    setLoading(true);
    authFetch(`${API}/xe/${id}`)
      .then(r => r.json())
      .then(d => { setXe(d); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { loadXe(); }, [id]);

  const handleDelete = async () => {
    if (!confirm("Xác nhận ngừng hoạt động xe này?")) return;
    setDeleting(true);
    await authFetch(`${API}/xe/${id}`, "DELETE");
    setDeleting(false);
    setLocation("/admin/xe");
  };

  const handleSaved = (updated: any) => {
    setXe((prev: any) => ({ ...prev, ...updated }));
    setEditing(false);
  };

  const headerContent = (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      <button
        onClick={() => setLocation("/admin/xe")}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-primary transition-colors flex-shrink-0"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Quay lại</span>
      </button>
      <span className="text-gray-300 dark:text-gray-600">/</span>
      <span className="text-sm font-semibold truncate text-gray-900 dark:text-white">
        {xe ? `${xe.ten_xe} · ${xe.bien_so}` : "Chi tiết xe"}
      </span>
    </div>
  );

  return (
    <AdminShell activeSlug="xe" headerContent={headerContent} title="Chi tiết xe">
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-5">
        {loading ? (
          <Spinner />
        ) : !xe || xe.error ? (
          <div className="text-center py-16 text-gray-400">
            <Bike className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="mb-4">Không tìm thấy xe</p>
            <Btn variant="secondary" onClick={() => setLocation("/admin/xe")}>
              <ArrowLeft className="w-4 h-4" />Quay lại danh sách
            </Btn>
          </div>
        ) : (
          <>
            {/* Header row */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold text-gray-900 dark:text-white">{xe.ten_xe}</h1>
                  <Badge status={xe.trang_thai} map={XE_STATUS_MAP} />
                </div>
                <p className="text-sm text-gray-400 mt-1 font-mono">{xe.bien_so}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Btn variant="secondary" onClick={() => setLocation("/admin/xe")}>
                  <ArrowLeft className="w-4 h-4" />Quay lại danh sách
                </Btn>
                {!editing && (
                  <Btn variant="secondary" onClick={() => { setEditing(true); setTab("info"); }}>
                    <Edit2 className="w-4 h-4" />Sửa
                  </Btn>
                )}
                <Btn variant="danger" onClick={handleDelete} disabled={deleting}>
                  <Trash2 className="w-4 h-4" />{deleting ? "Đang xử lý..." : "Xóa"}
                </Btn>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b dark:border-gray-700">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setTab(t.id); if (t.id !== "info") setEditing(false); }}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px
                    ${tab === t.id
                      ? "border-primary text-primary"
                      : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                  {t.id === "info" && editing && (
                    <span className="ml-1 text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">Sửa</span>
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div>
              {tab === "info" && !editing && <InfoTab xe={xe} onEdit={() => setEditing(true)} />}
              {tab === "info" && editing  && <EditTab xe={xe} onSave={handleSaved} onCancel={() => setEditing(false)} />}
              {tab === "calendar"    && <CalendarTab id={id} />}
              {tab === "accessories" && <AccessoriesTab id={id} />}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
