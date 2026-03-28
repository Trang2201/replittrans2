import { pgTable, serial, varchar, text, numeric, boolean, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const xeTrangThaiEnum = pgEnum("xe_trang_thai", [
  "san_sang",
  "da_dat",
  "dang_su_dung",
  "dang_bao_tri",
  "ngung_hoat_dong",
]);

export const Xe = pgTable("Xe", {
  id_xe: serial("id_xe").primaryKey(),
  ten_xe: varchar("ten_xe", { length: 200 }).notNull(),
  hang_xe: varchar("hang_xe", { length: 100 }).notNull(),
  loai_xe: varchar("loai_xe", { length: 100 }),
  bien_so: varchar("bien_so", { length: 20 }).notNull().unique(),
  gia_thue: numeric("gia_thue", { precision: 12, scale: 2 }).notNull(),
  mo_ta: text("mo_ta"),
  giay_to_xe: text("giay_to_xe"),
  trang_thai: xeTrangThaiEnum("trang_thai").notNull().default("san_sang"),
  hien_thi: boolean("hien_thi").notNull().default(true),
  mau_xe: varchar("mau_xe", { length: 100 }),
  nam_san_xuat: integer("nam_san_xuat"),
});

export const insertXeSchema = createInsertSchema(Xe).omit({ id_xe: true });
export type InsertXe = z.infer<typeof insertXeSchema>;
export type XeType = typeof Xe.$inferSelect;
