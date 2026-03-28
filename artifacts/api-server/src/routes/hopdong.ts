import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { HopDong, HoaDon, DonThue, ChiTietDonThue, KhachHang, Xe, PhuKien } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { setOtp, verifyOtp } from "../lib/otp-store.js";

const router: IRouter = Router();

function fmtHD(id: number) { return "HDD" + String(id).padStart(5, "0"); }
function fmtP(id: number) { return "P" + String(id).padStart(5, "0"); }

// ── LIST ─────────────────────────────────────────────────────────────────────
router.get("/", requireStaff, async (req, res) => {
  const { page = "1", limit = "15", trang_thai } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const cond = trang_thai ? eq(HopDong.trang_thai, trang_thai as any) : undefined;

    const rows = await db
      .select({
        id_hopdong: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        trang_thai: HopDong.trang_thai,
        ngay_tao: HopDong.ngay_tao,
        ngay_thue: HopDong.ngay_thue,
        ngay_tra: HopDong.ngay_tra,
        tong_tien: HopDong.tong_tien_du_kien,
        tien_coc: HopDong.tien_coc,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
        ten_xe: Xe.ten_xe,
        bien_so: Xe.bien_so,
      })
      .from(HopDong)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, HopDong.id_khach))
      .leftJoin(Xe, eq(Xe.id_xe, HopDong.id_xe))
      .where(cond)
      .orderBy(desc(HopDong.id_hopdong))
      .limit(limitNum)
      .offset(offset);

    const totalRes = await db.select({ count: sql<number>`count(*)` }).from(HopDong).where(cond);
    const total = Number(totalRes[0]?.count || 0);

    res.json({
      data: rows.map(r => ({
        ...r,
        ma_hopdong: fmtHD(r.id_hopdong),
        tong_tien: Number(r.tong_tien || 0),
        tien_coc: Number(r.tien_coc || 0),
      })),
      total,
      page: pageNum,
      total_pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error({ err }, "List hop dong error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── DETAIL ───────────────────────────────────────────────────────────────────
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [hopDong] = await db
      .select({
        id_hopdong: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        id_khach: HopDong.id_khach,
        id_xe: HopDong.id_xe,
        trang_thai: HopDong.trang_thai,
        ngay_tao: HopDong.ngay_tao,
        ngay_thue: HopDong.ngay_thue,
        ngay_tra: HopDong.ngay_tra,
        tong_tien: HopDong.tong_tien_du_kien,
        tien_coc: HopDong.tien_coc,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
        email_khach: KhachHang.email,
        ten_xe: Xe.ten_xe,
        bien_so: Xe.bien_so,
        hang_xe: Xe.hang_xe,
        mau_xe: Xe.mau_xe,
      })
      .from(HopDong)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, HopDong.id_khach))
      .leftJoin(Xe, eq(Xe.id_xe, HopDong.id_xe))
      .where(eq(HopDong.id_hopdong, id))
      .limit(1);

    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }

    const [hoaDonList, phuKienList] = await Promise.all([
      db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).orderBy(desc(HoaDon.thoi_gian)),
      hopDong.id_xe
        ? db.select().from(PhuKien).where(eq(PhuKien.id_xe, hopDong.id_xe))
        : Promise.resolve([]),
    ]);

    res.json({
      ...hopDong,
      ma_hopdong: fmtHD(hopDong.id_hopdong),
      tong_tien: Number(hopDong.tong_tien || 0),
      tien_coc: Number(hopDong.tien_coc || 0),
      hoa_don: hoaDonList.map(h => ({
        ...h,
        ma_hoadon: fmtP(h.id_hoadon),
        so_tien: Number(h.so_tien),
      })),
      phu_kien: phuKienList,
    });
  } catch (err) {
    req.log.error({ err }, "Get hop dong error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── BY ORDER ─────────────────────────────────────────────────────────────────
router.get("/by-don/:id_don", requireAuth, async (req, res) => {
  const id_don = parseInt(req.params.id_don);
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_don, id_don)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    const hoaDon = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, hopDong.id_hopdong));
    res.json({ ...hopDong, hoa_don: hoaDon.map(h => ({ ...h, so_tien: Number(h.so_tien) })) });
  } catch (err) {
    req.log.error({ err }, "Get hop dong by don error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── TINH TIEN ────────────────────────────────────────────────────────────────
router.post("/:id/tinh-tien", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const {
    phu_kien_thieu = [],
    phu_kien_hu = [],
    thiet_hai_xe = 0,
    phi_tre_han = 0,
    phi_gia_han = 0,
    loai_thanh_toan = "offline",
  } = req.body;

  try {
    const [hopDong] = await db
      .select({ id_hopdong: HopDong.id_hopdong, id_don: HopDong.id_don, tien_coc: HopDong.tien_coc })
      .from(HopDong)
      .where(eq(HopDong.id_hopdong, id))
      .limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }

    const tien_coc = Number(hopDong.tien_coc || 0);
    const tong_thieu = phu_kien_thieu.reduce((s: number, i: any) => s + Number(i.chi_phi || 0), 0);
    const tong_hu = phu_kien_hu.reduce((s: number, i: any) => s + Number(i.chi_phi || 0), 0);
    const total_extra = tong_thieu + tong_hu + Number(thiet_hai_xe) + Number(phi_tre_han) + Number(phi_gia_han);

    const parts = [
      tong_thieu > 0 && `Phụ kiện thiếu: ${fmtVND(tong_thieu)}`,
      tong_hu > 0 && `Phụ kiện hư: ${fmtVND(tong_hu)}`,
      Number(thiet_hai_xe) > 0 && `Thiệt hại xe: ${fmtVND(Number(thiet_hai_xe))}`,
      Number(phi_tre_han) > 0 && `Phí trễ hạn: ${fmtVND(Number(phi_tre_han))}`,
      Number(phi_gia_han) > 0 && `Phí gia hạn: ${fmtVND(Number(phi_gia_han))}`,
    ].filter(Boolean);
    const ghi_chu = parts.join("; ");

    let hoaDon: any;
    if (total_extra <= tien_coc) {
      const refund = tien_coc - total_extra;
      if (refund > 0) {
        [hoaDon] = await db.insert(HoaDon).values({
          id_hopdong: id,
          so_tien: String(refund),
          loai: "hoan_tien",
          loai_thanh_toan,
          ghi_chu: `Hoàn tiền cọc. ${ghi_chu}`,
          trang_thai: "cho_thanh_toan",
        }).returning();
      }
    } else {
      const con_lai = total_extra - tien_coc;
      [hoaDon] = await db.insert(HoaDon).values({
        id_hopdong: id,
        so_tien: String(con_lai),
        loai: "thanh_toan",
        loai_thanh_toan,
        ghi_chu: `Thanh toán thêm sau cọc. ${ghi_chu}`,
        trang_thai: "cho_thanh_toan",
      }).returning();
    }

    res.json({
      total_extra,
      tien_coc,
      hoa_don: hoaDon ? { ...hoaDon, ma_hoadon: fmtP(hoaDon.id_hoadon), so_tien: Number(hoaDon.so_tien) } : null,
    });
  } catch (err) {
    req.log.error({ err }, "Tinh tien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

function fmtVND(n: number) { return n.toLocaleString("vi-VN") + "đ"; }

// ── OTP / KY / DAT COC ───────────────────────────────────────────────────────
// ── KY KHACH (no OTP - customer self-sign) ───────────────────────────────────
router.post("/:id/ky-khach", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    if (hopDong.trang_thai !== "chua_ky") {
      res.status(400).json({ error: "Bad Request", message: "Hợp đồng đã được ký hoặc không hợp lệ" }); return;
    }
    if (req.user!.vai_tro === "khach") {
      const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
      if (!don || don.id_khach !== req.user!.id_khach) {
        res.status(403).json({ error: "Forbidden" }); return;
      }
    }
    const [updated] = await db.update(HopDong).set({ trang_thai: "da_ky" }).where(eq(HopDong.id_hopdong, id)).returning();
    const tien_coc = hopDong.tien_coc;
    if (tien_coc) {
      const existing = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).limit(1);
      if (existing.length === 0) {
        await db.insert(HoaDon).values({
          id_hopdong: id,
          so_tien: tien_coc,
          loai: "tien_coc",
          loai_thanh_toan: "tien_coc",
          trang_thai: "cho_thanh_toan",
        });
      }
    }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Ky khach error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/gui-otp", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
    if (req.user!.vai_tro === "khach" && don?.id_khach !== req.user!.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setOtp(req.user!.id_taikhoan, otp);
    res.json({ message: "OTP đã được tạo", otp });
  } catch (err) {
    req.log.error({ err }, "Send OTP error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/dat-coc", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { phuong_thuc } = req.body;
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    if (hopDong.trang_thai !== "da_ky") {
      res.status(400).json({ error: "Bad Request", message: "Hợp đồng chưa được ký" }); return;
    }
    let [hoaDonCoc] = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).limit(1);
    if (!hoaDonCoc) {
      const tien_coc = hopDong.tien_coc ?? "0";
      [hoaDonCoc] = await db.insert(HoaDon).values({
        id_hopdong: id,
        so_tien: tien_coc,
        loai: "tien_coc",
        loai_thanh_toan: phuong_thuc || "online",
        trang_thai: "da_thanh_toan",
      }).returning();
    } else {
      [hoaDonCoc] = await db.update(HoaDon)
        .set({ trang_thai: "da_thanh_toan", loai_thanh_toan: phuong_thuc || "online" })
        .where(eq(HoaDon.id_hoadon, hoaDonCoc.id_hoadon))
        .returning();
    }
    await db.update(DonThue).set({ trang_thai: "cho_nhan_xe" }).where(eq(DonThue.id_don, hopDong.id_don));
    res.json({ success: true, id_hopdong: id, so_tien: Number(hoaDonCoc.so_tien) });
  } catch (err) {
    req.log.error({ err }, "Dat coc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/ky", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { otp } = req.body;
  if (!otp) { res.status(400).json({ error: "Bad Request", message: "Cần nhập OTP" }); return; }
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    if (hopDong.trang_thai !== "chua_ky") {
      res.status(400).json({ error: "Bad Request", message: "Hợp đồng đã được ký hoặc không hợp lệ" }); return;
    }
    if (!verifyOtp(req.user!.id_taikhoan, otp)) {
      res.status(400).json({ error: "Bad Request", message: "OTP không đúng hoặc đã hết hạn" }); return;
    }
    const [updated] = await db.update(HopDong).set({ trang_thai: "da_ky" }).where(eq(HopDong.id_hopdong, id)).returning();
    const tien_coc = hopDong.tien_coc;
    if (tien_coc) {
      await db.insert(HoaDon).values({
        id_hopdong: id,
        so_tien: tien_coc,
        loai: "tien_coc",
        loai_thanh_toan: "tien_coc",
        trang_thai: "cho_thanh_toan",
      });
    }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Ky hop dong error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request", message: "Thiếu trạng thái" }); return; }
  const allowed = ["chua_ky", "da_ky", "da_hoan_thanh"];
  if (!allowed.includes(trang_thai)) {
    res.status(400).json({ error: "Bad Request", message: "Trạng thái không hợp lệ" }); return;
  }
  try {
    const [updated] = await db.update(HopDong).set({ trang_thai }).where(eq(HopDong.id_hopdong, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update hop dong status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
