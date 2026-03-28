import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";
import { DonThue } from "./donthue";
import { NhanVien } from "./nhanvien";

export const DanhGia = pgTable("DanhGia", {
  id_danhgia: serial("id_danhgia").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach).notNull(),
  id_don: integer("id_don").references(() => DonThue.id_don).notNull(),
  so_sao: integer("so_sao").notNull(),
  noi_dung: text("noi_dung"),
  hinh_anh: text("hinh_anh"),
  thoi_gian_tao: timestamp("thoi_gian_tao").defaultNow(),
  phan_hoi: text("phan_hoi"),
  id_nhanvien: integer("id_nhanvien").references(() => NhanVien.id_nhanvien),
  thoi_gian_phan_hoi: timestamp("thoi_gian_phan_hoi"),
});

export const insertDanhGiaSchema = createInsertSchema(DanhGia).omit({ id_danhgia: true, thoi_gian_tao: true });
export type InsertDanhGia = z.infer<typeof insertDanhGiaSchema>;
export type DanhGiaType = typeof DanhGia.$inferSelect;
