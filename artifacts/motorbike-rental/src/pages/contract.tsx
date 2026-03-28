import { MainLayout } from "@/components/layout/MainLayout";
import { useParams, Link } from "wouter";
import { useGetHopDong, useKyHopDong } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowLeft, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";

export default function Contract() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: contract, isLoading } = useGetHopDong(Number(id));
  const { mutateAsync: signContract, isPending } = useKyHopDong();
  
  const [otp, setOtp] = useState("");

  if (isLoading) return <MainLayout><div className="flex justify-center py-24"><Loader2 className="w-10 h-10 animate-spin text-primary"/></div></MainLayout>;
  if (!contract) return <MainLayout><div className="text-center py-24">Không tìm thấy hợp đồng</div></MainLayout>;

  const handleSign = async () => {
    if (!otp || otp.length < 4) {
      toast({ variant: "destructive", title: "Lỗi", description: "Vui lòng nhập OTP hợp lệ" });
      return;
    }
    try {
      await signContract({ id: Number(id), data: { otp } });
      toast({ title: "Ký hợp đồng thành công!" });
      queryClient.invalidateQueries({ queryKey: ['/api/hopdong', Number(id)] });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Ký thất bại", description: e.message || "Mã OTP không đúng" });
    }
  };

  return (
    <MainLayout>
      <div className="bg-secondary/20 py-12 min-h-screen">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href={`/don-thue/${contract.id_donthue}`} className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors font-medium mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" /> Quay lại đơn thuê
          </Link>

          <div className="bg-card rounded-3xl border border-border shadow-xl p-8 md:p-12 relative overflow-hidden">
            {contract.trang_thai === 'da_ky' && (
              <div className="absolute top-12 right-[-40px] rotate-45 bg-emerald-500 text-white font-bold py-1 px-12 text-center shadow-md z-10">
                ĐÃ KÝ ĐIỆN TỬ
              </div>
            )}
            
            <div className="text-center mb-10 border-b border-border/50 pb-8">
              <h1 className="text-3xl font-display font-bold mb-2">Hợp Đồng Thuê Xe Máy</h1>
              <p className="text-muted-foreground font-mono">Số: {contract.so_hop_dong}</p>
              <p className="text-sm mt-2 text-muted-foreground">Ngày lập: {format(new Date(contract.ngay_tao), 'dd/MM/yyyy')}</p>
            </div>

            <div className="prose prose-slate max-w-none text-foreground/80 leading-relaxed mb-12">
              <p>{contract.noi_dung || 'Nội dung hợp đồng đang được cập nhật bởi nhân viên...'}</p>
              <br/>
              <p>Điều khoản 1: Bên thuê có trách nhiệm bảo quản xe trong tình trạng nguyên vẹn.</p>
              <p>Điều khoản 2: Bên thuê thanh toán đầy đủ chi phí theo thỏa thuận.</p>
              <p>Điều khoản 3: Hợp đồng có giá trị pháp lý tương đương bản giấy khi được ký điện tử qua hệ thống.</p>
            </div>

            {contract.trang_thai === 'chua_ky' ? (
              <div className="bg-primary/5 border border-primary/20 p-6 rounded-2xl">
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" /> Xác thực ký điện tử
                </h3>
                <p className="text-sm text-muted-foreground mb-4">Mã OTP đã được gửi về số điện thoại của bạn. Vui lòng nhập mã để xác nhận ký hợp đồng.</p>
                
                <div className="flex gap-4">
                  <Input 
                    value={otp} 
                    onChange={e => setOtp(e.target.value)} 
                    placeholder="Nhập mã OTP..." 
                    className="max-w-[200px] h-12 bg-background"
                  />
                  <Button onClick={handleSign} disabled={isPending} className="h-12 px-8">
                    {isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                    Xác nhận Ký
                  </Button>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-2xl text-center">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-emerald-800 text-lg">Hợp đồng đã có hiệu lực</h3>
                <p className="text-emerald-600/80 text-sm mt-1">Được ký xác thực điện tử vào {contract.ngay_ky ? format(new Date(contract.ngay_ky), 'dd/MM/yyyy HH:mm') : 'N/A'}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
