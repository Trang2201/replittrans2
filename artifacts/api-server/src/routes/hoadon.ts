import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { HoaDon, HopDong, DonThue, KhachHang } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

function fmtP(id: number) { return "P" + String(id).padStart(5, "0"); }
function fmtHD(id: number) { return "HDD" + String(id).padStart(5, "0"); }

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { trang_thai, page = "1", limit = "15" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (user.vai_tro === "khach" && user.id_khach) {
      conditions.push(eq(DonThue.id_khach, user.id_khach));
    }
    if (trang_thai) conditions.push(eq(HoaDon.trang_thai, trang_thai as any));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const all = await db.select({
      id_hoadon: HoaDon.id_hoadon,
      id_hopdong: HoaDon.id_hopdong,
      so_tien: HoaDon.so_tien,
      loai: HoaDon.loai,
      loai_thanh_toan: HoaDon.loai_thanh_toan,
      ghi_chu: HoaDon.ghi_chu,
      thoi_gian: HoaDon.thoi_gian,
      trang_thai: HoaDon.trang_thai,
      id_don: DonThue.id_don,
      ten_khach: KhachHang.ten,
      sdt_khach: KhachHang.sdt,
    })
      .from(HoaDon)
      .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
      .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .where(whereClause)
      .orderBy(desc(HoaDon.thoi_gian))
      .limit(limitNum)
      .offset(offset);

    const totalRes = await db.select({ count: sql<number>`count(*)` })
      .from(HoaDon)
      .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
      .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .where(whereClause);

    const total = Number(totalRes[0]?.count || 0);
    const data = all.map(r => ({
      ...r,
      ma_hoadon: fmtP(r.id_hoadon),
      ma_hopdong: fmtHD(r.id_hopdong),
      so_tien: Number(r.so_tien),
    }));
    res.json({ data, total, page: pageNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List hoa don error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const rows = await db.select({
      id_hoadon: HoaDon.id_hoadon,
      id_hopdong: HoaDon.id_hopdong,
      so_tien: HoaDon.so_tien,
      loai: HoaDon.loai,
      loai_thanh_toan: HoaDon.loai_thanh_toan,
      ghi_chu: HoaDon.ghi_chu,
      thoi_gian: HoaDon.thoi_gian,
      trang_thai: HoaDon.trang_thai,
      id_don: DonThue.id_don,
      ten_khach: KhachHang.ten,
      sdt_khach: KhachHang.sdt,
    })
      .from(HoaDon)
      .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
      .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .where(eq(HoaDon.id_hoadon, id))
      .limit(1);
    if (rows.length === 0) { res.status(404).json({ error: "Not Found" }); return; }
    const r = rows[0];
    res.json({
      ...r,
      ma_hoadon: fmtP(r.id_hoadon),
      ma_hopdong: fmtHD(r.id_hopdong),
      so_tien: Number(r.so_tien),
    });
  } catch (err) {
    req.log.error({ err }, "Get hoa don error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/thanh-toan", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { loai_thanh_toan } = req.body;
  if (!loai_thanh_toan) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [existing] = await db.select().from(HoaDon).where(eq(HoaDon.id_hoadon, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }
    if (existing.trang_thai === "da_thanh_toan") {
      res.status(400).json({ error: "Bad Request", message: "Hóa đơn đã được thanh toán" }); return;
    }

    const [updated] = await db.update(HoaDon).set({
      trang_thai: "da_thanh_toan",
      loai_thanh_toan,
      thoi_gian: new Date(),
    }).where(eq(HoaDon.id_hoadon, id)).returning();
    res.json({ ...updated, so_tien: Number(updated.so_tien) });
  } catch (err) {
    req.log.error({ err }, "Pay hoa don error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [updated] = await db.update(HoaDon).set({ trang_thai }).where(eq(HoaDon.id_hoadon, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...updated, so_tien: Number(updated.so_tien) });
  } catch (err) {
    req.log.error({ err }, "Update hoa don status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
