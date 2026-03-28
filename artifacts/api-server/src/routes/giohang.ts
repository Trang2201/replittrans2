import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { GioHang, ChiTietGioHang, Xe, HinhAnhXe } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router: IRouter = Router();

async function getOrCreateCart(id_khach: number) {
  let [cart] = await db.select().from(GioHang).where(eq(GioHang.id_khach, id_khach)).limit(1);
  if (!cart) {
    [cart] = await db.insert(GioHang).values({ id_khach }).returning();
  }
  return cart;
}

async function buildCartResponse(cart: typeof GioHang.$inferSelect) {
  const items = await db.select().from(ChiTietGioHang).where(eq(ChiTietGioHang.id_giohang, cart.id_giohang));
  const withXe = await Promise.all(items.map(async (item) => {
    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, item.id_xe)).limit(1);
    if (!xe) return { ...item, xe: null };
    const images = await db.select().from(HinhAnhXe).where(eq(HinhAnhXe.id_xe, xe.id_xe)).orderBy(HinhAnhXe.thu_tu).limit(3);
    return {
      ...item,
      xe: {
        ...xe,
        gia_thue: Number(xe.gia_thue),
        hinh_anh: images.map(i => i.url),
        anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null,
      },
    };
  }));
  return { ...cart, chi_tiet: withXe };
}

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const cart = await getOrCreateCart(user.id_khach);
    res.json(await buildCartResponse(cart));
  } catch (err) {
    req.log.error({ err }, "Get gio hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/them", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  const { id_xe, ngay_thue, ngay_tra } = req.body;
  if (!id_xe) { res.status(400).json({ error: "Bad Request: id_xe required" }); return; }
  try {
    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, id_xe)).limit(1);
    if (!xe) { res.status(404).json({ error: "Xe not found" }); return; }
    const cart = await getOrCreateCart(user.id_khach);
    await db.insert(ChiTietGioHang).values({
      id_giohang: cart.id_giohang,
      id_xe,
      ngay_thue: ngay_thue || null,
      ngay_tra: ngay_tra || null,
    });
    res.json(await buildCartResponse(cart));
  } catch (err) {
    req.log.error({ err }, "Add to cart error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/sua/:id_ctgiohang", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id_ctgiohang);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { ngay_thue, ngay_tra } = req.body;
  try {
    const [item] = await db.update(ChiTietGioHang)
      .set({ ngay_thue: ngay_thue || null, ngay_tra: ngay_tra || null })
      .where(eq(ChiTietGioHang.id_ctgiohang, id))
      .returning();
    if (!item) { res.status(404).json({ error: "Item not found" }); return; }
    res.json(item);
  } catch (err) {
    req.log.error({ err }, "Update cart item error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/xoa/:id_ctgiohang", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id_ctgiohang);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await db.delete(ChiTietGioHang).where(eq(ChiTietGioHang.id_ctgiohang, id));
    res.json({ message: "Đã xóa khỏi giỏ hàng" });
  } catch (err) {
    req.log.error({ err }, "Remove from cart error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/xoa-xe/:id_xe", requireAuth, async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  if (isNaN(id_xe)) { res.status(400).json({ error: "Invalid id_xe" }); return; }
  try {
    const cart = await getOrCreateCart(user.id_khach);
    await db.delete(ChiTietGioHang).where(
      and(eq(ChiTietGioHang.id_giohang, cart.id_giohang), eq(ChiTietGioHang.id_xe, id_xe))
    );
    res.json({ message: "Đã xóa xe khỏi giỏ hàng" });
  } catch (err) {
    req.log.error({ err }, "Remove xe from cart error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
