import { pgTable, serial, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const NhanVien = pgTable("NhanVien", {
  id_nhanvien: serial("id_nhanvien").primaryKey(),
  ten: varchar("ten", { length: 200 }).notNull(),
  sdt: varchar("sdt", { length: 20 }),
  email: varchar("email", { length: 200 }),
});

export const insertNhanVienSchema = createInsertSchema(NhanVien).omit({ id_nhanvien: true });
export type InsertNhanVien = z.infer<typeof insertNhanVienSchema>;
export type NhanVienType = typeof NhanVien.$inferSelect;
