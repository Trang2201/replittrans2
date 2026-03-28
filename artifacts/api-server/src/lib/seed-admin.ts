import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { TaiKhoan } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";

export async function seedAdmin() {
  try {
    const existing = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, "admin")).limit(1);
    if (existing.length > 0) return;

    const mat_khau = await bcrypt.hash("123456", 10);
    await db.insert(TaiKhoan).values({
      ten_tai_khoan: "admin",
      mat_khau,
      vai_tro: "admin",
      trang_thai: "active",
    });
    logger.info("Demo admin account created: admin / 123456");
  } catch (err) {
    logger.error({ err }, "Failed to seed admin account");
  }
}
