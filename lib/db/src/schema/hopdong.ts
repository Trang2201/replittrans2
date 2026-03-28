import { pgTable, serial, integer, pgEnum, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { DonThue } from "./donthue";
import { KhachHang } from "./khachhang";
import { Xe } from "./xe";

export const hopDongTrangThaiEnum = pgEnum("hop_dong_trang_thai", [
  "chua_ky",
  "da_ky",
  "da_dat_coc",
  "da_hoan_thanh",
]);

export const HopDong = pgTable("HopDong", {
  id_hopdong: serial("id_hopdong").primaryKey(),
  id_don: integer("id_don").references(() => DonThue.id_don).notNull(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach),
  id_xe: integer("id_xe").references(() => Xe.id_xe),
  trang_thai: hopDongTrangThaiEnum("trang_thai").notNull().default("chua_ky"),
  ngay_tao: timestamp("ngay_tao").defaultNow(),
  ngay_thue: timestamp("ngay_thue"),
  ngay_tra: timestamp("ngay_tra"),
  tong_tien_du_kien: numeric("tong_tien_du_kien", { precision: 15, scale: 2 }),
  tien_coc: numeric("tien_coc", { precision: 15, scale: 2 }),
});

export const insertHopDongSchema = createInsertSchema(HopDong).omit({ id_hopdong: true });
export type InsertHopDong = z.infer<typeof insertHopDongSchema>;
export type HopDongType = typeof HopDong.$inferSelect;
