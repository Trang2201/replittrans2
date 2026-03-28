import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { Xe, HinhAnhXe, PhuKien, ChiTietDonThue, DanhGia, DonThue, HopDong, BaoTri, KhachHang } from "@workspace/db";
import { eq, and, gte, lte, ilike, or, sql, lt, gt, notInArray, inArray } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const { trang_thai, gia_thue_min, gia_thue_max, hang_xe, search, page = "1", limit = "12" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions = [eq(Xe.hien_thi, true)];
    if (trang_thai) conditions.push(eq(Xe.trang_thai, trang_thai as "san_sang" | "da_dat" | "dang_su_dung" | "dang_bao_tri" | "ngung_hoat_dong"));
    if (hang_xe) conditions.push(ilike(Xe.hang_xe, `%${hang_xe}%`));
    if (gia_thue_min) conditions.push(gte(Xe.gia_thue, gia_thue_min));
    if (gia_thue_max) conditions.push(lte(Xe.gia_thue, gia_thue_max));
    if (search) conditions.push(or(ilike(Xe.ten_xe, `%${search}%`), ilike(Xe.hang_xe, `%${search}%`), ilike(Xe.bien_so, `%${search}%`))!);

    const whereClause = and(...conditions);
    const allXe = await db.select().from(Xe).where(whereClause).limit(limitNum).offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const xeWithImages = await Promise.all(allXe.map(async (xe) => {
      const images = await db.select().from(HinhAnhXe).where(eq(HinhAnhXe.id_xe, xe.id_xe));
      const soLuotThue = await db.select({ count: sql<number>`count(*)` }).from(ChiTietDonThue).where(eq(ChiTietDonThue.id_xe, xe.id_xe));
      const avgDanhGia = await db.select({ avg: sql<number>`avg(${DanhGia.so_sao})` })
        .from(DanhGia)
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DanhGia.id_don))
        .where(eq(ChiTietDonThue.id_xe, xe.id_xe));

      return {
        ...xe,
        gia_thue: Number(xe.gia_thue),
        hinh_anh: images.map(i => i.url),
        anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null,
        danh_gia_avg: avgDanhGia[0]?.avg ? Math.round(Number(avgDanhGia[0].avg) * 10) / 10 : null,
        so_luot_thue: Number(soLuotThue[0]?.count || 0),
      };
    }));

    res.json({ data: xeWithImages, total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/all", requireStaff, async (req, res) => {
  const { trang_thai, search, page = "1", limit = "12" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(Xe.trang_thai, trang_thai as "san_sang" | "da_dat" | "dang_su_dung" | "dang_bao_tri" | "ngung_hoat_dong"));
    if (search) conditions.push(or(ilike(Xe.ten_xe, `%${search}%`), ilike(Xe.hang_xe, `%${search}%`), ilike(Xe.bien_so, `%${search}%`))!);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const allXe = await db.select().from(Xe).where(whereClause).limit(limitNum).offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const xeWithImages = await Promise.all(allXe.map(async (xe) => {
      const images = await db.select().from(HinhAnhXe).where(eq(HinhAnhXe.id_xe, xe.id_xe));
      return { ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: images.map(i => i.url), anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null };
    }));

    res.json({ data: xeWithImages, total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List all xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/booked", async (req, res) => {
  const { ngay_thue, ngay_tra } = req.query as Record<string, string>;
  if (!ngay_thue || !ngay_tra) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu ngày thuê hoặc ngày trả" }); return;
  }
  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày không hợp lệ" }); return;
  }
  try {
    const cancelledStatuses: string[] = ["huy", "hoan_tat"];
    const conflicts = await db
      .select({ id_xe: ChiTietDonThue.id_xe })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(
        and(
          notInArray(DonThue.trang_thai, cancelledStatuses),
          lt(ChiTietDonThue.ngay_thue, endDT),
          gt(ChiTietDonThue.ngay_tra, startDT),
        )
      );
    const booked_ids = [...new Set(conflicts.map(c => c.id_xe))];
    res.json({ booked_ids });
  } catch (err) {
    req.log.error({ err }, "Check booked xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/booked-ranges", async (req, res) => {
  const { vehicleIds } = req.query as Record<string, string>;
  if (!vehicleIds) { res.json({ ranges: [] }); return; }
  const ids = String(vehicleIds).split(",").map(id => parseInt(id.trim())).filter(id => !isNaN(id) && id > 0);
  if (ids.length === 0) { res.json({ ranges: [] }); return; }
  try {
    const cancelledStatuses = ["huy", "hoan_tat"];
    const ranges = await db
      .select({
        id_xe: ChiTietDonThue.id_xe,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
        id_don: ChiTietDonThue.id_don,
      })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        inArray(ChiTietDonThue.id_xe, ids),
        notInArray(DonThue.trang_thai, cancelledStatuses),
      ))
      .orderBy(ChiTietDonThue.ngay_thue);
    res.json({ ranges });
  } catch (err) {
    req.log.error({ err }, "Booked ranges error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/availability", async (req, res) => {
  const id = parseInt(req.params.id);
  const { ngay_thue, ngay_tra } = req.query as Record<string, string>;
  if (!ngay_thue || !ngay_tra) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu ngày thuê hoặc ngày trả" }); return;
  }
  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày không hợp lệ" }); return;
  }
  try {
    const cancelledStatuses: string[] = ["huy", "hoan_tat"];
    const conflicts = await db
      .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(
        and(
          eq(ChiTietDonThue.id_xe, id),
          notInArray(DonThue.trang_thai, cancelledStatuses),
          lt(ChiTietDonThue.ngay_thue, endDT),
          gt(ChiTietDonThue.ngay_tra, startDT),
        )
      );
    res.json({ available: conflicts.length === 0, conflicts: conflicts.length });
  } catch (err) {
    req.log.error({ err }, "Check xe availability error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, id)).limit(1);
    if (!xe) { res.status(404).json({ error: "Not Found", message: "Xe không tồn tại" }); return; }

    const images = await db.select().from(HinhAnhXe).where(eq(HinhAnhXe.id_xe, id));
    const phuKien = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, id));

    res.json({
      ...xe,
      gia_thue: Number(xe.gia_thue),
      hinh_anh: images.map(i => i.url),
      anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null,
      phu_kien: phuKien,
    });
  } catch (err) {
    req.log.error({ err }, "Get xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/calendar", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const bookings = await db
      .select({
        id: ChiTietDonThue.id_ctdonthue,
        id_don: ChiTietDonThue.id_don,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
        trang_thai: DonThue.trang_thai,
        ten_khach: KhachHang.ten_khach,
        sdt_khach: KhachHang.so_dien_thoai,
      })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .innerJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(and(eq(ChiTietDonThue.id_xe, id), notInArray(DonThue.trang_thai, ["huy"])));

    const contracts = await db
      .select({
        id: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        ngay_thue: HopDong.ngay_thue,
        ngay_tra: HopDong.ngay_tra,
        trang_thai: HopDong.trang_thai,
      })
      .from(HopDong)
      .where(and(eq(HopDong.id_xe, id), notInArray(HopDong.trang_thai, ["da_hoan_thanh"] as any)));

    const maintenance = await db
      .select()
      .from(BaoTri)
      .where(and(eq(BaoTri.id_xe, id), notInArray(BaoTri.trang_thai, ["huy"])));

    res.json({
      bookings: bookings.map(b => ({
        ...b,
        ma_don: `DH${String(b.id_don).padStart(5, "0")}`,
        loai: "dat_xe",
      })),
      contracts: contracts.map(c => ({
        ...c,
        ma_don: `HD${String(c.id).padStart(5, "0")}`,
        loai: "hop_dong",
      })),
      maintenance: maintenance.map(m => ({ ...m, loai: "bao_tri" })),
    });
  } catch (err) {
    req.log.error({ err }, "Get xe calendar error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { bien_so, hang_xe, ten_xe, loai_xe, gia_thue, mo_ta, giay_to_xe, mau_xe, nam_san_xuat } = req.body;
  if (!bien_so || !hang_xe || !ten_xe || !gia_thue) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin bắt buộc" });
    return;
  }
  try {
    const [xe] = await db.insert(Xe).values({
      bien_so, hang_xe, ten_xe, loai_xe,
      gia_thue: gia_thue.toString(),
      mo_ta, giay_to_xe,
      mau_xe: mau_xe || null,
      nam_san_xuat: nam_san_xuat ? parseInt(nam_san_xuat) : null,
    }).returning();
    res.status(201).json({ ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: [] });
  } catch (err) {
    req.log.error({ err }, "Create xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { hang_xe, ten_xe, loai_xe, gia_thue, trang_thai, mo_ta, hien_thi, giay_to_xe, mau_xe, nam_san_xuat } = req.body;
  try {
    const updateData: Record<string, unknown> = {};
    if (hang_xe !== undefined) updateData.hang_xe = hang_xe;
    if (ten_xe !== undefined) updateData.ten_xe = ten_xe;
    if (loai_xe !== undefined) updateData.loai_xe = loai_xe;
    if (gia_thue !== undefined) updateData.gia_thue = gia_thue.toString();
    if (trang_thai !== undefined) updateData.trang_thai = trang_thai;
    if (mo_ta !== undefined) updateData.mo_ta = mo_ta;
    if (hien_thi !== undefined) updateData.hien_thi = hien_thi;
    if (giay_to_xe !== undefined) updateData.giay_to_xe = giay_to_xe;
    if (mau_xe !== undefined) updateData.mau_xe = mau_xe;
    if (nam_san_xuat !== undefined) updateData.nam_san_xuat = nam_san_xuat ? parseInt(nam_san_xuat) : null;

    const [xe] = await db.update(Xe).set(updateData).where(eq(Xe.id_xe, id)).returning();
    if (!xe) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: [] });
  } catch (err) {
    req.log.error({ err }, "Update xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.update(Xe).set({ trang_thai: "ngung_hoat_dong", hien_thi: false }).where(eq(Xe.id_xe, id));
    res.json({ message: "Đã ngừng hoạt động xe" });
  } catch (err) {
    req.log.error({ err }, "Delete xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/hinhanh", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id);
  const { url, thu_tu, la_anh_chinh } = req.body;
  if (!url) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    if (la_anh_chinh) {
      await db.update(HinhAnhXe).set({ la_anh_chinh: false }).where(eq(HinhAnhXe.id_xe, id_xe));
    }
    const [anh] = await db.insert(HinhAnhXe).values({ id_xe, url, thu_tu: thu_tu || 0, la_anh_chinh: !!la_anh_chinh }).returning();
    res.status(201).json(anh);
  } catch (err) {
    req.log.error({ err }, "Add hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id_xe/hinhanh/:id_anh", requireStaff, async (req, res) => {
  const id_anh = parseInt(req.params.id_anh);
  try {
    await db.delete(HinhAnhXe).where(eq(HinhAnhXe.id_anh, id_anh));
    res.json({ message: "Đã xóa hình ảnh" });
  } catch (err) {
    req.log.error({ err }, "Delete hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id_xe/hinhanh/:id_anh/anh-chinh", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  const id_anh = parseInt(req.params.id_anh);
  try {
    await db.update(HinhAnhXe).set({ la_anh_chinh: false }).where(eq(HinhAnhXe.id_xe, id_xe));
    const [anh] = await db.update(HinhAnhXe).set({ la_anh_chinh: true }).where(eq(HinhAnhXe.id_anh, id_anh)).returning();
    if (!anh) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(anh);
  } catch (err) {
    req.log.error({ err }, "Set anh chinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/hinhanh", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id);
  try {
    const images = await db.select().from(HinhAnhXe).where(eq(HinhAnhXe.id_xe, id_xe)).orderBy(HinhAnhXe.thu_tu);
    res.json({ data: images });
  } catch (err) {
    req.log.error({ err }, "Get hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
