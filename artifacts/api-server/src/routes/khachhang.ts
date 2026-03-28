import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { KhachHang, DonThue, TaiKhoan, PhanKhuc, ChiTietDonThue, HopDong, HoaDon } from "@workspace/db";
import { eq, ilike, or, sql, and, desc, count, sum, ne } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

// ── GET /khachhang ─────────────────────────────────────────────────────────
router.get("/", requireStaff, async (req, res) => {
  const { search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (search) {
      conditions.push(
        or(
          ilike(KhachHang.ten, `%${search}%`),
          ilike(KhachHang.sdt, `%${search}%`),
          ilike(KhachHang.email, `%${search}%`),
        )!,
      );
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totalResult] = await Promise.all([
      db.select().from(KhachHang).where(whereClause).orderBy(desc(KhachHang.id_khach)).limit(limitNum).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(KhachHang).where(whereClause),
    ]);
    const total = Number(totalResult[0]?.count || 0);

    const enriched = await Promise.all(
      rows.map(async (kh) => {
        const [stats] = await db
          .select({
            so_don: sql<number>`count(*)`,
            tong_chi_tieu: sql<string>`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then cast(${DonThue.tong_tien_du_kien} as numeric) else 0 end), 0)`,
          })
          .from(DonThue)
          .where(eq(DonThue.id_khach, kh.id_khach));
        return {
          ...kh,
          so_don: Number(stats?.so_don || 0),
          tong_chi_tieu: Number(stats?.tong_chi_tieu || 0),
        };
      }),
    );

    // Stats for top cards
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [totalCount, newThisMonth, revenueResult] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(KhachHang),
      db.select({ count: sql<number>`count(*)` }).from(KhachHang).where(sql`${KhachHang.ngay_tao} >= ${startOfMonth}`),
      db.select({ total: sql<string>`coalesce(sum(cast(${DonThue.tong_tien_du_kien} as numeric)), 0)` }).from(DonThue).where(ne(DonThue.trang_thai, "huy")),
    ]);

    res.json({
      data: enriched,
      total,
      page: pageNum,
      limit: limitNum,
      total_pages: Math.ceil(total / limitNum),
      stats: {
        tong_khach: Number(totalCount[0]?.count || 0),
        khach_moi_thang: Number(newThisMonth[0]?.count || 0),
        tong_doanh_thu: Number(revenueResult[0]?.total || 0),
      },
    });
  } catch (err) {
    req.log.error({ err }, "List khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── GET /khachhang/:id ─────────────────────────────────────────────────────
router.get("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, id)).limit(1);
    if (!kh) { res.status(404).json({ error: "Not Found" }); return; }

    const [stats, orders] = await Promise.all([
      db.select({
        so_don: sql<number>`count(*)`,
        tong_chi_tieu: sql<string>`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then cast(${DonThue.tong_tien_du_kien} as numeric) else 0 end), 0)`,
      }).from(DonThue).where(eq(DonThue.id_khach, id)),
      db.select({
        id_don: DonThue.id_don,
        ngay_tao: DonThue.ngay_tao,
        tong_tien_du_kien: DonThue.tong_tien_du_kien,
        trang_thai: DonThue.trang_thai,
        han_ky_hop_dong: DonThue.han_ky_hop_dong,
        da_thanh_toan: sql<string>`coalesce((
          select sum(cast(h.so_tien as numeric))
          from "HopDong" hd
          join "HoaDon" h on h.id_hopdong = hd.id_hopdong
          where hd.id_don = ${DonThue.id_don} and h.trang_thai = 'da_thanh_toan'
        ), 0)`,
      }).from(DonThue).where(eq(DonThue.id_khach, id)).orderBy(desc(DonThue.id_don)).limit(50),
    ]);

    res.json({
      ...kh,
      so_don: Number(stats[0]?.so_don || 0),
      tong_chi_tieu: Number(stats[0]?.tong_chi_tieu || 0),
      don_thue: orders.map(o => ({ ...o, da_thanh_toan: Number(o.da_thanh_toan || 0) })),
    });
  } catch (err) {
    req.log.error({ err }, "Get khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang ────────────────────────────────────────────────────────
router.post("/", requireStaff, async (req, res) => {
  const { ten, sdt, email, dia_chi, gioi_tinh, quoc_tich, ngay_tao } = req.body;
  if (!ten || !ten.trim()) {
    res.status(400).json({ error: "Bad Request", message: "Họ tên khách hàng là bắt buộc" }); return;
  }
  try {
    const [kh] = await db.insert(KhachHang).values({
      ten: ten.trim(),
      sdt: sdt || null,
      email: email || null,
      dia_chi: dia_chi || null,
      gioi_tinh: gioi_tinh || null,
      quoc_tich: quoc_tich || null,
      ngay_tao: ngay_tao ? new Date(ngay_tao) : new Date(),
    }).returning();
    res.status(201).json(kh);
  } catch (err) {
    req.log.error({ err }, "Create khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── PATCH /khachhang/:id ───────────────────────────────────────────────────
router.patch("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  const { ten, sdt, email, dia_chi, gioi_tinh, quoc_tich } = req.body;
  try {
    const updates: Record<string, unknown> = {};
    if (ten !== undefined) updates.ten = ten?.trim() || undefined;
    if (sdt !== undefined) updates.sdt = sdt || null;
    if (email !== undefined) updates.email = email || null;
    if (dia_chi !== undefined) updates.dia_chi = dia_chi || null;
    if (gioi_tinh !== undefined) updates.gioi_tinh = gioi_tinh || null;
    if (quoc_tich !== undefined) updates.quoc_tich = quoc_tich || null;
    const [updated] = await db.update(KhachHang).set(updates).where(eq(KhachHang.id_khach, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── DELETE /khachhang/:id ──────────────────────────────────────────────────
router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const existing = await db.select({ id_khach: KhachHang.id_khach }).from(KhachHang).where(eq(KhachHang.id_khach, id)).limit(1);
    if (existing.length === 0) { res.status(404).json({ error: "Not Found" }); return; }
    await db.delete(KhachHang).where(eq(KhachHang.id_khach, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── GET /khachhang/phankhuc ────────────────────────────────────────────────
router.get("/phankhuc/list", requireStaff, async (req, res) => {
  try {
    const segments = await db.select().from(PhanKhuc).orderBy(PhanKhuc.id_phankhuc);
    const enriched = await Promise.all(
      segments.map(async (pk) => {
        const [cnt] = await db
          .select({ count: sql<number>`count(*)` })
          .from(KhachHang)
          .where(eq(KhachHang.id_phankhuc, pk.id_phankhuc));
        return { ...pk, so_khach: Number(cnt?.count || 0) };
      }),
    );
    res.json({ data: enriched });
  } catch (err) {
    req.log.error({ err }, "List phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang/phankhuc ───────────────────────────────────────────────
router.post("/phankhuc/create", requireStaff, async (req, res) => {
  const { ten, mo_ta, min_so_lan_thue, min_tong_tien } = req.body;
  if (!ten || !ten.trim()) {
    res.status(400).json({ error: "Bad Request", message: "Tên phân khúc là bắt buộc" }); return;
  }
  try {
    const [pk] = await db.insert(PhanKhuc).values({
      ten: ten.trim(),
      mo_ta: mo_ta || null,
      min_so_lan_thue: min_so_lan_thue ? parseInt(min_so_lan_thue) : null,
      min_tong_tien: min_tong_tien ? String(min_tong_tien) : null,
    }).returning();
    res.status(201).json(pk);
  } catch (err) {
    req.log.error({ err }, "Create phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang/phankhuc/run ──────────────────────────────────────────
router.post("/phankhuc/run", requireStaff, async (req, res) => {
  try {
    const segments = await db.select().from(PhanKhuc).orderBy(desc(PhanKhuc.min_tong_tien));
    const customers = await db.select().from(KhachHang);

    let assigned = 0;
    await Promise.all(
      customers.map(async (kh) => {
        const [stats] = await db
          .select({
            so_don: sql<number>`count(*)`,
            tong_tien: sql<string>`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then cast(${DonThue.tong_tien_du_kien} as numeric) else 0 end), 0)`,
          })
          .from(DonThue)
          .where(eq(DonThue.id_khach, kh.id_khach));

        const soDon = Number(stats?.so_don || 0);
        const tongTien = Number(stats?.tong_tien || 0);

        // Find best matching segment (highest threshold that qualifies)
        const matched = segments.find(
          (pk) =>
            (pk.min_so_lan_thue === null || soDon >= pk.min_so_lan_thue) &&
            (pk.min_tong_tien === null || tongTien >= Number(pk.min_tong_tien)),
        );

        const newPhanKhuc = matched ? matched.id_phankhuc : null;
        if (newPhanKhuc !== kh.id_phankhuc) {
          await db.update(KhachHang).set({ id_phankhuc: newPhanKhuc }).where(eq(KhachHang.id_khach, kh.id_khach));
          assigned++;
        }
      }),
    );

    res.json({ success: true, assigned, total: customers.length });
  } catch (err) {
    req.log.error({ err }, "Run phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── GET /khachhang/phankhuc/:id/khach ─────────────────────────────────────
router.get("/phankhuc/:id/khach", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const rows = await db.select().from(KhachHang).where(eq(KhachHang.id_phankhuc, id)).orderBy(desc(KhachHang.id_khach));
    res.json({ data: rows });
  } catch (err) {
    req.log.error({ err }, "Get khach by phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
