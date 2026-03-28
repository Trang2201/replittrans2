import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useGetXe } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Loader2, ArrowLeft, Star, Settings, ShieldCheck,
  ShoppingCart, CheckCircle2, ChevronLeft, ChevronRight, User
} from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

function StarRow({ score, max = 5 }: { score: number; max?: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={cn("w-4 h-4", i < Math.round(score) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")}
        />
      ))}
    </div>
  );
}

export default function BikeDetail() {
  const { id } = useParams();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const { toast } = useToast();

  const { data: bike, isLoading } = useGetXe(Number(id));
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsAvg, setReviewsAvg] = useState<number | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`${API}/danhgia?id_xe=${id}`)
      .then(r => r.json())
      .then(d => { setReviews(d.data || []); setReviewsAvg(d.avg_so_sao); })
      .catch(() => {})
      .finally(() => setReviewsLoading(false));
  }, [id]);

  const images: string[] = bike?.hinh_anh && bike.hinh_anh.length > 0
    ? bike.hinh_anh
    : ["https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1200&q=80"];

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast({ title: "Yêu cầu đăng nhập", description: "Vui lòng đăng nhập để thêm vào giỏ hàng" });
      return;
    }
    if (isStaff || isAdmin) {
      toast({ title: "Không thể thêm", description: "Chức năng này chỉ dành cho khách hàng" });
      return;
    }
    setAddingToCart(true);
    try {
      const res = await fetch(`${API}/giohang/them`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_xe: bike!.id_xe }),
      });
      if (!res.ok) throw new Error();
      setAddedToCart(true);
      toast({ title: "Đã thêm vào giỏ hàng!", description: `${bike!.ten_xe} đã được thêm vào giỏ hàng` });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không thể thêm vào giỏ hàng" });
    } finally {
      setAddingToCart(false);
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!bike) {
    return (
      <MainLayout>
        <div className="text-center py-24">
          <h2 className="text-2xl font-semibold">Không tìm thấy thông tin xe</h2>
          <Link href="/xe"><Button className="mt-4">Quay lại danh sách</Button></Link>
        </div>
      </MainLayout>
    );
  }

  const isAvailable = bike.trang_thai === "san_sang";

  return (
    <MainLayout>
      <div className="bg-secondary/20 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link href="/xe" className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors font-medium mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" /> Quay lại danh sách
          </Link>

          <div className="flex flex-col lg:flex-row gap-12">
            {/* LEFT: Image Gallery */}
            <div className="w-full lg:w-3/5 space-y-3">
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-card border border-border shadow-lg group">
                <img
                  src={images[activeImage]}
                  alt={bike.ten_xe}
                  className="w-full h-full object-cover transition-all duration-500"
                />
                {images.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImage(i => (i - 1 + images.length) % images.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 backdrop-blur flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background shadow"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveImage(i => (i + 1) % images.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 backdrop-blur flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background shadow"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                      {activeImage + 1} / {images.length}
                    </div>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(i)}
                      className={cn(
                        "flex-shrink-0 w-20 h-16 rounded-xl overflow-hidden border-2 transition-all",
                        activeImage === i ? "border-primary shadow-md shadow-primary/20" : "border-border hover:border-primary/40"
                      )}
                    >
                      <img src={img} alt={`Ảnh ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: Details */}
            <div className="w-full lg:w-2/5 flex flex-col">
              <div className="mb-3 flex gap-2 flex-wrap">
                <StatusBadge status={bike.trang_thai} />
                {(bike as any).phan_khuc_ten && (
                  <div className="bg-foreground text-background px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center">
                    {(bike as any).phan_khuc_ten}
                  </div>
                )}
              </div>

              <h1 className="text-4xl font-bold text-foreground mb-2">{bike.ten_xe}</h1>

              <div className="flex flex-wrap items-center gap-3 text-muted-foreground mb-6">
                <span className="font-medium text-foreground">{bike.hang_xe}</span>
                {bike.nam_san_xuat && <span>• Năm {bike.nam_san_xuat}</span>}
                {bike.mau_xe && <span>• Màu {bike.mau_xe}</span>}
                {(reviewsAvg !== null || (bike.danh_gia_avg !== undefined && bike.danh_gia_avg !== null)) && (
                  <div className="flex items-center gap-1 text-amber-600 font-medium">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{(reviewsAvg ?? bike.danh_gia_avg)?.toFixed(1)} / 5.0</span>
                    <span className="text-muted-foreground text-sm">({reviews.length} đánh giá)</span>
                  </div>
                )}
              </div>

              {/* Price + Booking CTA */}
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm mb-6">
                <div className="text-sm text-muted-foreground mb-1">Giá thuê tiêu chuẩn</div>
                <div className="flex items-end gap-2 text-primary mb-5">
                  <span className="text-4xl font-bold">{Number(bike.gia_thue ?? 0).toLocaleString("vi-VN")}đ</span>
                  <span className="text-foreground/60 mb-1">/ ngày</span>
                </div>

                <div className="flex flex-col gap-2">
                  <Link href={isAvailable ? `/dat-xe/${bike.id_xe}` : "#"}>
                    <Button
                      size="lg"
                      className="w-full h-12 rounded-xl shadow-lg hover:shadow-xl transition-all"
                      disabled={!isAvailable}
                    >
                      {isAvailable ? "Đặt xe ngay" : "Xe hiện đang bận"}
                    </Button>
                  </Link>

                  {!isStaff && !isAdmin && (
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full h-12 rounded-xl"
                      onClick={handleAddToCart}
                      disabled={addingToCart || addedToCart}
                    >
                      {addingToCart ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : addedToCart ? (
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                      ) : (
                        <ShoppingCart className="w-4 h-4 mr-2" />
                      )}
                      {addedToCart ? "Đã thêm vào giỏ hàng" : "Thêm vào giỏ hàng"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Specs */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b border-border pb-2">Thông số kỹ thuật</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 text-primary rounded-lg"><Settings className="w-4 h-4" /></div>
                    <div>
                      <div className="text-xs text-muted-foreground">Biển số</div>
                      <div className="font-medium text-sm">{bike.bien_so}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 text-primary rounded-lg"><ShieldCheck className="w-4 h-4" /></div>
                    <div>
                      <div className="text-xs text-muted-foreground">Màu sắc</div>
                      <div className="font-medium text-sm">{bike.mau_xe || "Đang cập nhật"}</div>
                    </div>
                  </div>
                  {bike.loai_xe && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Settings className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">Loại xe</div>
                        <div className="font-medium text-sm capitalize">{bike.loai_xe.replace("_", " ")}</div>
                      </div>
                    </div>
                  )}
                  {bike.nam_san_xuat && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Settings className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">Năm sản xuất</div>
                        <div className="font-medium text-sm">{bike.nam_san_xuat}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {bike.mo_ta && (
                <div className="mt-6">
                  <h3 className="font-semibold text-lg border-b border-border pb-2 mb-3">Mô tả</h3>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap text-sm">{bike.mo_ta}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center gap-4 mb-8">
          <h2 className="text-2xl font-bold">Đánh giá từ khách hàng</h2>
          {!reviewsLoading && reviewsAvg !== null && (
            <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800">
              <Star className="w-4 h-4 fill-current" />
              <span className="font-bold">{reviewsAvg?.toFixed(1)}</span>
              <span className="text-sm">/ 5.0 ({reviews.length} đánh giá)</span>
            </div>
          )}
        </div>

        {reviewsLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl border border-border">
            <Star className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-muted-foreground">Chưa có đánh giá nào cho xe này</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {reviews.map((dg) => (
              <div key={dg.id_danhgia} className="bg-card p-5 rounded-2xl border border-border hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium text-sm">{dg.ten_khach || "Khách hàng"}</div>
                      <div className="text-xs text-muted-foreground">
                        {dg.thoi_gian_tao ? format(new Date(dg.thoi_gian_tao), "dd/MM/yyyy") : ""}
                      </div>
                    </div>
                  </div>
                  <StarRow score={dg.so_sao} />
                </div>
                {dg.noi_dung && (
                  <p className="text-muted-foreground text-sm leading-relaxed">{dg.noi_dung}</p>
                )}
                {dg.phan_hoi && (
                  <div className="mt-3 pt-3 border-t border-border/50">
                    <p className="text-xs text-muted-foreground font-medium mb-1">Phản hồi từ MotoRent:</p>
                    <p className="text-xs text-foreground leading-relaxed">{dg.phan_hoi}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
