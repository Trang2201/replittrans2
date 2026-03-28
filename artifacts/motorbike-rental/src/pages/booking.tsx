import { MainLayout } from "@/components/layout/MainLayout";
import { useParams, useLocation, Link } from "wouter";
import { useGetXe } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight, MapPin, Clock, Package, ShieldCheck, ArrowLeft, CheckCircle2, Tag, X } from "lucide-react";
import { differenceInHours, differenceInMinutes } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// Demo promo codes
const PROMO_CODES: Record<string, { label: string; type: "percent" | "fixed"; value: number }> = {
  "MOTO10": { label: "Giảm 10%", type: "percent", value: 10 },
  "MOTO50K": { label: "Giảm 50,000đ", type: "fixed", value: 50_000 },
  "WELCOME": { label: "Khách mới giảm 15%", type: "percent", value: 15 },
};

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
const TIEN_COC = 1_000_000;

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function calcSoNgay(start: Date, end: Date): number {
  const hours = differenceInHours(end, start);
  if (hours <= 0) return 0;
  if (hours < 8) return 0.5;
  return Math.max(1, Math.ceil(hours / 24));
}

export default function Booking() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const { data: bike, isLoading: bikeLoading } = useGetXe(Number(id));

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [startDT, setStartDT] = useState<Date>(now);
  const [endDT, setEndDT] = useState<Date>(tomorrow);
  const [noiNhan, setNoiNhan] = useState("");
  const [noiTra, setNoiTra] = useState("");
  const [accessories, setAccessories] = useState<any[]>([]);
  const [selectedAcc, setSelectedAcc] = useState<Set<number>>(new Set());
  const [accLoading, setAccLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<null | { code: string; label: string; type: "percent" | "fixed"; value: number }>(null);
  const [promoError, setPromoError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      toast({ title: "Yêu cầu đăng nhập", description: "Vui lòng đăng nhập để đặt xe." });
      setLocation("/dang-nhap");
    }
  }, [isAuthenticated, setLocation, toast]);

  const fetchAcc = useCallback(async () => {
    if (!id) return;
    setAccLoading(true);
    try {
      const res = await fetch(`${API}/phukien/public/${id}`);
      const data = await res.json();
      setAccessories(data.data || []);
    } catch {
    } finally {
      setAccLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAcc(); }, [fetchAcc]);

  if (bikeLoading || !bike) {
    return (
      <MainLayout>
        <div className="flex justify-center py-24">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  const soNgay = calcSoNgay(startDT, endDT);
  const giaThueNgay = Number(bike.gia_thue ?? 0);
  const tienThue = giaThueNgay * soNgay;
  const durationHours = Math.max(0, differenceInHours(endDT, startDT));
  const durationMinutes = Math.max(0, differenceInMinutes(endDT, startDT));

  const discount = appliedPromo
    ? appliedPromo.type === "percent"
      ? Math.round(tienThue * appliedPromo.value / 100)
      : Math.min(appliedPromo.value, tienThue)
    : 0;
  const totalCost = Math.max(0, tienThue - discount);

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) { setPromoError("Vui lòng nhập mã khuyến mãi"); return; }
    const promo = PROMO_CODES[code];
    if (!promo) { setPromoError("Mã khuyến mãi không hợp lệ"); return; }
    setAppliedPromo({ code, ...promo });
    setPromoError("");
    toast({ title: `Áp dụng thành công: ${promo.label}` });
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode("");
    setPromoError("");
  };

  const toggleAcc = (id_pk: number) => {
    setSelectedAcc(prev => {
      const next = new Set(prev);
      if (next.has(id_pk)) next.delete(id_pk);
      else next.add(id_pk);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (soNgay <= 0) {
      toast({ variant: "destructive", title: "Thời gian không hợp lệ", description: "Ngày trả phải sau ngày nhận" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/donthue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ngay_thue: startDT.toISOString(),
          ngay_tra_du_kien: endDT.toISOString(),
          chi_tiet: [{
            id_xe: bike.id_xe,
            gia_thue: totalCost,
            ngay_thue: startDT.toISOString(),
            ngay_tra: endDT.toISOString(),
            noi_nhan_xe: noiNhan || null,
            noi_tra_xe: noiTra || null,
          }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đặt xe thất bại");
      toast({ title: "Đặt xe thành công!", description: "Đơn thuê đã được gửi, chờ xác nhận." });
      setLocation(`/don-thue/${data.id_don}`);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message || "Không thể đặt xe, thử lại sau" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="bg-secondary/20 min-h-screen py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href={`/xe/${bike.id_xe}`} className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors font-medium mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" /> Quay lại chi tiết xe
          </Link>

          <h1 className="text-3xl font-bold mb-8">Đặt xe</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* FORM */}
            <div className="lg:col-span-2 space-y-5">
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Thời gian */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="p-2 bg-primary/10 rounded-lg"><Clock className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold">Thời gian thuê</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Ngày & giờ nhận xe</Label>
                      <Input
                        type="datetime-local"
                        value={toLocalDateTimeInput(startDT)}
                        min={toLocalDateTimeInput(now)}
                        onChange={e => {
                          const d = new Date(e.target.value);
                          setStartDT(d);
                          if (d >= endDT) {
                            const next = new Date(d);
                            next.setDate(next.getDate() + 1);
                            setEndDT(next);
                          }
                        }}
                        className="h-11 rounded-xl"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Ngày & giờ trả xe</Label>
                      <Input
                        type="datetime-local"
                        value={toLocalDateTimeInput(endDT)}
                        min={toLocalDateTimeInput(startDT)}
                        onChange={e => setEndDT(new Date(e.target.value))}
                        className="h-11 rounded-xl"
                        required
                      />
                    </div>
                  </div>

                  {durationMinutes > 0 && (
                    <div className="mt-4 p-3 bg-secondary/60 rounded-xl text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-4 h-4 text-primary" />
                        <span>
                          Thời gian thuê: <span className="font-semibold text-foreground">{durationHours}h{durationMinutes % 60 > 0 ? ` ${durationMinutes % 60}m` : ""}</span>
                          {" "}→ Tính{" "}
                          <span className="font-semibold text-primary">
                            {soNgay === 0.5 ? "0.5 ngày (dưới 8 tiếng)" : `${soNgay} ngày`}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Địa điểm */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="p-2 bg-primary/10 rounded-lg"><MapPin className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold">Địa điểm</h3>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Nơi nhận xe</Label>
                      <Input
                        value={noiNhan}
                        onChange={e => setNoiNhan(e.target.value)}
                        placeholder="VD: 123 Nguyễn Huệ, Q1, TP.HCM"
                        className="h-11 rounded-xl"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Nơi trả xe</Label>
                      <Input
                        value={noiTra}
                        onChange={e => setNoiTra(e.target.value)}
                        placeholder="VD: Sân bay Tân Sơn Nhất hoặc cùng nơi nhận"
                        className="h-11 rounded-xl"
                      />
                      <button
                        type="button"
                        className="text-xs text-primary hover:underline"
                        onClick={() => setNoiTra(noiNhan)}
                      >
                        Trả cùng nơi nhận
                      </button>
                    </div>
                  </div>
                </div>

                {/* Phụ kiện */}
                {(accLoading || accessories.length > 0) && (
                  <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-5">
                      <div className="p-2 bg-primary/10 rounded-lg"><Package className="w-5 h-5 text-primary" /></div>
                      <h3 className="text-lg font-semibold">Phụ kiện đi kèm</h3>
                    </div>

                    {accLoading ? (
                      <div className="flex justify-center py-4">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {accessories.map(pk => (
                          <button
                            key={pk.id_phukien}
                            type="button"
                            onClick={() => toggleAcc(pk.id_phukien)}
                            className={cn(
                              "flex items-center gap-3 p-3 rounded-xl border text-left transition-all",
                              selectedAcc.has(pk.id_phukien)
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-border hover:border-primary/40 hover:bg-secondary/50"
                            )}
                          >
                            <div className={cn(
                              "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
                              selectedAcc.has(pk.id_phukien) ? "border-primary bg-primary" : "border-muted-foreground"
                            )}>
                              {selectedAcc.has(pk.id_phukien) && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm">{pk.ten_phu_kien}</div>
                              {pk.tinh_trang && <div className="text-xs text-muted-foreground">{pk.tinh_trang}</div>}
                            </div>
                            <div className="text-xs text-muted-foreground flex-shrink-0">Miễn phí</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Mã khuyến mãi */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-primary/10 rounded-lg"><Tag className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold">Mã khuyến mãi</h3>
                  </div>

                  {appliedPromo ? (
                    <div className="flex items-center justify-between p-3.5 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
                        <div>
                          <div className="font-mono font-bold text-green-700 dark:text-green-300">{appliedPromo.code}</div>
                          <div className="text-sm text-green-600 dark:text-green-400">{appliedPromo.label}</div>
                        </div>
                      </div>
                      <button type="button" onClick={handleRemovePromo} className="p-1 rounded-lg hover:bg-green-100 dark:hover:bg-green-900 text-green-600 dark:text-green-400 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          value={promoCode}
                          onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoError(""); }}
                          placeholder="Nhập mã khuyến mãi (VD: MOTO10)"
                          className="h-11 rounded-xl font-mono tracking-wider"
                          onKeyDown={e => e.key === "Enter" && (e.preventDefault(), handleApplyPromo())}
                        />
                        <Button type="button" variant="outline" onClick={handleApplyPromo} className="h-11 px-5 rounded-xl flex-shrink-0">Áp dụng</Button>
                      </div>
                      {promoError && <p className="text-sm text-destructive">{promoError}</p>}
                      <p className="text-xs text-muted-foreground">Thử: MOTO10 · MOTO50K · WELCOME</p>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-14 text-lg rounded-xl shadow-lg shadow-primary/20"
                  disabled={submitting || soNgay <= 0}
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                  Xác Nhận Đặt Xe <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </form>
            </div>

            {/* ORDER SUMMARY */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-2xl p-6 sticky top-28 shadow-sm space-y-5">
                <h3 className="font-bold text-lg">Tóm tắt đơn hàng</h3>

                {/* Bike info */}
                <div className="flex gap-3">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                    <img
                      src={bike.hinh_anh?.[0] || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=200&q=80"}
                      alt={bike.ten_xe}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold leading-tight">{bike.ten_xe}</div>
                    <div className="text-sm text-muted-foreground">{bike.bien_so}</div>
                    {bike.hang_xe && <div className="text-xs text-muted-foreground">{bike.hang_xe}</div>}
                  </div>
                </div>

                {/* Pricing breakdown */}
                <div className="space-y-2.5 text-sm border-t border-border/50 pt-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Đơn giá</span>
                    <span className="font-medium">{giaThueNgay.toLocaleString("vi-VN")}đ/ngày</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Số ngày thuê</span>
                    <span className="font-medium">{soNgay > 0 ? `${soNgay} ngày` : "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tiền thuê</span>
                    <span className="font-medium">{tienThue.toLocaleString("vi-VN")}đ</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600 dark:text-green-400">
                      <span className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" />{appliedPromo?.code}</span>
                      <span className="font-medium">−{discount.toLocaleString("vi-VN")}đ</span>
                    </div>
                  )}
                </div>

                {/* Deposit box */}
                <div className="flex items-start gap-3 p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                  <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-amber-800 dark:text-amber-300">Tiền đặt cọc</div>
                    <div className="text-lg font-bold text-amber-700 dark:text-amber-400">{TIEN_COC.toLocaleString("vi-VN")}đ</div>
                    <div className="text-xs text-amber-600/80 dark:text-amber-500 mt-0.5">Hoàn trả khi trả xe đúng hạn</div>
                  </div>
                </div>

                {/* Selected accessories */}
                {selectedAcc.size > 0 && (
                  <div className="text-sm">
                    <div className="font-medium mb-2">Phụ kiện đã chọn:</div>
                    <div className="space-y-1">
                      {accessories.filter(a => selectedAcc.has(a.id_phukien)).map(a => (
                        <div key={a.id_phukien} className="flex items-center gap-1.5 text-muted-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                          <span>{a.ten_phu_kien}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Total */}
                <div className="border-t border-border/50 pt-4 flex justify-between items-center">
                  <span className="font-bold text-lg">Tổng tiền thuê</span>
                  <span className="font-bold text-2xl text-primary">{totalCost.toLocaleString("vi-VN")}đ</span>
                </div>
                <p className="text-xs text-muted-foreground -mt-3">Chưa bao gồm tiền đặt cọc</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
