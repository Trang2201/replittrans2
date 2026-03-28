import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { BaoTri, Xe } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { trang_thai } = req.query as Record<string, string>;
  try {
    const whereClause = trang_thai ? eq(BaoTri.trang_thai, trang_thai as any) : undefined;
    const all = await db.select().from(BaoTri).where(whereClause).orderBy(desc(BaoTri.id_baotri));
    const withXe = await Promise.all(all.map(async (b) => {
      const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, b.id_xe)).limit(1);
      return { ...b, ten_xe: xe?.ten_xe || null, bien_so: xe?.bien_so || null };
    }));
    res.json({ data: withXe, total: withXe.length });
  } catch (err) {
    req.log.error({ err }, "List bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_xe, mo_ta, ngay_bat_dau, loai_bao_tri } = req.body;
  if (!id_xe || !mo_ta) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [baotri] = await db.insert(BaoTri).values({
      id_xe,
      mo_ta,
      ngay_bat_dau: ngay_bat_dau || new Date().toISOString().split("T")[0],
      loai_bao_tri: loai_bao_tri || "dinh_ky",
    }).returning();
    await db.update(Xe).set({ trang_thai: "dang_bao_tri" }).where(eq(Xe.id_xe, id_xe));
    res.status(201).json(baotri);
  } catch (err) {
    req.log.error({ err }, "Create bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;

  try {
    const [existing] = await db.select().from(BaoTri).where(eq(BaoTri.id_baotri, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }

    const updateData: Record<string, unknown> = {};
    if (trang_thai) updateData.trang_thai = trang_thai;

    const [updated] = await db.update(BaoTri).set(updateData).where(eq(BaoTri.id_baotri, id)).returning();

    if (trang_thai === "hoan_thanh" || trang_thai === "huy") {
      await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, existing.id_xe));
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
