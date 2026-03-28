import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { LogOut, Menu, User, ShieldCheck, Sun, Moon, ShoppingCart, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

export function Navbar() {
  const [location] = useLocation();
  const { user, isAuthenticated, isStaff, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const isActive = (path: string) => location === path;
  const isCustomer = isAuthenticated && !isStaff && !isAdmin;

  useEffect(() => {
    if (!isCustomer) { setCartCount(0); return; }
    let cancelled = false;
    fetch(`${API}/giohang`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!cancelled && data) setCartCount(data.chi_tiet?.length || 0); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isCustomer, location]);

  const CartIcon = () => (
    <Link href="/gio-hang" className="relative flex items-center justify-center w-9 h-9 rounded-xl hover:bg-secondary/80 transition-colors">
      <ShoppingCart className="w-5 h-5" />
      {cartCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs font-bold rounded-full flex items-center justify-center leading-none">
          {cartCount > 9 ? "9+" : cartCount}
        </span>
      )}
    </Link>
  );

  const ThemeToggle = () => (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm font-medium transition-all duration-200 hover:border-primary hover:text-primary"
      aria-label="Toggle theme"
    >
      {theme === "dark" ? (
        <>
          <Sun className="w-4 h-4" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-nav transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:shadow-primary/40 transition-all duration-300 group-hover:-translate-y-0.5">
              <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-6 h-6 invert brightness-0" />
            </div>
            <span className="font-bold text-xl tracking-tight">Moto<span className="text-primary">Rent</span></span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className={`font-medium transition-colors hover:text-primary ${isActive("/") ? "text-primary" : "text-foreground/80"}`}>Trang chủ</Link>
            <Link href="/xe" className={`font-medium transition-colors hover:text-primary ${isActive("/xe") ? "text-primary" : "text-foreground/80"}`}>Thuê xe</Link>
            <Link href="/ho-tro" className={`font-medium transition-colors hover:text-primary ${isActive("/ho-tro") ? "text-primary" : "text-foreground/80"}`}>Hỗ trợ</Link>

            <ThemeToggle />

            {isCustomer && <CartIcon />}

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="gap-2 px-2 hover:bg-secondary/80">
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                        <User className="w-4 h-4" />
                      </div>
                      <span className="font-medium max-w-[120px] truncate">{(user as any)?.ten || (user as any)?.ten_tai_khoan}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-xl">
                    <div className="px-3 py-2 text-sm text-muted-foreground border-b border-border/50 mb-1">
                      {isAdmin ? "Tài khoản Admin" : isStaff ? "Tài khoản Nhân viên" : "Tài khoản Khách hàng"}
                    </div>
                    {isAdmin ? (
                      <Link href="/admin">
                        <DropdownMenuItem className="cursor-pointer font-medium text-primary focus:text-primary focus:bg-primary/5">
                          <ShieldCheck className="w-4 h-4 mr-2" /> Admin Dashboard
                        </DropdownMenuItem>
                      </Link>
                    ) : isStaff ? (
                      <Link href="/staff">
                        <DropdownMenuItem className="cursor-pointer font-medium text-primary focus:text-primary focus:bg-primary/5">
                          <ShieldCheck className="w-4 h-4 mr-2" /> Quản lý hệ thống
                        </DropdownMenuItem>
                      </Link>
                    ) : (
                      <>
                        <Link href="/tai-khoan">
                          <DropdownMenuItem className="cursor-pointer">
                            <User className="w-4 h-4 mr-2" /> Tài khoản cá nhân
                          </DropdownMenuItem>
                        </Link>
                        <Link href="/dashboard">
                          <DropdownMenuItem className="cursor-pointer">
                            <ClipboardList className="w-4 h-4 mr-2" /> Đơn thuê của tôi
                          </DropdownMenuItem>
                        </Link>
                        <Link href="/gio-hang">
                          <DropdownMenuItem className="cursor-pointer">
                            <ShoppingCart className="w-4 h-4 mr-2" />
                            Giỏ hàng {cartCount > 0 && <span className="ml-auto bg-primary/10 text-primary text-xs font-bold px-1.5 py-0.5 rounded-full">{cartCount}</span>}
                          </DropdownMenuItem>
                        </Link>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive focus:text-destructive cursor-pointer" onClick={logout}>
                      <LogOut className="w-4 h-4 mr-2" /> Đăng xuất
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/dang-nhap">
                  <Button variant="ghost" className="font-medium hover:bg-secondary">Đăng nhập</Button>
                </Link>
                <Link href="/dang-ky">
                  <Button className="font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5 rounded-xl text-primary-foreground">Đăng ký</Button>
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile: cart + theme + hamburger */}
          <div className="md:hidden flex items-center gap-1">
            {isCustomer && <CartIcon />}
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <Menu className="w-6 h-6" />
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-background border-b border-border px-4 py-6 shadow-xl animate-in slide-in-from-top-2 transition-colors duration-300">
          <div className="flex flex-col gap-4">
            <Link href="/" className="font-medium p-2" onClick={() => setMobileMenuOpen(false)}>Trang chủ</Link>
            <Link href="/xe" className="font-medium p-2" onClick={() => setMobileMenuOpen(false)}>Thuê xe</Link>
            <Link href="/ho-tro" className="font-medium p-2" onClick={() => setMobileMenuOpen(false)}>Hỗ trợ</Link>
            {isCustomer && (
              <Link href="/gio-hang" className="font-medium p-2 flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <ShoppingCart className="w-4 h-4" /> Giỏ hàng
                {cartCount > 0 && <span className="bg-primary text-primary-foreground text-xs font-bold px-1.5 py-0.5 rounded-full">{cartCount}</span>}
              </Link>
            )}
            <hr className="border-border" />
            {isAuthenticated ? (
              <>
                <Link
                  href={isAdmin ? "/admin" : isStaff ? "/staff" : "/dashboard"}
                  className="font-medium p-2 text-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {isAdmin ? "Admin Dashboard" : isStaff ? "Quản lý hệ thống" : "Bảng điều khiển"}
                </Link>
                <Button
                  variant="outline"
                  className="justify-start text-destructive border-destructive/20"
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                >
                  <LogOut className="w-4 h-4 mr-2" /> Đăng xuất
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Link href="/dang-nhap" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full">Đăng nhập</Button>
                </Link>
                <Link href="/dang-ky" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full shadow-lg shadow-primary/20 text-primary-foreground">Đăng ký</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
