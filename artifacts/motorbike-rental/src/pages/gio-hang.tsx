import { useState, useEffect, useCallback } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useAuth } from "@/lib/auth-context";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2, Trash2, ShoppingCart, ArrowRight, Calendar,
  AlertCircle, Pencil, Check, X, ShieldCheck,
} from "lucide-react";
import { format, differenceInHours } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
const TIEN_COC = 1_000_000;

function calcSoNgay(ngay_thue: string | null, ngay_tra: string | null): number {
  if (!ngay_thue || !ngay_tra) return 0;
  const hours = differenceInHours(new Date(ngay_tra), new Date(ngay_thue));
  if (hours <= 0) return 0;
  if (hours < 8) return 0.5;
  return Math.max(1, Math.ceil(hours / 24));
}

function fmtDate(iso: string | null) {
  if (!iso) return "Chưa chọn";
  try { return format(new Date(iso), "dd/MM/yyyy HH:mm"); } catch { return iso; }
}

function toLocalDTInput(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch { return ""; }
}

interface CartItem {
  id_ctgiohang: number;
  id_xe: number;
  ngay_thue: string | null;
  ngay_tra: string | null;
  xe: {
    id_xe: number;
    ten_xe: string;
    hang_xe: string;
    bien_so: string;
    gia_thue: number;
    hinh_anh: string[];
    anh_chinh: string | null;
    [key: string]: any;
  } | null;
}

interface Cart {
  id_giohang: number;
  chi_tiet: CartItem[];
}

