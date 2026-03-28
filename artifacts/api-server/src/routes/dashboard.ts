import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { Xe, DonThue, Ticket, HoaDon, HopDong, KhachHang, NhanVien } from "@workspace/db";
import { eq, sql, and, gte, desc } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/stats", requireStaff, async (req, res) => {
  try {
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [tongXe] = await db.select({ count: sql<number>`count(*)` }).from(Xe);
    const [xeSanSang] = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(eq(Xe.trang_thai, "san_sang"));
    const [xeDangSuDung] = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(eq(Xe.trang_thai, "dang_su_dung"));
    const [xeDangBaoTri] = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(eq(Xe.trang_thai, "dang_bao_tri"));
    const [donChoXacNhan] = await db.select({ count: sql<number>`count(*)` }).from(DonThue).where(eq(DonThue.trang_thai, "cho_xac_nhan"));
    const [donDangThue] = await db.select({ count: sql<number>`count(*)` }).from(DonThue).where(eq(DonThue.trang_thai, "dang_thue"));
    const [ticketChuaXuLy] = await db.select({ count: sql<number>`count(*)` }).from(Ticket).where(eq(Ticket.trang_thai, "cho_tiep_nhan"));
    const [doanhThuThang] = await db.select({ total: sql<number>`coalesce(sum(${HoaDon.so_tien}), 0)` })
      .from(HoaDon)
      .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, startOfMonth)));
    const [tongKhach] = await db.select({ count: sql<number>`count(*)` }).from(KhachHang);
    const [tongNhanVien] = await db.select({ count: sql<number>`count(*)` }).from(NhanVien);
    const [tongDon] = await db.select({ count: sql<number>`count(*)` }).from(DonThue);
    const [donHoanTat] = await db.select({ count: sql<number>`count(*)` }).from(DonThue).where(eq(DonThue.trang_thai, "hoan_tat"));

    res.json({
      tong_xe: Number(tongXe?.count || 0),
      xe_san_sang: Number(xeSanSang?.count || 0),
      xe_dang_su_dung: Number(xeDangSuDung?.count || 0),
      xe_dang_bao_tri: Number(xeDangBaoTri?.count || 0),
      don_cho_xac_nhan: Number(donChoXacNhan?.count || 0),
      don_dang_thue: Number(donDangThue?.count || 0),
      ticket_chua_xu_ly: Number(ticketChuaXuLy?.count || 0),
      doanh_thu_thang: Number(doanhThuThang?.total || 0),
      tong_khach: Number(tongKhach?.count || 0),
      tong_nhan_vien: Number(tongNhanVien?.count || 0),
      tong_don: Number(tongDon?.count || 0),
      don_hoan_tat: Number(donHoanTat?.count || 0),
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard stats error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/analytics", requireStaff, async (req, res) => {
  try {
    const now = new Date();
    const months: { thang: string; don: number; doanh_thu: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const label = `T${d.getMonth() + 1}`;

      const [donCount] = await db.select({ count: sql<number>`count(*)` })
        .from(DonThue)
        .where(sql`${DonThue.ngay_dat} >= ${start.toISOString().split("T")[0]} AND ${DonThue.ngay_dat} < ${end.toISOString().split("T")[0]}`);

      const [dtResult] = await db.select({ total: sql<number>`coalesce(sum(${HoaDon.so_tien}), 0)` })
        .from(HoaDon)
        .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, start), sql`${HoaDon.thoi_gian} < ${end.toISOString()}`));

      months.push({ thang: label, don: Number(donCount?.count || 0), doanh_thu: Number(dtResult?.total || 0) });
    }

    const xeByStatus = await db.select({ trang_thai: Xe.trang_thai, count: sql<number>`count(*)` })
      .from(Xe).groupBy(Xe.trang_thai);

    const donByStatus = await db.select({ trang_thai: DonThue.trang_thai, count: sql<number>`count(*)` })
      .from(DonThue).groupBy(DonThue.trang_thai);

    res.json({ months, xe_by_status: xeByStatus.map(x => ({ ...x, count: Number(x.count) })), don_by_status: donByStatus.map(d => ({ ...d, count: Number(d.count) })) });
  } catch (err) {
    req.log.error({ err }, "Dashboard analytics error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
