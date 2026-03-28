import { pgTable, serial, varchar, text, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";

export const baoTriTrangThaiEnum = pgEnum("bao_tri_trang_thai", [
  "cho_xu_ly",
  "dang_bao_tri",
  "hoan_thanh",
  "huy",
]);

export const BaoTri = pgTable("BaoTri", {
  id_baotri: serial("id_baotri").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  loai_bao_tri: varchar("loai_bao_tri", { length: 100 }),
  ngay_bat_dau: varchar("ngay_bat_dau", { length: 30 }),
  mo_ta: text("mo_ta"),
  hinh_anh: text("hinh_anh"),
  trang_thai: baoTriTrangThaiEnum("trang_thai").notNull().default("cho_xu_ly"),
});

export const insertBaoTriSchema = createInsertSchema(BaoTri).omit({ id_baotri: true });
export type InsertBaoTri = z.infer<typeof insertBaoTriSchema>;
export type BaoTriType = typeof BaoTri.$inferSelect;
