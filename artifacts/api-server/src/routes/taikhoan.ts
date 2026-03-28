import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { TaiKhoan, KhachHang, NhanVien } from "@workspace/db";
import { eq, ilike, or, sql, and } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

router.get("/", requireAdmin, async (req, res) => {
  const { vai_tro, trang_thai, search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (vai_tro) conditions.push(eq(TaiKhoan.vai_tro, vai_tro as "khach" | "nhanvien" | "admin"));
    if (trang_thai) conditions.push(eq(TaiKhoan.trang_thai, trang_thai as "active" | "inactive"));
    if (search) conditions.push(ilike(TaiKhoan.ten_tai_khoan, `%${search}%`));

    const whereClause = conditions.length ? and(...conditions) : undefined;

    const all = await db.select({
      id_taikhoan: TaiKhoan.id_taikhoan,
      ten_tai_khoan: TaiKhoan.ten_tai_khoan,
      vai_tro: TaiKhoan.vai_tro,
      trang_thai: TaiKhoan.trang_thai,
      id_khach: TaiKhoan.id_khach,
      id_nhanvien: TaiKhoan.id_nhanvien,
      ten_khach: KhachHang.ten,
      ten_nhanvien: NhanVien.ten,
    })
      .from(TaiKhoan)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, TaiKhoan.id_khach))
      .leftJoin(NhanVien, eq(NhanVien.id_nhanvien, TaiKhoan.id_nhanvien))
      .where(whereClause)
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(TaiKhoan).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const safe = all.map(tk => ({ ...tk, mat_khau: undefined }));
    res.json({ data: safe, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List taikhoan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [tk] = await db.update(TaiKhoan)
      .set({ trang_thai })
      .where(eq(TaiKhoan.id_taikhoan, id))
      .returning();
    if (!tk) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...tk, mat_khau: undefined });
  } catch (err) {
    req.log.error({ err }, "Update taikhoan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/ho-so", requireAuth, async (req, res) => {
  const user = req.user!;
  const { ten, sdt, dia_chi } = req.body;
  try {
    if (user.id_khach) {
      const [updated] = await db.update(KhachHang)
        .set({ ...(ten && { ten }), ...(sdt && { sdt }), ...(dia_chi !== undefined && { dia_chi }) })
        .where(eq(KhachHang.id_khach, user.id_khach))
        .returning();
      res.json({ ok: true, khach_hang: updated });
    } else if (user.id_nhanvien) {
      const [updated] = await db.update(NhanVien)
        .set({ ...(ten && { ten }), ...(sdt && { sdt }) })
        .where(eq(NhanVien.id_nhanvien, user.id_nhanvien))
        .returning();
      res.json({ ok: true, nhan_vien: updated });
    } else {
      res.status(400).json({ error: "Không xác định được tài khoản" });
    }
  } catch (err) {
    req.log.error({ err }, "Update ho so error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/doi-mat-khau", requireAuth, async (req, res) => {
  const user = req.user!;
  const { mat_khau_cu, mat_khau_moi } = req.body;
  if (!mat_khau_cu || !mat_khau_moi) { res.status(400).json({ error: "Bad Request", message: "Cần nhập đầy đủ thông tin" }); return; }
  if (mat_khau_moi.length < 6) { res.status(400).json({ error: "Bad Request", message: "Mật khẩu mới cần ít nhất 6 ký tự" }); return; }
  try {
    const [tk] = await db.select().from(TaiKhoan).where(eq(TaiKhoan.id_taikhoan, user.id_taikhoan)).limit(1);
    if (!tk) { res.status(404).json({ error: "Not Found" }); return; }
    const ok = await bcrypt.compare(mat_khau_cu, tk.mat_khau);
    if (!ok) { res.status(400).json({ error: "Bad Request", message: "Mật khẩu hiện tại không đúng" }); return; }
    const hashed = await bcrypt.hash(mat_khau_moi, 10);
    await db.update(TaiKhoan).set({ mat_khau: hashed }).where(eq(TaiKhoan.id_taikhoan, user.id_taikhoan));
    res.json({ ok: true, message: "Đổi mật khẩu thành công" });
  } catch (err) {
    req.log.error({ err }, "Change password error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
