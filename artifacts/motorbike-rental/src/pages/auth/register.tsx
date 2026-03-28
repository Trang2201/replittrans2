import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { Loader2 } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Register() {
  const [formData, setFormData] = useState({
    ten_tai_khoan: "",
    mat_khau: "",
    ten: "",
    sdt: "",
    email: ""
  });
  const [isPending, setIsPending] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      const res = await fetch(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, vai_tro: "khach" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đăng ký thất bại");

      login(data.token);
      toast({ title: "Đăng ký thành công", description: "Chào mừng bạn đến với MotoRent!" });
      setLocation("/");
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Đăng ký thất bại",
        description: err?.message || "Tên tài khoản hoặc SĐT có thể đã tồn tại",
      });
    } finally {
      setIsPending(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <MainLayout>
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-secondary/30">
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border shadow-xl">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground">Đăng Ký</h2>
            <p className="text-muted-foreground mt-2">Tạo tài khoản để thuê xe ngay hôm nay</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ten">Họ và tên</Label>
              <Input id="ten" name="ten" value={formData.ten} onChange={handleChange} required className="h-12 rounded-xl" placeholder="Nguyễn Văn A" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ten_tai_khoan">Tên tài khoản</Label>
                <Input id="ten_tai_khoan" name="ten_tai_khoan" value={formData.ten_tai_khoan} onChange={handleChange} required className="h-12 rounded-xl" placeholder="khach01" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sdt">Số điện thoại</Label>
                <Input id="sdt" name="sdt" value={formData.sdt} onChange={handleChange} className="h-12 rounded-xl" placeholder="0901234567" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email (tùy chọn)</Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} className="h-12 rounded-xl" placeholder="email@example.com" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat_khau">Mật khẩu</Label>
              <Input id="mat_khau" name="mat_khau" type="password" value={formData.mat_khau} onChange={handleChange} required className="h-12 rounded-xl" placeholder="Tối thiểu 6 ký tự" />
            </div>

            <Button type="submit" className="w-full h-12 rounded-xl text-lg font-semibold shadow-lg shadow-primary/20 mt-4" disabled={isPending}>
              {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Tạo Tài Khoản"}
            </Button>
          </form>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            Đã có tài khoản? <Link href="/dang-nhap" className="font-medium text-primary hover:underline">Đăng nhập ngay</Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
