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

export default function Login() {
  const [tenTaiKhoan, setTenTaiKhoan] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [isPending, setIsPending] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    console.log("LOGIN REQUEST:", { ten_tai_khoan: tenTaiKhoan });
    try {
      const res = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ten_tai_khoan: tenTaiKhoan, mat_khau: matKhau }),
      });
      const data = await res.json();
      console.log("LOGIN RESPONSE:", { status: res.status, ok: res.ok, user: data.user, hasToken: !!data.token });
      if (!res.ok) throw new Error(data.message || "Đăng nhập thất bại");

      const vai_tro = data.user?.vai_tro;
      const redirectPath = vai_tro === "admin" ? "/admin" : vai_tro === "nhanvien" ? "/staff" : "/dashboard";
      console.log("LOGIN SUCCESS: role=" + vai_tro + " → redirect=" + redirectPath);

      login(data.token);
      toast({ title: "Đăng nhập thành công", description: `Chào mừng ${data.user?.ten || tenTaiKhoan}!` });

      console.log("TOKEN SAVED:", !!localStorage.getItem("token"));
      console.log("NAVIGATING TO:", redirectPath);
      setLocation(redirectPath);
    } catch (err: any) {
      console.error("LOGIN ERROR:", err?.message);
      toast({
        variant: "destructive",
        title: "Đăng nhập thất bại",
        description: err?.message || "Kiểm tra lại tài khoản hoặc mật khẩu",
      });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-secondary/30">
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border shadow-xl">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground">Đăng Nhập</h2>
            <p className="text-muted-foreground mt-2">Chào mừng bạn trở lại với MotoRent</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Tên tài khoản</Label>
              <Input
                id="username"
                value={tenTaiKhoan}
                onChange={e => setTenTaiKhoan(e.target.value)}
                onInput={e => setTenTaiKhoan((e.target as HTMLInputElement).value)}
                required
                className="h-12 rounded-xl bg-background"
                placeholder="Nhập tên tài khoản..."
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Mật khẩu</Label>
              </div>
              <Input
                id="password"
                type="password"
                value={matKhau}
                onChange={e => setMatKhau(e.target.value)}
                onInput={e => setMatKhau((e.target as HTMLInputElement).value)}
                required
                className="h-12 rounded-xl bg-background"
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" className="w-full h-12 rounded-xl text-lg font-semibold shadow-lg shadow-primary/20" disabled={isPending}>
              {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Đăng Nhập"}
            </Button>
          </form>

          <div className="mt-6 p-4 rounded-xl bg-secondary/50 border border-border/50">
            <p className="text-xs text-muted-foreground text-center font-medium mb-1">Demo Admin</p>
            <p className="text-xs text-center text-foreground/60">Tài khoản: <strong>admin</strong> / Mật khẩu: <strong>123456</strong></p>
          </div>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            Chưa có tài khoản? <Link href="/dang-ky" className="font-medium text-primary hover:underline">Đăng ký ngay</Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
