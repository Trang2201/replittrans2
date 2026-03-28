import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User, Phone, MapPin, Lock, CheckCircle, ChevronRight } from "lucide-react";
import { Link } from "wouter";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

export default function TaiKhoan() {
  const { user } = useAuth();
  const { toast } = useToast();
  const u = user as any;

  const [editMode, setEditMode] = useState(false);
  const [ten, setTen] = useState(u?.ten || "");
  const [sdt, setSdt] = useState(u?.sdt || "");
  const [diaChi, setDiaChi] = useState(u?.dia_chi || "");
  const [saving, setSaving] = useState(false);

  const [showPwForm, setShowPwForm] = useState(false);
  const [matKhauCu, setMatKhauCu] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMK, setXacNhanMK] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/taikhoan/ho-so`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ten, sdt, dia_chi: diaChi }),
      });
      if (!res.ok) throw new Error("Lưu thất bại");
      toast({ title: "Đã cập nhật thông tin!" });
      setEditMode(false);
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không thể lưu thông tin" });
    } finally { setSaving(false); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (matKhauMoi !== xacNhanMK) { toast({ variant: "destructive", title: "Lỗi", description: "Mật khẩu xác nhận không khớp" }); return; }
    if (matKhauMoi.length < 6) { toast({ variant: "destructive", title: "Lỗi", description: "Mật khẩu mới cần ít nhất 6 ký tự" }); return; }
    setSavingPw(true);
    try {
      const res = await fetch(`${API}/taikhoan/doi-mat-khau`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mat_khau_cu: matKhauCu, mat_khau_moi: matKhauMoi }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đổi mật khẩu thất bại");
      toast({ title: "Đổi mật khẩu thành công!" });
      setShowPwForm(false);
      setMatKhauCu(""); setMatKhauMoi(""); setXacNhanMK("");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setSavingPw(false); }
  };

  return (
    <MainLayout>
      <div className="bg-secondary/10 min-h-[80vh] py-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="mb-6">
            <h1 className="text-2xl font-bold">Tài khoản cá nhân</h1>
            <p className="text-muted-foreground text-sm mt-1">Quản lý thông tin và bảo mật tài khoản của bạn.</p>
          </div>

          {/* Quick links */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Link href="/dashboard">
              <div className="p-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer flex items-center justify-between">
                <span className="font-medium text-sm">Đơn thuê của tôi</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
            <Link href="/gio-hang">
              <div className="p-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer flex items-center justify-between">
                <span className="font-medium text-sm">Giỏ hàng</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          </div>

          {/* Profile info */}
          <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden mb-5">
            <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <h2 className="font-semibold">Thông tin cá nhân</h2>
              </div>
              {!editMode && (
                <Button variant="outline" size="sm" onClick={() => setEditMode(true)}>Chỉnh sửa</Button>
              )}
            </div>

            <div className="p-6 space-y-5">
              {/* Username (read-only) */}
              <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-xl">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                  {(u?.ten || u?.ten_tai_khoan || "?")[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold">{u?.ten_tai_khoan}</div>
                  <div className="text-sm text-muted-foreground">{u?.vai_tro === "khach" ? "Khách hàng" : u?.vai_tro}</div>
                </div>
              </div>

              {editMode ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Họ và tên</Label>
                    <Input value={ten} onChange={e => setTen(e.target.value)} placeholder="Nhập họ và tên" className="h-11 rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Số điện thoại</Label>
                    <Input value={sdt} onChange={e => setSdt(e.target.value)} placeholder="VD: 0901 234 567" className="h-11 rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Địa chỉ</Label>
                    <Input value={diaChi} onChange={e => setDiaChi(e.target.value)} placeholder="Nhập địa chỉ của bạn" className="h-11 rounded-xl" />
                  </div>
                  <div className="flex gap-3 pt-1">
                    <Button variant="outline" className="flex-1" onClick={() => setEditMode(false)}>Hủy</Button>
                    <Button className="flex-1" onClick={handleSaveProfile} disabled={saving}>
                      {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <CheckCircle className="w-4 h-4 mr-1.5" />}
                      Lưu thay đổi
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 py-2 border-b border-border/50">
                    <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-xs text-muted-foreground">Họ và tên</div>
                      <div className="font-medium">{u?.ten || <span className="text-muted-foreground italic">Chưa cập nhật</span>}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 py-2 border-b border-border/50">
                    <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-xs text-muted-foreground">Số điện thoại</div>
                      <div className="font-medium">{u?.sdt || <span className="text-muted-foreground italic">Chưa cập nhật</span>}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 py-2">
                    <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-xs text-muted-foreground">Địa chỉ</div>
                      <div className="font-medium">{u?.dia_chi || <span className="text-muted-foreground italic">Chưa cập nhật</span>}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Change password */}
          <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
            <button
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
              onClick={() => setShowPwForm(!showPwForm)}
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-muted-foreground" />
                <h2 className="font-semibold">Đổi mật khẩu</h2>
              </div>
              <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${showPwForm ? "rotate-90" : ""}`} />
            </button>

            {showPwForm && (
              <div className="px-6 pb-6 border-t border-border/60 pt-5">
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Mật khẩu hiện tại</Label>
                    <Input type="password" value={matKhauCu} onChange={e => setMatKhauCu(e.target.value)} placeholder="Nhập mật khẩu hiện tại" className="h-11 rounded-xl" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Mật khẩu mới</Label>
                    <Input type="password" value={matKhauMoi} onChange={e => setMatKhauMoi(e.target.value)} placeholder="Ít nhất 6 ký tự" className="h-11 rounded-xl" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Xác nhận mật khẩu mới</Label>
                    <Input type="password" value={xacNhanMK} onChange={e => setXacNhanMK(e.target.value)} placeholder="Nhập lại mật khẩu mới" className="h-11 rounded-xl" required />
                  </div>
                  <Button type="submit" className="w-full" disabled={savingPw}>
                    {savingPw ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                    Đổi mật khẩu
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
