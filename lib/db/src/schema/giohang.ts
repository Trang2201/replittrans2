import { pgTable, serial, integer, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";
import { Xe } from "./xe";

export const GioHang = pgTable("GioHang", {
  id_giohang: serial("id_giohang").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach).notNull(),
});

export const ChiTietGioHang = pgTable("ChiTietGioHang", {
  id_ctgiohang: serial("id_ctgiohang").primaryKey(),
  id_giohang: integer("id_giohang").references(() => GioHang.id_giohang).notNull(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  ngay_thue: timestamp("ngay_thue"),
  ngay_tra: timestamp("ngay_tra"),
});

export const insertGioHangSchema = createInsertSchema(GioHang).omit({ id_giohang: true });
export const insertChiTietGioHangSchema = createInsertSchema(ChiTietGioHang).omit({ id_ctgiohang: true });
export type InsertGioHang = z.infer<typeof insertGioHangSchema>;
export type GioHangType = typeof GioHang.$inferSelect;
export type ChiTietGioHangType = typeof ChiTietGioHang.$inferSelect;
