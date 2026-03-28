import { MainLayout } from "@/components/layout/MainLayout";
import { useListXe } from "@workspace/api-client-react";
import { BikeCard } from "@/components/shared/BikeCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, Loader2 } from "lucide-react";
import { useState } from "react";
import { useDebounce } from "@/lib/utils";

export default function BikesPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [phanKhuc, setPhanKhuc] = useState<string>("");

  const { data, isLoading } = useListXe({ 
    search: debouncedSearch || undefined,
    phan_khuc: phanKhuc || undefined,
    limit: 12 
  });

  return (
    <MainLayout>
      <div className="bg-foreground text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-6">Lựa Chọn Bạn Đồng Hành</h1>
          <p className="text-secondary/80 max-w-2xl mx-auto text-lg">Tìm kiếm chiếc xe phù hợp nhất cho chuyến đi sắp tới của bạn.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-10 items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-sm">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Tìm theo tên xe, hãng xe..." 
              className="pl-10 h-12 bg-background border-muted rounded-xl text-base"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex w-full md:w-auto gap-2 overflow-x-auto pb-2 md:pb-0">
            <Button 
              variant={phanKhuc === "" ? "default" : "outline"} 
              className="rounded-xl whitespace-nowrap"
              onClick={() => setPhanKhuc("")}
            >
              Tất cả
            </Button>
            <Button 
              variant={phanKhuc === "Tay ga" ? "default" : "outline"} 
              className="rounded-xl whitespace-nowrap"
              onClick={() => setPhanKhuc("Tay ga")}
            >
              Tay ga
            </Button>
            <Button 
              variant={phanKhuc === "Xe số" ? "default" : "outline"} 
              className="rounded-xl whitespace-nowrap"
              onClick={() => setPhanKhuc("Xe số")}
            >
              Xe số
            </Button>
            <Button 
              variant={phanKhuc === "Côn tay" ? "default" : "outline"} 
              className="rounded-xl whitespace-nowrap"
              onClick={() => setPhanKhuc("Côn tay")}
            >
              Côn tay
            </Button>
          </div>
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="flex justify-center items-center py-24">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : data?.data?.length === 0 ? (
          <div className="text-center py-24 bg-card rounded-3xl border border-border">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold mb-2">Không tìm thấy xe phù hợp</h3>
            <p className="text-muted-foreground">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data?.data?.map((bike) => (
              <BikeCard key={bike.id_xe} bike={bike} />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
