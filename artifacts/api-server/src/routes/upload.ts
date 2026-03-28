import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { db } from "@workspace/db";
import { GiayTo } from "@workspace/db";
import { requireAuth } from "../middlewares/auth.js";
import fs from "fs";

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const router: IRouter = Router();

router.post("/giayto", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Bad Request", message: "Không tìm thấy file" });
    return;
  }

  const { loai_giay_to, id_nguoilai } = req.body;
  if (!loai_giay_to) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu loại giấy tờ" });
    return;
  }

  try {
    const file_anh = `/api/uploads/${req.file.filename}`;
    const [giayto] = await db.insert(GiayTo).values({
      loai_giay_to,
      file_anh,
      id_nguoilai: id_nguoilai ? parseInt(id_nguoilai) : null,
      trang_thai: "cho_duyet",
    }).returning();
    res.json({ ...giayto, file_anh });
  } catch (err) {
    req.log.error({ err }, "Upload error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
