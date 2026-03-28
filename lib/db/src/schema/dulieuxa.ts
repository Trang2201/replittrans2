import { pgTable, serial, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";
import { DonThue } from "./donthue";

export const DuLieuXe = pgTable("DuLieuXe", {
  id_dulieu: serial("id_dulieu").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  id_don: integer("id_don").references(() => DonThue.id_don),
  km_ban_dau: numeric("km_ban_dau", { precision: 10, scale: 2 }),
  km_ket_thuc: numeric("km_ket_thuc", { precision: 10, scale: 2 }),
  tong_quang_duong: numeric("tong_quang_duong", { precision: 10, scale: 2 }),
  muc_nhien_lieu: numeric("muc_nhien_lieu", { precision: 5, scale: 2 }),
  thoi_gian_tao: timestamp("thoi_gian_tao").defaultNow(),
});

export const insertDuLieuXeSchema = createInsertSchema(DuLieuXe).omit({ id_dulieu: true, thoi_gian_tao: true });
export type InsertDuLieuXe = z.infer<typeof insertDuLieuXeSchema>;
export type DuLieuXeType = typeof DuLieuXe.$inferSelect;
