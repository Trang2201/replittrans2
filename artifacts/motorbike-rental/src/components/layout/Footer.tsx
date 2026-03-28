import { Link } from "wouter";

export function Footer() {
  return (
    <footer className="bg-foreground text-secondary pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white">
                <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-6 h-6 invert brightness-0" />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-white">Moto<span className="text-primary">Rent</span></span>
            </div>
            <p className="text-secondary/70 max-w-sm leading-relaxed text-balance">
              Dịch vụ cho thuê xe máy cao cấp, uy tín hàng đầu Việt Nam. Khám phá mọi nẻo đường với những chiếc xe chất lượng tốt nhất.
            </p>
          </div>
          
          <div>
            <h4 className="text-white font-display font-bold mb-6">Liên kết nhanh</h4>
            <ul className="space-y-4">
              <li><Link href="/" className="text-secondary/70 hover:text-white transition-colors">Trang chủ</Link></li>
              <li><Link href="/xe" className="text-secondary/70 hover:text-white transition-colors">Danh sách xe</Link></li>
              <li><Link href="/dang-nhap" className="text-secondary/70 hover:text-white transition-colors">Đăng nhập</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-display font-bold mb-6">Liên hệ</h4>
            <ul className="space-y-4 text-secondary/70">
              <li>📍 123 Đường Ven Biển, Đà Nẵng</li>
              <li>📞 090 123 4567</li>
              <li>✉️ hotro@motorent.vn</li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-secondary/50">
          <p>© {new Date().getFullYear()} MotoRent. Tất cả quyền được bảo lưu.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition-colors">Điều khoản</a>
            <a href="#" className="hover:text-white transition-colors">Bảo mật</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
