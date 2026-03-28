import { pgTable, serial, varchar, numeric, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";

export const donThueTrangThaiEnum = pgEnum("don_thue_trang_thai", [
  "cho_xac_nhan",
  "da_xac_nhan",
  "cho_ky_hop_dong",
  "cho_nhan_xe",
  "dang_thue",
  "huy",
  "hoan_tat",
]);

export const DonThue = pgTable("DonThue", {
  id_don: serial("id_don").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach).notNull(),
  ngay_dat: timestamp("ngay_dat").defaultNow(),
  han_ky_hop_dong: varchar("han_ky_hop_dong", { length: 30 }),
  tong_tien_du_kien: numeric("tong_tien_du_kien", { precision: 15, scale: 2 }),
  tien_coc: numeric("tien_coc", { precision: 15, scale: 2 }),
  trang_thai: donThueTrangThaiEnum("trang_thai").notNull().default("cho_xac_nhan"),
});

export const insertDonThueSchema = createInsertSchema(DonThue).omit({ id_don: true, ngay_dat: true });
export type InsertDonThue = z.infer<typeof insertDonThueSchema>;
export type DonThueType = typeof DonThue.$inferSelect;
