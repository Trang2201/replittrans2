import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { GiayTo, NguoiLai, KhachHang } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { trang_thai, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(GiayTo.trang_thai, trang_thai as "cho_duyet" | "hop_le" | "khong_hop_le"));

    const all = await db.select({
      id_giayto: GiayTo.id_giayto,
      id_nguoilai: GiayTo.id_nguoilai,
      loai_giay_to: GiayTo.loai_giay_to,
      file_anh: GiayTo.file_anh,
      trang_thai: GiayTo.trang_thai,
      ghi_chu: GiayTo.ghi_chu,
      thoi_gian_cap_nhat: GiayTo.thoi_gian_cap_nhat,
      ten_nguoilai: NguoiLai.ten,
      id_khach: NguoiLai.id_khach,
    })
      .from(GiayTo)
      .leftJoin(NguoiLai, eq(NguoiLai.id_nguoilai, GiayTo.id_nguoilai))
      .where(conditions.length ? conditions[0] : undefined)
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(GiayTo)
      .where(conditions.length ? conditions[0] : undefined);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List giayto error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai, ghi_chu } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [gt] = await db.update(GiayTo)
      .set({ trang_thai, ghi_chu, thoi_gian_cap_nhat: new Date() })
      .where(eq(GiayTo.id_giayto, id))
      .returning();
    if (!gt) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(gt);
  } catch (err) {
    req.log.error({ err }, "Update giayto error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
