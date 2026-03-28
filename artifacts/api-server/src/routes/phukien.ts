import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { PhuKien, Xe } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/public/:id_xe", async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  try {
    const items = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, id_xe));
    res.json({ data: items });
  } catch (err) {
    req.log.error({ err }, "List phukien public error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/", requireStaff, async (req, res) => {
  const { id_xe } = req.query as Record<string, string>;
  try {
    const conditions: any[] = [];
    if (id_xe) conditions.push(eq(PhuKien.id_xe, parseInt(id_xe)));
    const all = conditions.length
      ? await db.select().from(PhuKien).where(conditions[0])
      : await db.select().from(PhuKien);
    const total = all.length;
    res.json({ data: all, total });
  } catch (err) {
    req.log.error({ err }, "List phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/by-xe/:id_xe", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  try {
    const items = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, id_xe));
    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, id_xe)).limit(1);
    res.json({ xe: xe || null, phu_kien: items });
  } catch (err) {
    req.log.error({ err }, "List phukien by xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_xe, ten_phu_kien, trang_thai, tinh_trang } = req.body;
  if (!id_xe || !ten_phu_kien) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu id_xe hoặc ten_phu_kien" });
    return;
  }
  try {
    const [pk] = await db.insert(PhuKien).values({ id_xe: parseInt(id_xe), ten_phu_kien, trang_thai, tinh_trang }).returning();
    res.status(201).json(pk);
  } catch (err) {
    req.log.error({ err }, "Create phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { ten_phu_kien, trang_thai, tinh_trang } = req.body;
  try {
    const [pk] = await db.update(PhuKien).set({ ten_phu_kien, trang_thai, tinh_trang }).where(eq(PhuKien.id_phukien, id)).returning();
    if (!pk) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(pk);
  } catch (err) {
    req.log.error({ err }, "Update phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(PhuKien).where(eq(PhuKien.id_phukien, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
