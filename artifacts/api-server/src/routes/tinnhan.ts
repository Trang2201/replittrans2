import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { TinNhan, KhachHang, NhanVien } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { id_khach, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (id_khach) conditions.push(eq(TinNhan.id_khach, parseInt(id_khach)));

    const all = await db.select({
      id_chat: TinNhan.id_chat,
      id_khach: TinNhan.id_khach,
      id_nhanvien: TinNhan.id_nhanvien,
      noi_dung: TinNhan.noi_dung,
      thoi_gian_gui: TinNhan.thoi_gian_gui,
      ten_khach: KhachHang.ten,
      ten_nhanvien: NhanVien.ten,
    })
      .from(TinNhan)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, TinNhan.id_khach))
      .leftJoin(NhanVien, eq(NhanVien.id_nhanvien, TinNhan.id_nhanvien))
      .where(conditions.length ? conditions[0] : undefined)
      .orderBy(desc(TinNhan.thoi_gian_gui))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(TinNhan)
      .where(conditions.length ? conditions[0] : undefined);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List tinnhan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/conversations", requireStaff, async (req, res) => {
  try {
    const convs = await db.select({
      id_khach: TinNhan.id_khach,
      ten_khach: KhachHang.ten,
      tin_nhan_cuoi: sql<string>`MAX(${TinNhan.noi_dung})`,
      thoi_gian: sql<string>`MAX(${TinNhan.thoi_gian_gui})`,
      so_tin: sql<number>`count(${TinNhan.id_chat})`,
    })
      .from(TinNhan)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, TinNhan.id_khach))
      .groupBy(TinNhan.id_khach, KhachHang.ten)
      .orderBy(desc(sql`MAX(${TinNhan.thoi_gian_gui})`))
      .limit(50);
    res.json({ data: convs });
  } catch (err) {
    req.log.error({ err }, "List conversations error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { id_khach, noi_dung } = req.body;
  if (!noi_dung) { res.status(400).json({ error: "Bad Request", message: "Thiếu noi_dung" }); return; }
  try {
    const targetKhach = (user.vai_tro === "khach") ? user.id_khach : (id_khach ? parseInt(id_khach) : null);
    const id_nhanvien = (user.vai_tro === "nhanvien" || user.vai_tro === "admin") ? (user.id_nhanvien || null) : null;
    const [msg] = await db.insert(TinNhan).values({
      id_khach: targetKhach,
      id_nhanvien,
      noi_dung,
    }).returning();
    res.status(201).json(msg);
  } catch (err) {
    req.log.error({ err }, "Create tinnhan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const msgs = await db.select({
      id_chat: TinNhan.id_chat,
      id_khach: TinNhan.id_khach,
      id_nhanvien: TinNhan.id_nhanvien,
      noi_dung: TinNhan.noi_dung,
      thoi_gian_gui: TinNhan.thoi_gian_gui,
      ten_nhanvien: NhanVien.ten,
    })
      .from(TinNhan)
      .leftJoin(NhanVien, eq(NhanVien.id_nhanvien, TinNhan.id_nhanvien))
      .where(eq(TinNhan.id_khach, user.id_khach))
      .orderBy(TinNhan.thoi_gian_gui)
      .limit(100);
    res.json({ data: msgs });
  } catch (err) {
    req.log.error({ err }, "Get my messages error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
