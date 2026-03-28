import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { Ticket, PhanHoiTicket, KhachHang, NhanVien, TaiKhoan } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { trang_thai, page = "1", limit = "10" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (user.vai_tro === "khach" && user.id_khach) {
      conditions.push(eq(Ticket.id_khach, user.id_khach));
    }
    if (trang_thai) conditions.push(eq(Ticket.trang_thai, trang_thai as any));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const all = await db.select().from(Ticket).where(whereClause).orderBy(desc(Ticket.thoi_gian_tao)).limit(limitNum).offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(Ticket).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all.map(t => ({ ...t, thoi_gian_tao: t.thoi_gian_tao?.toISOString() })), total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden", message: "Chỉ khách hàng mới có thể tạo ticket" }); return; }

  const { tieu_de, noi_dung, do_uu_tien } = req.body;
  if (!tieu_de || !noi_dung) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [ticket] = await db.insert(Ticket).values({
      id_khach: user.id_khach,
      tieu_de,
      noi_dung,
      do_uu_tien: do_uu_tien || "binh_thuong",
    }).returning();
    res.status(201).json({ ...ticket, thoi_gian_tao: ticket.thoi_gian_tao?.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Create ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [ticket] = await db.select().from(Ticket).where(eq(Ticket.id_ticket, id)).limit(1);
    if (!ticket) { res.status(404).json({ error: "Not Found" }); return; }

    const phanHoi = await db.select().from(PhanHoiTicket).where(eq(PhanHoiTicket.id_ticket, id)).orderBy(PhanHoiTicket.thoi_gian_gui);

    const phanHoiWithName = await Promise.all(phanHoi.map(async (p) => {
      let ten_nguoi = p.nguoi_gui === "nhanvien" && p.id_nhanvien
        ? (await db.select().from(NhanVien).where(eq(NhanVien.id_nhanvien, p.id_nhanvien)).limit(1))[0]?.ten
        : p.id_khach
          ? (await db.select().from(KhachHang).where(eq(KhachHang.id_khach, p.id_khach)).limit(1))[0]?.ten
          : null;
      return { ...p, ten_nguoi };
    }));

    res.json({ ...ticket, thoi_gian_tao: ticket.thoi_gian_tao?.toISOString(), phan_hoi: phanHoiWithName });
  } catch (err) {
    req.log.error({ err }, "Get ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [updated] = await db.update(Ticket).set({ trang_thai }).where(eq(Ticket.id_ticket, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...updated, thoi_gian_tao: updated.thoi_gian_tao?.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Update ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/reply", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  const { noi_dung } = req.body;
  if (!noi_dung) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const nguoi_gui = (user.vai_tro === "nhanvien" || user.vai_tro === "admin") ? "nhanvien" : "khach";
    const [phanhoi] = await db.insert(PhanHoiTicket).values({
      id_ticket: id,
      id_khach: nguoi_gui === "khach" ? user.id_khach : undefined,
      id_nhanvien: nguoi_gui === "nhanvien" ? user.id_nhanvien : undefined,
      nguoi_gui,
      noi_dung,
    }).returning();

    if (nguoi_gui === "nhanvien") {
      await db.update(Ticket).set({ trang_thai: "dang_xu_ly" }).where(eq(Ticket.id_ticket, id));
    }

    res.status(201).json({ ...phanhoi });
  } catch (err) {
    req.log.error({ err }, "Reply ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
