import { pgTable, serial, varchar, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";

export const NguoiLai = pgTable("NguoiLai", {
  id_nguoilai: serial("id_nguoilai").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach),
  ten: varchar("ten", { length: 200 }).notNull(),
});

export const insertNguoiLaiSchema = createInsertSchema(NguoiLai).omit({ id_nguoilai: true });
export type InsertNguoiLai = z.infer<typeof insertNguoiLaiSchema>;
export type NguoiLaiType = typeof NguoiLai.$inferSelect;
