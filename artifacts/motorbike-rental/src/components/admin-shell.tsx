import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import {
  LayoutDashboard, Users, Bike, FileText, ClipboardList, MessageSquare,
  BarChart2, Bell, Wrench, UserCheck, Shield, ChevronLeft, ChevronRight,
  CreditCard, Tag, Image, LogOut, Sun, Moon, Package, Database,
  CheckCircle, Calendar,
} from "lucide-react";

const SIDEBAR_SECTIONS = [
  {
    label: null,
    items: [{ slug: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "KINH DOANH",
    items: [
      { slug: "don-thue", label: "Đơn Thuê", icon: ClipboardList },
      { slug: "khach-hang", label: "Khách Hàng", icon: Users },
      { slug: "giay-to", label: "Giấy Tờ", icon: FileText },
      { slug: "hop-dong", label: "Hợp Đồng", icon: FileText },
      { slug: "hoa-don", label: "Hóa Đơn", icon: CreditCard },
      { slug: "khuyen-mai", label: "Khuyến Mãi", icon: Tag },
    ],
  },
  {
    label: "TÀI SẢN",
    items: [
      { slug: "xe", label: "Xe", icon: Bike },
      { slug: "phu-kien", label: "Phụ Kiện", icon: Package },
      { slug: "hinh-anh-xe", label: "Hình Ảnh Xe", icon: Image },
    ],
  },
  {
    label: "VẬN HÀNH",
    items: [
      { slug: "lich-cong-viec", label: "Lịch Công Việc", icon: Calendar },
      { slug: "cong-viec", label: "Công Việc", icon: CheckCircle },
      { slug: "bao-tri", label: "Bảo Trì", icon: Wrench },
      { slug: "du-lieu-xe", label: "Dữ Liệu Xe", icon: Database },
    ],
  },
  {
    label: "HỖ TRỢ",
    items: [
      { slug: "tin-nhan", label: "Tin Nhắn", icon: MessageSquare },
      { slug: "ticket", label: "Ticket", icon: Bell },
    ],
  },
  {
    label: "NHÂN SỰ",
    items: [
      { slug: "nhan-vien", label: "Nhân Viên", icon: UserCheck },
      { slug: "tai-khoan", label: "Tài Khoản", icon: Shield },
    ],
  },
  {
    label: "HỆ THỐNG",
    items: [
      { slug: "thong-bao", label: "Thông Báo Nội Bộ", icon: Bell },
    ],
  },
  {
    label: "BÁO CÁO",
    items: [
      { slug: "bao-cao", label: "Báo Cáo Thống Kê", icon: BarChart2 },
    ],
  },
];

interface AdminShellProps {
  children: ReactNode;
  activeSlug?: string;
  headerContent?: ReactNode;
  title?: string;
}

export default function AdminShell({ children, activeSlug, headerContent, title }: AdminShellProps) {
  const [, setLocation] = useLocation();
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (slug: string) => {
    setLocation(`/admin/${slug}`);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <aside className={`${collapsed ? "w-16" : "w-56"} bg-white dark:bg-gray-900 border-r dark:border-gray-800 flex flex-col h-full transition-all duration-300 flex-shrink-0`}>
      <div className={`flex items-center ${collapsed ? "justify-center px-3" : "justify-between px-4"} py-4 border-b dark:border-gray-800`}>
        {!collapsed && <span className="font-bold text-gray-900 dark:text-white text-sm truncate">MotoRent Admin</span>}
        <button onClick={() => setCollapsed(p => !p)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0">
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {SIDEBAR_SECTIONS.map((section, si) => (
          <div key={si} className={si > 0 ? "mt-1.5" : ""}>
            {section.label && !collapsed && (
              <div className="px-2 py-1.5 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{section.label}</div>
            )}
            {section.label && collapsed && <div className="border-t dark:border-gray-700/50 my-1.5 mx-2" />}
            {section.items.map(item => {
              const active = activeSlug === item.slug;
              return (
                <button key={item.slug} onClick={() => handleNav(item.slug)} title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2.5"} px-2 py-2 rounded-lg text-sm font-medium transition-all mb-0.5 ${active ? "bg-primary/10 text-primary" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"}`}>
                  <item.icon className={`${collapsed ? "w-5 h-5" : "w-4 h-4"} flex-shrink-0`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="px-2 pb-3 pt-2 border-t dark:border-gray-800 space-y-1">
        <button onClick={toggleTheme} className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2"} px-2 py-2 text-xs text-gray-500 dark:text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`}>
          {theme === "dark" ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
          {!collapsed && (theme === "dark" ? "Chế độ sáng" : "Chế độ tối")}
        </button>
        <button onClick={logout} className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2"} px-2 py-2 text-xs text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20`}>
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && "Đăng xuất"}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white overflow-hidden">
      <div className="hidden md:flex h-full">{SidebarContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{SidebarContent}</div>
        </div>
      )}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 bg-white dark:bg-gray-900 border-b dark:border-gray-800 flex items-center px-4 gap-3 flex-shrink-0">
          <button className="md:hidden text-gray-500 p-1" onClick={() => setMobileOpen(true)}>
            <ChevronRight className="w-5 h-5" />
          </button>
          {headerContent || (
            <>
              <span className="text-gray-400 hidden sm:block text-sm">Admin</span>
              <ChevronRight className="w-3 h-3 text-gray-300 hidden sm:block" />
              <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">{title || "Admin"}</span>
            </>
          )}
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}
