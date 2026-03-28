import { pgTable, serial, varchar, text, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const KhuyenMai = pgTable("KhuyenMai", {
  id_khuyenmai: serial("id_khuyenmai").primaryKey(),
  ten_ma: varchar("ten_ma", { length: 100 }).notNull(),
  gia_tri: numeric("gia_tri", { precision: 12, scale: 2 }).notNull(),
  mo_ta: text("mo_ta"),
  ngay_ap_dung: varchar("ngay_ap_dung", { length: 30 }).notNull(),
  ngay_ket_thuc: varchar("ngay_ket_thuc", { length: 30 }).notNull(),
});

export const insertKhuyenMaiSchema = createInsertSchema(KhuyenMai).omit({ id_khuyenmai: true });
export type InsertKhuyenMai = z.infer<typeof insertKhuyenMaiSchema>;
export type KhuyenMaiType = typeof KhuyenMai.$inferSelect;
