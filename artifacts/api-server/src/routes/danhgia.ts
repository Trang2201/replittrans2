import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { DanhGia, KhachHang, ChiTietDonThue, DonThue } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const { id_xe } = req.query as Record<string, string>;
  try {
    let all;
    if (id_xe) {
      all = await db.select({ DanhGia, KhachHang })
        .from(DanhGia)
        .innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DanhGia.id_don))
        .where(eq(ChiTietDonThue.id_xe, parseInt(id_xe)));
    } else {
      all = await db.select({ DanhGia, KhachHang })
        .from(DanhGia)
        .innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach));
    }

    const data = all.map(r => ({ ...r.DanhGia, ten_khach: r.KhachHang.ten }));
    const avg = data.length > 0 ? data.reduce((s, d) => s + d.so_sao, 0) / data.length : null;
    res.json({ data, avg_so_sao: avg ? Math.round(avg * 10) / 10 : null });
  } catch (err) {
    req.log.error({ err }, "List danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }

  const { id_don, so_sao, hinh_anh } = req.body;
  if (!id_don || !so_sao) { res.status(400).json({ error: "Bad Request" }); return; }
  if (so_sao < 1 || so_sao > 5) { res.status(400).json({ error: "Bad Request", message: "Số sao phải từ 1-5" }); return; }

  try {
    const [existing] = await db.select().from(DanhGia).where(eq(DanhGia.id_don, id_don)).limit(1);
    if (existing) { res.status(409).json({ error: "Conflict", message: "Đã đánh giá đơn thuê này rồi" }); return; }

    const [don] = await db.select().from(DonThue).where(and(eq(DonThue.id_don, id_don), eq(DonThue.id_khach, user.id_khach!))).limit(1);
    if (!don) { res.status(403).json({ error: "Forbidden" }); return; }

    const [dg] = await db.insert(DanhGia).values({ id_don, so_sao, hinh_anh }).returning();
    res.status(201).json(dg);
  } catch (err) {
    req.log.error({ err }, "Create danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/phan-hoi", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { phan_hoi } = req.body;
  const user = req.user!;

  try {
    const [updated] = await db.update(DanhGia).set({
      phan_hoi,
      id_nhanvien: user.id_nhanvien,
      thoi_gian_phan_hoi: new Date(),
    }).where(eq(DanhGia.id_danhgia, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Reply danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