function CartItemRow({
  item,
  onRemove,
  onUpdate,
  removing,
}: {
  item: CartItem;
  onRemove: (id: number) => void;
  onUpdate: (id: number, ngay_thue: string, ngay_tra: string) => Promise<void>;
  removing: number | null;
}) {
  const xe = item.xe;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startDT, setStartDT] = useState(toLocalDTInput(item.ngay_thue));
  const [endDT, setEndDT] = useState(toLocalDTInput(item.ngay_tra));
  const { toast } = useToast();

  const days = calcSoNgay(item.ngay_thue, item.ngay_tra);
  const giaThue = Number(xe?.gia_thue || 0);
  const subtotal = giaThue * days;
  const missingDates = !item.ngay_thue || !item.ngay_tra;

  const imageUrl =
    xe?.anh_chinh ||
    xe?.hinh_anh?.[0] ||
    "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400&q=80";

  const handleSave = async () => {
    if (!startDT || !endDT) {
      toast({ variant: "destructive", title: "Vui lòng chọn cả hai thời điểm" });
      return;
    }
    const s = new Date(startDT);
    const e = new Date(endDT);
    if (e <= s) {
      toast({ variant: "destructive", title: "Ngày trả phải sau ngày nhận" });
      return;
    }
    setSaving(true);
    await onUpdate(item.id_ctgiohang, new Date(startDT).toISOString(), new Date(endDT).toISOString());
    setSaving(false);
    setEditing(false);
  };

  const handleCancel = () => {
    setStartDT(toLocalDTInput(item.ngay_thue));
    setEndDT(toLocalDTInput(item.ngay_tra));
    setEditing(false);
  };

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex gap-4 p-5">
        {/* Thumbnail */}
        <Link href={`/xe/${xe?.id_xe}`} className="flex-shrink-0">
          <div className="w-28 h-24 rounded-xl overflow-hidden bg-muted">
            <img
              src={imageUrl}
              alt={xe?.ten_xe}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <Link href={`/xe/${xe?.id_xe}`}>
                <h3 className="font-bold text-base leading-tight hover:text-primary transition-colors line-clamp-1">
                  {xe?.ten_xe || "Xe không xác định"}
                </h3>
              </Link>
              <p className="text-xs text-muted-foreground mt-0.5">{xe?.hang_xe} • {xe?.bien_so}</p>
            </div>
            <button
              onClick={() => onRemove(item.id_ctgiohang)}
              disabled={removing === item.id_ctgiohang}
              className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all flex-shrink-0"
              title="Xóa khỏi giỏ"
            >
              {removing === item.id_ctgiohang
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Trash2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Dates */}
          {editing ? (
            <div className="mt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Ngày nhận xe</Label>
                  <Input
                    type="datetime-local"
                    value={startDT}
                    onChange={e => {
                      setStartDT(e.target.value);
                      if (endDT && new Date(e.target.value) >= new Date(endDT)) {
                        const next = new Date(e.target.value);
                        next.setDate(next.getDate() + 1);
                        const pad = (n: number) => String(n).padStart(2, "0");
                        setEndDT(`${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(next.getHours())}:${pad(next.getMinutes())}`);
                      }
                    }}
                    className="h-8 text-xs rounded-lg"
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs">Ngày trả xe</Label>
                  <Input
                    type="datetime-local"
                    value={endDT}
                    min={startDT}
                    onChange={e => setEndDT(e.target.value)}
                    className="h-8 text-xs rounded-lg"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="h-7 text-xs rounded-lg" onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Check className="w-3 h-3 mr-1" />}
                  Lưu
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg" onClick={handleCancel}>
                  <X className="w-3 h-3 mr-1" /> Hủy
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <div className={cn(
                "flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg",
                missingDates ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400" : "bg-secondary"
              )}>
                <Calendar className="w-3 h-3" />
                <span>
                  {missingDates
                    ? "Chưa chọn thời gian"
                    : `${fmtDate(item.ngay_thue)} → ${fmtDate(item.ngay_tra)}`}
                </span>
              </div>
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Pencil className="w-3 h-3" />
                {missingDates ? "Chọn ngày" : "Sửa"}
              </button>
            </div>
          )}

          {/* Missing dates warning */}
          {missingDates && !editing && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              Chọn thời gian để tính giá chính xác
            </div>
          )}

          {/* Price row */}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {giaThue.toLocaleString("vi-VN")}đ/ngày
              {days > 0 && ` × ${days} ngày`}
            </span>
            <span className={cn(
              "font-bold text-base",
              days > 0 ? "text-primary" : "text-muted-foreground"
            )}>
              {days > 0 ? `${subtotal.toLocaleString("vi-VN")}đ` : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="px-5 pb-4 pt-0 flex gap-2 border-t border-border/50">
        <Link href={`/dat-xe/${xe?.id_xe}`} className="flex-1 mt-3">
          <Button size="sm" className="w-full rounded-xl text-xs">
            Đặt xe này <ArrowRight className="w-3 h-3 ml-1.5" />
          </Button>
        </Link>
        <Link href={`/xe/${xe?.id_xe}`} className="flex-shrink-0 mt-3">
          <Button variant="outline" size="sm" className="rounded-xl text-xs">
            Xem chi tiết
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function GioHang() {
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<number | null>(null);

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch(`${API}/giohang`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Lỗi kết nối");
      }
      setCart(await res.json());
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi tải giỏ hàng", description: err.message });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (isStaff || isAdmin) { setLocation("/"); return; }
    fetchCart();
  }, [isAuthenticated, isStaff, isAdmin, fetchCart, setLocation]);

  const handleRemove = async (id: number) => {
    setRemoving(id);
    try {
      const res = await fetch(`${API}/giohang/xoa/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      await fetchCart();
      toast({ title: "Đã xóa", description: "Đã xóa xe khỏi giỏ hàng" });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không xóa được mục này" });
    } finally {
      setRemoving(null);
    }
  };

  const handleUpdate = async (id: number, ngay_thue: string, ngay_tra: string) => {
    try {
      const res = await fetch(`${API}/giohang/sua/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ngay_thue, ngay_tra }),
      });
      if (!res.ok) throw new Error();
      await fetchCart();
      toast({ title: "Đã cập nhật thời gian" });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không cập nhật được thời gian" });
    }
  };

  const items: CartItem[] = cart?.chi_tiet || [];
  const total = items.reduce((sum, item) => {
    const days = calcSoNgay(item.ngay_thue, item.ngay_tra);
    return sum + Number(item.xe?.gia_thue || 0) * days;
  }, 0);
  const itemsWithDates = items.filter(i => i.ngay_thue && i.ngay_tra);

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="bg-secondary/20 min-h-screen py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Giỏ hàng</h1>
                <p className="text-muted-foreground text-sm">{items.length} xe đã lưu</p>
              </div>
            </div>
            <Link href="/xe">
              <Button variant="outline" size="sm" className="rounded-xl hidden sm:flex">
                + Thêm xe
              </Button>
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-24 bg-card rounded-3xl border border-border shadow-sm">
              <ShoppingCart className="w-16 h-16 text-muted-foreground/30 mx-auto mb-5" />
              <h2 className="text-xl font-semibold mb-2">Giỏ hàng trống</h2>
              <p className="text-muted-foreground mb-8 max-w-xs mx-auto">
                Hãy khám phá danh sách xe và thêm xe yêu thích vào giỏ hàng
              </p>
              <Link href="/xe">
                <Button size="lg" className="rounded-xl px-8">
                  Xem xe cho thuê <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Cart items list */}
              <div className="lg:col-span-2 space-y-4">
                {items.map((item) => (
                  <CartItemRow
                    key={item.id_ctgiohang}
                    item={item}
                    onRemove={handleRemove}
                    onUpdate={handleUpdate}
                    removing={removing}
                  />
                ))}
              </div>

              {/* Summary sidebar */}
              <div className="lg:col-span-1">
                <div className="bg-card border border-border rounded-2xl p-6 sticky top-28 shadow-sm space-y-5">
                  <h3 className="font-bold text-lg">Tóm tắt đơn hàng</h3>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Số xe</span>
                      <span className="font-medium">{items.length} xe</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Xe có đặt ngày</span>
                      <span className="font-medium">{itemsWithDates.length}/{items.length}</span>
                    </div>
                    <div className="flex justify-between border-t border-border/50 pt-2">
                      <span className="text-muted-foreground">Tạm tính</span>
                      <span className="font-semibold">{total.toLocaleString("vi-VN")}đ</span>
                    </div>
                  </div>

                  {/* Deposit info */}
                  <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                    <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">Tiền đặt cọc / xe</div>
                      <div className="text-sm font-bold text-amber-700 dark:text-amber-400">{TIEN_COC.toLocaleString("vi-VN")}đ</div>
                      <div className="text-xs text-amber-600/80 dark:text-amber-500">Hoàn trả khi trả xe đúng hạn</div>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="border-t border-border/50 pt-4">
                    <div className="flex justify-between font-bold text-xl mb-1">
                      <span>Tổng tạm tính</span>
                      <span className="text-primary">{total.toLocaleString("vi-VN")}đ</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Chưa bao gồm tiền đặt cọc</p>
                  </div>

                  {itemsWithDates.length === 0 && items.length > 0 && (
                    <div className="flex items-start gap-2 p-3 bg-secondary rounded-xl text-xs text-muted-foreground">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                      Chọn ngày thuê cho từng xe để tính giá chính xác
                    </div>
                  )}

                  <Link href="/xe">
                    <Button variant="outline" className="w-full rounded-xl">
                      + Thêm xe khác
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
