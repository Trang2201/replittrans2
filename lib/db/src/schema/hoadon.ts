import { pgTable, serial, integer, numeric, varchar, timestamp, pgEnum, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { HopDong } from "./hopdong";

export const hoaDonTrangThaiEnum = pgEnum("hoa_don_trang_thai", [
  "nhap",
  "cho_thanh_toan",
  "da_thanh_toan",
]);

export const HoaDon = pgTable("HoaDon", {
  id_hoadon: serial("id_hoadon").primaryKey(),
  id_hopdong: integer("id_hopdong").references(() => HopDong.id_hopdong).notNull(),
  so_tien: numeric("so_tien", { precision: 15, scale: 2 }).notNull(),
  loai: varchar("loai", { length: 50 }),
  loai_thanh_toan: varchar("loai_thanh_toan", { length: 100 }),
  ghi_chu: text("ghi_chu"),
  thoi_gian: timestamp("thoi_gian").defaultNow(),
  trang_thai: hoaDonTrangThaiEnum("trang_thai").notNull().default("nhap"),
});

export const insertHoaDonSchema = createInsertSchema(HoaDon).omit({ id_hoadon: true, thoi_gian: true });
export type InsertHoaDon = z.infer<typeof insertHoaDonSchema>;
export type HoaDonType = typeof HoaDon.$inferSelect;
