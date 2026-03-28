import { pgTable, serial, varchar, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { PhanKhuc } from "./phankhuc";

export const KhachHang = pgTable("KhachHang", {
  id_khach: serial("id_khach").primaryKey(),
  id_phankhuc: integer("id_phankhuc").references(() => PhanKhuc.id_phankhuc),
  ten: varchar("ten", { length: 200 }).notNull(),
  sdt: varchar("sdt", { length: 20 }),
  email: varchar("email", { length: 200 }),
  gioi_tinh: varchar("gioi_tinh", { length: 20 }),
  quoc_tich: varchar("quoc_tich", { length: 100 }),
  dia_chi: text("dia_chi"),
  ngay_tao: timestamp("ngay_tao").defaultNow(),
});

export const insertKhachHangSchema = createInsertSchema(KhachHang).omit({ id_khach: true });
export type InsertKhachHang = z.infer<typeof insertKhachHangSchema>;
export type KhachHangType = typeof KhachHang.$inferSelect;
