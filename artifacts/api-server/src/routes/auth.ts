import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { TaiKhoan, KhachHang, NhanVien } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, generateToken } from "../middlewares/auth.js";
import { setOtp, verifyOtp } from "../lib/otp-store.js";

const router: IRouter = Router();

router.post("/register", async (req, res) => {
  const { ten_tai_khoan, mat_khau, ten, sdt, email, vai_tro = "khach" } = req.body;

  if (!ten_tai_khoan || !mat_khau || !ten) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin bắt buộc" });
    return;
  }

  try {
    const existing = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, ten_tai_khoan)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Bad Request", message: "Tên tài khoản đã tồn tại" });
      return;
    }

    const hashedPassword = await bcrypt.hash(mat_khau, 10);

    let id_khach: number | undefined;
    let id_nhanvien: number | undefined;

    if (vai_tro === "nhanvien") {
      const [nv] = await db.insert(NhanVien).values({ ten, sdt, email }).returning();
      id_nhanvien = nv.id_nhanvien;
    } else {
      const [kh] = await db.insert(KhachHang).values({ ten, sdt, email }).returning();
      id_khach = kh.id_khach;
    }

    const [taikhoan] = await db.insert(TaiKhoan).values({
      ten_tai_khoan,
      mat_khau: hashedPassword,
      vai_tro: vai_tro === "nhanvien" ? "nhanvien" : "khach",
      id_khach,
      id_nhanvien,
      trang_thai: "active",
    }).returning();

    const userPayload = {
      id_taikhoan: taikhoan.id_taikhoan,
      ten_tai_khoan: taikhoan.ten_tai_khoan,
      vai_tro: taikhoan.vai_tro,
      id_khach,
      id_nhanvien,
    };

    const token = generateToken(userPayload);
    res.status(201).json({
      token,
      user: { ...userPayload, ten, sdt, email },
    });
  } catch (err) {
    req.log.error({ err }, "Register error");
    res.status(500).json({ error: "Internal Error", message: "Đăng ký thất bại" });
  }
});

router.post("/login", async (req, res) => {
  const { ten_tai_khoan, mat_khau } = req.body;
  if (!ten_tai_khoan || !mat_khau) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin đăng nhập" });
    return;
  }

  try {
    const [taikhoan] = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, ten_tai_khoan)).limit(1);
    if (!taikhoan) {
      res.status(401).json({ error: "Unauthorized", message: "Tên tài khoản hoặc mật khẩu không đúng" });
      return;
    }

    if (taikhoan.trang_thai === "inactive") {
      res.status(401).json({ error: "Unauthorized", message: "Tài khoản đã bị vô hiệu hóa" });
      return;
    }

    const ok = await bcrypt.compare(mat_khau, taikhoan.mat_khau);
    if (!ok) {
      res.status(401).json({ error: "Unauthorized", message: "Tên tài khoản hoặc mật khẩu không đúng" });
      return;
    }

    let ten = "";
    let sdt = "";
    let email: string | null = null;

    if (taikhoan.id_nhanvien) {
      const [nv] = await db.select().from(NhanVien).where(eq(NhanVien.id_nhanvien, taikhoan.id_nhanvien)).limit(1);
      if (nv) { ten = nv.ten; sdt = nv.sdt || ""; email = nv.email || null; }
    } else if (taikhoan.id_khach) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, taikhoan.id_khach)).limit(1);
      if (kh) { ten = kh.ten; sdt = kh.sdt || ""; email = kh.email || null; }
    } else {
      ten = taikhoan.ten_tai_khoan;
    }

    const userPayload = {
      id_taikhoan: taikhoan.id_taikhoan,
      ten_tai_khoan: taikhoan.ten_tai_khoan,
      vai_tro: taikhoan.vai_tro,
      id_khach: taikhoan.id_khach || undefined,
      id_nhanvien: taikhoan.id_nhanvien || undefined,
    };
    const token = generateToken(userPayload);
    res.json({ token, user: { ...userPayload, ten, sdt, email } });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal Error", message: "Đăng nhập thất bại" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const user = req.user!;
  try {
    let ten = "";
    let sdt = "";
    let email: string | null = null;

    if (user.id_nhanvien) {
      const [nv] = await db.select().from(NhanVien).where(eq(NhanVien.id_nhanvien, user.id_nhanvien)).limit(1);
      if (nv) { ten = nv.ten; sdt = nv.sdt || ""; email = nv.email || null; }
    } else if (user.id_khach) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, user.id_khach)).limit(1);
      if (kh) { ten = kh.ten; sdt = kh.sdt || ""; email = kh.email || null; }
    } else {
      ten = user.ten_tai_khoan;
    }

    res.json({ ...user, ten, sdt, email });
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/otp/send", requireAuth, async (req, res) => {
  const { sdt } = req.body;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  setOtp(req.user!.id_taikhoan, otp);
  req.log.info({ otp, sdt }, "OTP sent (development mode - check logs)");
  res.json({ message: `OTP đã được gửi. (Dev mode: ${otp})` });
});

router.post("/otp/verify", requireAuth, async (req, res) => {
  const { otp } = req.body;
  if (!verifyOtp(req.user!.id_taikhoan, otp)) {
    res.status(400).json({ error: "Bad Request", message: "OTP không đúng hoặc đã hết hạn" });
    return;
  }
  res.json({ message: "Xác thực OTP thành công" });
});

export default router;
