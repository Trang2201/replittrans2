import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusMap: Record<string, { label: string; color: string }> = {
  san_sang: { label: "Sẵn sàng", color: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25" },
  da_dat: { label: "Đã đặt", color: "bg-blue-500/15 text-blue-700 hover:bg-blue-500/25" },
  dang_su_dung: { label: "Đang sử dụng", color: "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25" },
  dang_bao_tri: { label: "Đang bảo trì", color: "bg-destructive/15 text-destructive hover:bg-destructive/25" },
  ngung_hoat_dong: { label: "Ngừng hoạt động", color: "bg-muted text-muted-foreground hover:bg-muted" },
  
  // Order statuses
  cho_xac_nhan: { label: "Chờ xác nhận", color: "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25" },
  da_xac_nhan: { label: "Đã xác nhận", color: "bg-blue-500/15 text-blue-700 hover:bg-blue-500/25" },
  cho_ky_hop_dong: { label: "Chờ ký HĐ", color: "bg-purple-500/15 text-purple-700 hover:bg-purple-500/25" },
  dang_thue: { label: "Đang thuê", color: "bg-indigo-500/15 text-indigo-700 hover:bg-indigo-500/25" },
  hoan_tat: { label: "Hoàn tất", color: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25" },
  huy: { label: "Đã hủy", color: "bg-destructive/15 text-destructive hover:bg-destructive/25" },
  
  // Default
  default: { label: "Không rõ", color: "bg-muted text-muted-foreground hover:bg-muted" }
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config = statusMap[status] || { label: status, color: statusMap.default.color };
  
  return (
    <Badge variant="outline" className={cn("border-transparent font-medium", config.color, className)}>
      {config.label}
    </Badge>
  );
}
