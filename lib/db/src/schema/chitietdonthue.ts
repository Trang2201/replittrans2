import { pgTable, serial, integer, numeric, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { DonThue } from "./donthue";
import { Xe } from "./xe";
import { NguoiLai } from "./nguoilai";

export const ChiTietDonThue = pgTable("ChiTietDonThue", {
  id_ctdonthue: serial("id_ctdonthue").primaryKey(),
  id_don: integer("id_don").references(() => DonThue.id_don).notNull(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  id_nguoilai: integer("id_nguoilai").references(() => NguoiLai.id_nguoilai),
  gia_thue: numeric("gia_thue", { precision: 15, scale: 2 }),
  ngay_thue: timestamp("ngay_thue"),
  ngay_tra: timestamp("ngay_tra"),
  noi_nhan_xe: varchar("noi_nhan_xe", { length: 300 }),
  noi_tra_xe: varchar("noi_tra_xe", { length: 300 }),
});

export const insertChiTietDonThueSchema = createInsertSchema(ChiTietDonThue).omit({ id_ctdonthue: true });
export type InsertChiTietDonThue = z.infer<typeof insertChiTietDonThueSchema>;
export type ChiTietDonThueType = typeof ChiTietDonThue.$inferSelect;
