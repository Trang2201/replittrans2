import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, ShieldCheck, MapPin, Clock, Calendar } from "lucide-react";
import { useListXe } from "@workspace/api-client-react";
import { BikeCard } from "@/components/shared/BikeCard";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: bikesRes, isLoading } = useListXe({ limit: 4, trang_thai: 'san_sang' });

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center pt-10 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Hero" 
            className="w-full h-full object-cover object-[70%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-transparent" />
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary font-semibold text-sm mb-6 border border-primary/20 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              Dịch vụ số 1 Việt Nam
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-display font-extrabold leading-[1.1] text-foreground mb-6">
              Thuê Xe Máy <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-500">Chất Lượng Cao</span>
            </h1>
            <p className="text-lg md:text-xl text-foreground/70 mb-10 leading-relaxed max-w-xl text-balance">
              Khám phá những cung đường tuyệt đẹp cùng các dòng xe đời mới. Thủ tục nhanh chóng, giá cả minh bạch, hỗ trợ 24/7.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/xe">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 rounded-2xl shadow-xl shadow-primary/25 hover:shadow-primary/40 transition-all hover:-translate-y-1">
                  Khám Phá Xe Ngay <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link href="/dang-ky">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-14 px-8 rounded-2xl bg-background/50 backdrop-blur-md hover:bg-background">
                  Đăng Ký Thành Viên
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">Tại sao chọn MotoRent?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Chúng tôi mang đến trải nghiệm thuê xe hoàn hảo nhất với quy trình tối giản và chất lượng xe vượt trội.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: ShieldCheck, title: 'Xe Mới & An Toàn', desc: '100% xe đời mới, được bảo dưỡng định kỳ trước mỗi chuyến đi đảm bảo an toàn tuyệt đối.' },
              { icon: Calendar, title: 'Thủ Tục Nhanh Chóng', desc: 'Đặt xe online, ký hợp đồng điện tử qua mã OTP. Không rườm rà giấy tờ phức tạp.' },
              { icon: Clock, title: 'Hỗ Trợ 24/7', desc: 'Đội ngũ kỹ thuật luôn sẵn sàng hỗ trợ trên mọi cung đường, bất cứ khi nào bạn cần.' },
            ].map((f, i) => (
              <div key={i} className="bg-card p-8 rounded-3xl border border-border shadow-lg shadow-black/5 hover:shadow-xl hover:border-primary/30 transition-all group">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all">
                  <f.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Bikes */}
      <section className="py-24 bg-secondary/30 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">Xe Nổi Bật</h2>
              <p className="text-muted-foreground">Những dòng xe được yêu thích nhất trong tháng.</p>
            </div>
            <Link href="/xe">
              <Button variant="outline" className="rounded-xl">Xem tất cả xe <ArrowRight className="ml-2 w-4 h-4" /></Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {isLoading ? (
              Array(4).fill(0).map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="h-48 w-full rounded-2xl" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))
            ) : bikesRes?.data?.map((bike) => (
              <BikeCard key={bike.id_xe} bike={bike} />
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
