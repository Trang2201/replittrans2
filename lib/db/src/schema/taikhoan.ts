import { pgTable, serial, varchar, text, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";
import { NhanVien } from "./nhanvien";

export const taiKhoanVaiTroEnum = pgEnum("tai_khoan_vai_tro", ["khach", "nhanvien", "admin"]);
export const taiKhoanTrangThaiEnum = pgEnum("tai_khoan_trang_thai", ["active", "inactive"]);

export const TaiKhoan = pgTable("TaiKhoan", {
  id_taikhoan: serial("id_taikhoan").primaryKey(),
  ten_tai_khoan: varchar("ten_tai_khoan", { length: 100 }).notNull().unique(),
  mat_khau: text("mat_khau").notNull(),
  vai_tro: taiKhoanVaiTroEnum("vai_tro").notNull().default("khach"),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach),
  id_nhanvien: integer("id_nhanvien").references(() => NhanVien.id_nhanvien),
  trang_thai: taiKhoanTrangThaiEnum("trang_thai").notNull().default("active"),
});

export const insertTaiKhoanSchema = createInsertSchema(TaiKhoan).omit({ id_taikhoan: true });
export type InsertTaiKhoan = z.infer<typeof insertTaiKhoanSchema>;
export type TaiKhoanType = typeof TaiKhoan.$inferSelect;
