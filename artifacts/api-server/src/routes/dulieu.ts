import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { DuLieuXe, Xe } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { id_xe, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (id_xe) conditions.push(eq(DuLieuXe.id_xe, parseInt(id_xe)));

    const all = await db.select({
      id_dulieu: DuLieuXe.id_dulieu,
      id_xe: DuLieuXe.id_xe,
      id_don: DuLieuXe.id_don,
      km_ban_dau: DuLieuXe.km_ban_dau,
      km_ket_thuc: DuLieuXe.km_ket_thuc,
      tong_quang_duong: DuLieuXe.tong_quang_duong,
      muc_nhien_lieu: DuLieuXe.muc_nhien_lieu,
      thoi_gian_tao: DuLieuXe.thoi_gian_tao,
      ten_xe: Xe.ten_xe,
      bien_so: Xe.bien_so,
    })
      .from(DuLieuXe)
      .leftJoin(Xe, eq(Xe.id_xe, DuLieuXe.id_xe))
      .where(conditions.length ? conditions[0] : undefined)
      .orderBy(desc(DuLieuXe.thoi_gian_tao))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(DuLieuXe)
      .where(conditions.length ? conditions[0] : undefined);
    const total = Number(totalResult[0]?.count || 0);

    res.json({
      data: all.map(d => ({
        ...d,
        km_ban_dau: d.km_ban_dau ? Number(d.km_ban_dau) : null,
        km_ket_thuc: d.km_ket_thuc ? Number(d.km_ket_thuc) : null,
        tong_quang_duong: d.tong_quang_duong ? Number(d.tong_quang_duong) : null,
        muc_nhien_lieu: d.muc_nhien_lieu ? Number(d.muc_nhien_lieu) : null,
      })),
      total, page: pageNum,
    });
  } catch (err) {
    req.log.error({ err }, "List dulieu error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_xe, id_don, km_ban_dau, km_ket_thuc, muc_nhien_lieu } = req.body;
  if (!id_xe) { res.status(400).json({ error: "Bad Request", message: "Thiếu id_xe" }); return; }
  try {
    const tong = km_ket_thuc && km_ban_dau ? (Number(km_ket_thuc) - Number(km_ban_dau)).toString() : null;
    const [dl] = await db.insert(DuLieuXe).values({
      id_xe: parseInt(id_xe),
      id_don: id_don ? parseInt(id_don) : null,
      km_ban_dau: km_ban_dau?.toString(),
      km_ket_thuc: km_ket_thuc?.toString(),
      tong_quang_duong: tong,
      muc_nhien_lieu: muc_nhien_lieu?.toString(),
    }).returning();
    res.status(201).json(dl);
  } catch (err) {
    req.log.error({ err }, "Create dulieu error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
