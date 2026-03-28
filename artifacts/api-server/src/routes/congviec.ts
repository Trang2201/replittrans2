import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { CongViec, NhanVien } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { trang_thai, id_nhanvien, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(CongViec.trang_thai, trang_thai as any));
    if (id_nhanvien) conditions.push(eq(CongViec.id_nhanvien, parseInt(id_nhanvien)));

    const all = await db.select({
      id_congviec: CongViec.id_congviec,
      id_nhanvien: CongViec.id_nhanvien,
      id_baotri: CongViec.id_baotri,
      id_don: CongViec.id_don,
      loai: CongViec.loai,
      mo_ta: CongViec.mo_ta,
      ngay_bat_dau: CongViec.ngay_bat_dau,
      ngay_ket_thuc_du_kien: CongViec.ngay_ket_thuc_du_kien,
      trang_thai: CongViec.trang_thai,
      ten_nhanvien: NhanVien.ten,
    })
      .from(CongViec)
      .leftJoin(NhanVien, eq(NhanVien.id_nhanvien, CongViec.id_nhanvien))
      .where(conditions.length === 1 ? conditions[0] : undefined)
      .orderBy(desc(CongViec.id_congviec))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(CongViec);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_nhanvien, id_baotri, id_don, loai, mo_ta, ngay_bat_dau, ngay_ket_thuc_du_kien } = req.body;
  if (!mo_ta) { res.status(400).json({ error: "Bad Request", message: "Thiếu mô tả" }); return; }
  try {
    const [cv] = await db.insert(CongViec).values({
      id_nhanvien: id_nhanvien ? parseInt(id_nhanvien) : null,
      id_baotri: id_baotri ? parseInt(id_baotri) : null,
      id_don: id_don ? parseInt(id_don) : null,
      loai, mo_ta, ngay_bat_dau, ngay_ket_thuc_du_kien,
    }).returning();
    res.status(201).json(cv);
  } catch (err) {
    req.log.error({ err }, "Create congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai, mo_ta, ngay_bat_dau, ngay_ket_thuc_du_kien, id_nhanvien } = req.body;
  try {
    const updateData: any = {};
    if (trang_thai) updateData.trang_thai = trang_thai;
    if (mo_ta) updateData.mo_ta = mo_ta;
    if (ngay_bat_dau) updateData.ngay_bat_dau = ngay_bat_dau;
    if (ngay_ket_thuc_du_kien) updateData.ngay_ket_thuc_du_kien = ngay_ket_thuc_du_kien;
    if (id_nhanvien) updateData.id_nhanvien = parseInt(id_nhanvien);

    const [cv] = await db.update(CongViec).set(updateData).where(eq(CongViec.id_congviec, id)).returning();
    if (!cv) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(cv);
  } catch (err) {
    req.log.error({ err }, "Update congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
