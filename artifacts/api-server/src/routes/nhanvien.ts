import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { NhanVien, TaiKhoan } from "@workspace/db";
import { eq, ilike, or, sql, and } from "drizzle-orm";
import { requireStaff, requireAdmin } from "../middlewares/auth.js";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { search, page = "1", limit = "10" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (search) conditions.push(or(ilike(NhanVien.ten, `%${search}%`), ilike(NhanVien.sdt, `%${search}%`), ilike(NhanVien.email, `%${search}%`))!);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const all = await db.select().from(NhanVien).where(whereClause).limit(limitNum).offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(NhanVien).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const withAccount = await Promise.all(all.map(async (nv) => {
      const taikhoan = await db.select().from(TaiKhoan).where(eq(TaiKhoan.id_nhanvien, nv.id_nhanvien)).limit(1);
      return {
        ...nv,
        ten_tai_khoan: taikhoan[0]?.ten_tai_khoan || null,
        trang_thai_tk: taikhoan[0]?.trang_thai || null,
        vai_tro: taikhoan[0]?.vai_tro || null,
      };
    }));

    res.json({ data: withAccount, total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List nhan vien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [nv] = await db.select().from(NhanVien).where(eq(NhanVien.id_nhanvien, id)).limit(1);
    if (!nv) { res.status(404).json({ error: "Not Found" }); return; }
    const taikhoan = await db.select().from(TaiKhoan).where(eq(TaiKhoan.id_nhanvien, id)).limit(1);
    res.json({ ...nv, ten_tai_khoan: taikhoan[0]?.ten_tai_khoan || null, trang_thai_tk: taikhoan[0]?.trang_thai || null });
  } catch (err) {
    req.log.error({ err }, "Get nhan vien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  const { ten, sdt, email, ten_tai_khoan, mat_khau } = req.body;
  if (!ten || !ten_tai_khoan || !mat_khau) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin bắt buộc" }); return;
  }

  try {
    const existing = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, ten_tai_khoan)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Bad Request", message: "Tên tài khoản đã tồn tại" }); return;
    }

    const [nv] = await db.insert(NhanVien).values({ ten, sdt, email }).returning();

    const hashedPassword = await bcrypt.hash(mat_khau, 10);
    const [tk] = await db.insert(TaiKhoan).values({
      ten_tai_khoan,
      mat_khau: hashedPassword,
      vai_tro: "nhanvien",
      id_nhanvien: nv.id_nhanvien,
      trang_thai: "active",
    }).returning();

    res.status(201).json({ ...nv, ten_tai_khoan: tk.ten_tai_khoan, trang_thai_tk: tk.trang_thai });
  } catch (err) {
    req.log.error({ err }, "Create nhan vien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { ten, sdt, email } = req.body;

  try {
    const updateData: Record<string, unknown> = {};
    if (ten !== undefined) updateData.ten = ten;
    if (sdt !== undefined) updateData.sdt = sdt;
    if (email !== undefined) updateData.email = email;

    const [nv] = await db.update(NhanVien).set(updateData).where(eq(NhanVien.id_nhanvien, id)).returning();
    if (!nv) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(nv);
  } catch (err) {
    req.log.error({ err }, "Update nhan vien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const taikhoan = await db.select().from(TaiKhoan).where(eq(TaiKhoan.id_nhanvien, id)).limit(1);
    if (!taikhoan[0]) { res.status(404).json({ error: "Not Found" }); return; }

    await db.update(TaiKhoan).set({ trang_thai }).where(eq(TaiKhoan.id_nhanvien, id));
    res.json({ message: `Đã cập nhật trạng thái tài khoản thành ${trang_thai}` });
  } catch (err) {
    req.log.error({ err }, "Update nhan vien status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
