import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { KhuyenMai } from "@workspace/db";
import { eq, and, lte, gte } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const all = await db.select().from(KhuyenMai)
      .where(and(lte(KhuyenMai.ngay_ap_dung, today), gte(KhuyenMai.ngay_ket_thuc, today)));
    res.json({ data: all.map(k => ({ ...k, gia_tri: Number(k.gia_tri) })) });
  } catch (err) {
    req.log.error({ err }, "List khuyen mai error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/all", requireStaff, async (req, res) => {
  try {
    const all = await db.select().from(KhuyenMai);
    res.json({ data: all.map(k => ({ ...k, gia_tri: Number(k.gia_tri) })) });
  } catch (err) {
    req.log.error({ err }, "List all khuyen mai error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { ten_ma, gia_tri, mo_ta, ngay_ap_dung, ngay_ket_thuc } = req.body;
  if (!ten_ma || !gia_tri || !ngay_ap_dung || !ngay_ket_thuc) {
    res.status(400).json({ error: "Bad Request" }); return;
  }
  try {
    const [km] = await db.insert(KhuyenMai).values({
      ten_ma: ten_ma.toUpperCase(), gia_tri: gia_tri.toString(), mo_ta, ngay_ap_dung, ngay_ket_thuc,
    }).returning();
    res.status(201).json({ ...km, gia_tri: Number(km.gia_tri) });
  } catch (err) {
    req.log.error({ err }, "Create khuyen mai error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/apply", async (req, res) => {
  const { ten_ma, tong_tien } = req.body;
  if (!ten_ma || !tong_tien) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const today = new Date().toISOString().split("T")[0];
    const [km] = await db.select().from(KhuyenMai).where(eq(KhuyenMai.ten_ma, ten_ma.toUpperCase())).limit(1);
    if (!km) { res.status(404).json({ error: "Not Found", message: "Mã khuyến mãi không tồn tại" }); return; }
    if (km.ngay_ket_thuc < today) { res.status(400).json({ error: "Bad Request", message: "Mã khuyến mãi đã hết hạn" }); return; }
    if (km.ngay_ap_dung > today) { res.status(400).json({ error: "Bad Request", message: "Mã khuyến mãi chưa có hiệu lực" }); return; }

    const so_tien_giam = Math.min(Number(km.gia_tri), tong_tien);
    res.json({ id_khuyenmai: km.id_khuyenmai, so_tien_giam, tong_tien_sau_giam: tong_tien - so_tien_giam, ten_ma: km.ten_ma });
  } catch (err) {
    req.log.error({ err }, "Apply khuyen mai error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
