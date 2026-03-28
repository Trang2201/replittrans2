import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  DonThue, ChiTietDonThue, HopDong, HoaDon, KhachHang, Xe, NguoiLai, GiayTo,
  GioHang, ChiTietGioHang, LichSuDonThue
} from "@workspace/db";
import { eq, and, desc, sql, or, ilike, gte, lte, inArray, lt, gt, notInArray } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

async function logHistory(id_don: number, hanh_dong: string, noi_dung: string, nguoi: string) {
  try {
    await db.insert(LichSuDonThue).values({ id_don, hanh_dong, noi_dung, nguoi_thuc_hien: nguoi });
  } catch {}
}

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { trang_thai, page = "1", limit = "10", search, tu_ngay, den_ngay } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (user.vai_tro === "khach" && user.id_khach) {
      conditions.push(eq(DonThue.id_khach, user.id_khach));
    }
    if (trang_thai) conditions.push(eq(DonThue.trang_thai, trang_thai as any));
    if (tu_ngay) conditions.push(gte(DonThue.ngay_dat, new Date(tu_ngay)));
    if (den_ngay) {
      const end = new Date(den_ngay);
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(DonThue.ngay_dat, end));
    }
    if (search) {
      const maDonMatch = search.match(/^DH(\d+)$/i);
      if (maDonMatch) {
        conditions.push(eq(DonThue.id_don, parseInt(maDonMatch[1])));
      } else {
        conditions.push(
          sql`EXISTS (SELECT 1 FROM "KhachHang" k WHERE k.id_khach = ${DonThue.id_khach} AND k.sdt ILIKE ${`%${search}%`})`
        );
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const all = await db
      .select({
        id_don: DonThue.id_don,
        id_khach: DonThue.id_khach,
        ngay_dat: DonThue.ngay_dat,
        han_ky_hop_dong: DonThue.han_ky_hop_dong,
        tong_tien_du_kien: DonThue.tong_tien_du_kien,
        tien_coc: DonThue.tien_coc,
        trang_thai: DonThue.trang_thai,
        ten_khach: KhachHang.ten,
        sdt: KhachHang.sdt,
      })
      .from(DonThue)
      .leftJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(whereClause)
      .orderBy(desc(DonThue.ngay_dat))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(DonThue)
      .leftJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const ids = all.map(d => d.id_don);
    let xeMap: Record<number, string> = {};
    if (ids.length > 0) {
      const ctRows = await db
        .select({ id_don: ChiTietDonThue.id_don, ten_xe: Xe.ten_xe })
        .from(ChiTietDonThue)
        .leftJoin(Xe, eq(ChiTietDonThue.id_xe, Xe.id_xe))
        .where(inArray(ChiTietDonThue.id_don, ids));
      for (const r of ctRows) {
        if (!xeMap[r.id_don]) xeMap[r.id_don] = r.ten_xe || "";
      }
    }

    res.json({
      data: all.map(d => ({
        ...d,
        ten_xe: xeMap[d.id_don] || null,
        tong_tien_du_kien: Number(d.tong_tien_du_kien),
        tien_coc: d.tien_coc ? Number(d.tien_coc) : 1000000,
      })),
      total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum)
    });
  } catch (err) {
    req.log.error({ err }, "List don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/admin", requireStaff, async (req, res) => {
  const user = req.user!;
  const { id_khach, ngay_thue, ngay_tra, tong_tien, tien_coc: tien_coc_input, chi_tiet } = req.body;

  if (!id_khach) { res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin khách hàng" }); return; }
  if (!ngay_thue || !ngay_tra) { res.status(400).json({ error: "Bad Request", message: "Thiếu ngày thuê hoặc ngày trả" }); return; }
  if (!Array.isArray(chi_tiet) || chi_tiet.length === 0) { res.status(400).json({ error: "Bad Request", message: "Phải chọn ít nhất 1 xe" }); return; }

  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê hoặc ngày trả không hợp lệ" }); return;
  }
  if (startDT >= endDT) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê phải trước ngày trả" }); return;
  }

  const idKhach = parseInt(id_khach);
  if (isNaN(idKhach) || idKhach <= 0) { res.status(400).json({ error: "Bad Request", message: "id_khach không hợp lệ" }); return; }

  try {
    // ── Server-side overlap check (before transaction) ─────────────────
    const vehicleIds = chi_tiet.map((ct: { id_xe: unknown }) => parseInt(String(ct.id_xe))).filter((id: number) => !isNaN(id));
    const cancelledStatuses = ["huy", "hoan_tat"];
    for (const idXe of vehicleIds) {
      const conflicts = await db
        .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
        .from(ChiTietDonThue)
        .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .where(and(
          eq(ChiTietDonThue.id_xe, idXe),
          notInArray(DonThue.trang_thai, cancelledStatuses),
          lt(ChiTietDonThue.ngay_thue, endDT),
          gt(ChiTietDonThue.ngay_tra, startDT),
        ));
      if (conflicts.length > 0) {
        res.status(409).json({
          error: "Conflict",
          message: `Xe #${idXe} đã được đặt trong thời gian này. Vui lòng chọn thời gian khác.`,
        });
        return;
      }
    }
    // ──────────────────────────────────────────────────────────────────

    const donthue = await db.transaction(async (tx) => {
      const [don] = await tx.insert(DonThue).values({
        id_khach: idKhach,
        han_ky_hop_dong: endDT.toISOString().slice(0, 10),
        tong_tien_du_kien: String(tong_tien || 0),
        tien_coc: String(tien_coc_input || 1000000),
      }).returning();

      if (!don?.id_don) throw new Error("Không thể tạo đơn thuê");

      for (const ct of chi_tiet) {
        const idXe = parseInt(ct.id_xe);
        if (isNaN(idXe) || idXe <= 0) throw new Error(`id_xe không hợp lệ: ${ct.id_xe}`);

        await tx.insert(ChiTietDonThue).values({
          id_don: don.id_don,
          id_xe: idXe,
          gia_thue: String(ct.gia_thue || 0),
          ngay_thue: startDT,
          ngay_tra: endDT,
          noi_nhan_xe: ct.noi_nhan_xe || "",
          noi_tra_xe: ct.noi_tra_xe || "",
        });

        await tx.update(Xe).set({ trang_thai: "da_dat" }).where(eq(Xe.id_xe, idXe));

        if (ct.ten_nguoi_lai) {
          const [nl] = await tx.insert(NguoiLai).values({
            id_khach: idKhach,
            ten: ct.ten_nguoi_lai,
          }).returning();

          if (Array.isArray(ct.giay_to)) {
            for (const gt of ct.giay_to) {
              if (gt.url) {
                await tx.insert(GiayTo).values({
                  id_nguoilai: nl.id_nguoilai,
                  loai_giay_to: gt.loai || "khac",
                  file_anh: gt.url,
                  trang_thai: "cho_duyet",
                });
              }
            }
          }
        }
      }

      return don;
    });

    const ten = user.ten_nhanvien || user.ten_khach || `Staff#${user.id_taikhoan}`;
    await logHistory(donthue.id_don, "tao_don", `Đơn thuê được tạo bởi ${ten}`, ten);

    res.status(201).json({ ...donthue, tong_tien_du_kien: Number(donthue.tong_tien_du_kien), tien_coc: Number(donthue.tien_coc) });
  } catch (err: any) {
    req.log.error({ err }, "Admin create don thue error");
    res.status(500).json({ error: "Internal Error", message: err?.message || "Lỗi tạo đơn" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden", message: "Chỉ khách hàng mới có thể đặt xe" }); return; }

  const { ngay_thue, ngay_tra_du_kien, ghi_chu, chi_tiet } = req.body;
  if (!ngay_thue || !ngay_tra_du_kien || !chi_tiet || !Array.isArray(chi_tiet) || chi_tiet.length === 0) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin đặt xe" });
    return;
  }

  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra_du_kien);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê hoặc ngày trả không hợp lệ" });
    return;
  }
  if (startDT >= endDT) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê phải trước ngày trả" });
    return;
  }

  for (const ct of chi_tiet) {
    const ctStart = ct.ngay_thue ? new Date(ct.ngay_thue) : startDT;
    const ctEnd = ct.ngay_tra ? new Date(ct.ngay_tra) : endDT;
    if (ctStart >= ctEnd) {
      res.status(400).json({ error: "Bad Request", message: "Thời gian thuê mỗi xe phải có ngày bắt đầu trước ngày kết thúc" });
      return;
    }
  }

  try {
    const tong_tien = chi_tiet.reduce((sum: number, ct: { gia_thue: number }) => sum + Number(ct.gia_thue), 0);
    const tien_coc = 1000000;

    const [donthue] = await db.insert(DonThue).values({
      id_khach: user.id_khach,
      han_ky_hop_dong: ngay_tra_du_kien,
      tong_tien_du_kien: tong_tien.toString(),
      tien_coc: tien_coc.toString(),
    }).returning();

    for (const ct of chi_tiet) {
      const ctStart = ct.ngay_thue ? new Date(ct.ngay_thue) : startDT;
      const ctEnd = ct.ngay_tra ? new Date(ct.ngay_tra) : endDT;
      await db.insert(ChiTietDonThue).values({
        id_don: donthue.id_don,
        id_xe: ct.id_xe,
        id_nguoilai: ct.id_nguoilai,
        gia_thue: ct.gia_thue?.toString(),
        ngay_thue: ctStart,
        ngay_tra: ctEnd,
        noi_nhan_xe: ct.noi_nhan_xe,
        noi_tra_xe: ct.noi_tra_xe,
      });
      await db.update(Xe).set({ trang_thai: "da_dat" }).where(eq(Xe.id_xe, ct.id_xe));
      const [cart] = await db.select().from(GioHang).where(eq(GioHang.id_khach, user.id_khach!)).limit(1);
      if (cart) {
        await db.delete(ChiTietGioHang).where(
          and(eq(ChiTietGioHang.id_giohang, cart.id_giohang), eq(ChiTietGioHang.id_xe, ct.id_xe))
        );
      }
    }

    const ten = user.ten_khach || `KH#${user.id_khach}`;
    await logHistory(donthue.id_don, "tao_don", `Khách hàng ${ten} đặt xe thành công`, ten);

    res.status(201).json({ ...donthue, tong_tien_du_kien: Number(donthue.tong_tien_du_kien), tien_coc: Number(donthue.tien_coc) });
  } catch (err) {
    req.log.error({ err }, "Create don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/lich-su", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  try {
    const [donthue] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!donthue) { res.status(404).json({ error: "Not Found" }); return; }
    if (user.vai_tro === "khach" && donthue.id_khach !== user.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const history = await db.select().from(LichSuDonThue).where(eq(LichSuDonThue.id_don, id)).orderBy(desc(LichSuDonThue.thoi_gian));
    res.json({ data: history });
  } catch (err) {
    req.log.error({ err }, "Get lich su error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/lich-su", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  const { hanh_dong, noi_dung } = req.body;
  if (!hanh_dong) { res.status(400).json({ error: "Bad Request" }); return; }
  const ten = user.ten_nhanvien || user.ten_khach || `User#${user.id_taikhoan}`;
  try {
    const [row] = await db.insert(LichSuDonThue).values({ id_don: id, hanh_dong, noi_dung, nguoi_thuc_hien: ten }).returning();
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;

  try {
    const [donthue] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!donthue) { res.status(404).json({ error: "Not Found" }); return; }

    if (user.vai_tro === "khach" && donthue.id_khach !== user.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
    const hopDong = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
    const khachHang = donthue.id_khach ? await db.select().from(KhachHang).where(eq(KhachHang.id_khach, donthue.id_khach)).limit(1) : [];

    const chiTietWithXe = await Promise.all(chiTiet.map(async (ct) => {
      const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, ct.id_xe)).limit(1);
      const nguoiLai = ct.id_nguoilai ? await db.select().from(NguoiLai).where(eq(NguoiLai.id_nguoilai, ct.id_nguoilai)).limit(1) : [];
      return { ...ct, xe: xe ? { ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: [] } : null, nguoi_lai: nguoiLai[0] || null };
    }));

    const hoaDon = hopDong[0] ? await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, hopDong[0].id_hopdong)) : [];

    res.json({
      ...donthue,
      tong_tien_du_kien: Number(donthue.tong_tien_du_kien),
      tien_coc: donthue.tien_coc ? Number(donthue.tien_coc) : 1000000,
      chi_tiet: chiTietWithXe,
      hop_dong: hopDong[0] || null,
      hoa_don: hoaDon.map(h => ({ ...h, so_tien: Number(h.so_tien) })),
      khach_hang: khachHang[0] || null,
    });
  } catch (err) {
    req.log.error({ err }, "Get don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }

  const user = req.user!;
  const ten = user.ten_nhanvien || `Staff#${user.id_taikhoan}`;

  try {
    const [existing] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }

    const updateData: Record<string, unknown> = { trang_thai };

    const STATUS_LABELS: Record<string, string> = {
      cho_xac_nhan: "Chờ xác nhận", da_xac_nhan: "Đã xác nhận",
      cho_ky_hop_dong: "Chờ ký HĐ", cho_nhan_xe: "Chờ nhận xe",
      dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", huy: "Đã hủy",
    };

    if (trang_thai === "da_xac_nhan") {
      const hopDongExists = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
      if (hopDongExists.length === 0) {
        const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
        const [chiTiet] = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id)).limit(1);

        if (!don?.id_khach || !chiTiet) {
          res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin khách hàng hoặc chi tiết đơn để tạo hợp đồng" });
          return;
        }

        await db.insert(HopDong).values({
          id_don: id,
          id_khach: don.id_khach,
          id_xe: chiTiet.id_xe ?? null,
          ngay_thue: chiTiet.ngay_thue ?? null,
          ngay_tra: chiTiet.ngay_tra ?? null,
          tong_tien_du_kien: don.tong_tien_du_kien ?? null,
          tien_coc: don.tien_coc ?? null,
        });
      }
      updateData.trang_thai = "cho_ky_hop_dong";
    }

    if (trang_thai === "dang_thue") {
      const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
      for (const ct of chiTiet) {
        await db.update(Xe).set({ trang_thai: "dang_su_dung" }).where(eq(Xe.id_xe, ct.id_xe));
      }
    }

    if (trang_thai === "hoan_tat") {
      const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
      for (const ct of chiTiet) {
        await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
      }
      const hopDong = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
      if (hopDong[0]) {
        await db.update(HopDong).set({ trang_thai: "da_hoan_thanh" }).where(eq(HopDong.id_hopdong, hopDong[0].id_hopdong));
      }
    }

    if (trang_thai === "huy") {
      const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
      for (const ct of chiTiet) {
        await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
      }
    }

    const [updated] = await db.update(DonThue).set(updateData).where(eq(DonThue.id_don, id)).returning();

    const finalStatus = String(updateData.trang_thai);
    await logHistory(id, "cap_nhat_trang_thai",
      `${ten} cập nhật trạng thái: ${STATUS_LABELS[existing.trang_thai] || existing.trang_thai} → ${STATUS_LABELS[finalStatus] || finalStatus}`,
      ten
    );

    res.json({ ...updated, tong_tien_du_kien: Number(updated.tong_tien_du_kien) });
  } catch (err) {
    req.log.error({ err }, "Update don thue status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/huy", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;

  try {
    const [existing] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }
    if (user.vai_tro === "khach" && existing.id_khach !== user.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    if (!["cho_xac_nhan", "da_xac_nhan", "cho_ky_hop_dong"].includes(existing.trang_thai)) {
      res.status(400).json({ error: "Bad Request", message: "Không thể hủy đơn ở trạng thái này" }); return;
    }

    const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
    for (const ct of chiTiet) {
      await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
    }

    await db.update(DonThue).set({ trang_thai: "huy" }).where(eq(DonThue.id_don, id));

    const ten = user.ten_khach || user.ten_nhanvien || `User#${user.id_taikhoan}`;
    await logHistory(id, "huy_don", `Đơn bị hủy bởi ${ten}`, ten);

    res.json({ message: "Đã hủy đơn thuê thành công" });
  } catch (err) {
    req.log.error({ err }, "Cancel don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
