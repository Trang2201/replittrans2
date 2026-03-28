import { pgTable, serial, integer, varchar, text, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { NhanVien } from "./nhanvien";
import { BaoTri } from "./baotri";
import { DonThue } from "./donthue";

export const congViecTrangThaiEnum = pgEnum("cong_viec_trang_thai", [
  "chua_bat_dau",
  "dang_thuc_hien",
  "hoan_thanh",
  "qua_han",
  "huy",
]);

export const CongViec = pgTable("CongViec", {
  id_congviec: serial("id_congviec").primaryKey(),
  id_nhanvien: integer("id_nhanvien").references(() => NhanVien.id_nhanvien),
  id_baotri: integer("id_baotri").references(() => BaoTri.id_baotri),
  id_don: integer("id_don").references(() => DonThue.id_don),
  loai: varchar("loai", { length: 100 }),
  mo_ta: text("mo_ta"),
  ngay_bat_dau: varchar("ngay_bat_dau", { length: 30 }),
  ngay_ket_thuc_du_kien: varchar("ngay_ket_thuc_du_kien", { length: 30 }),
  trang_thai: congViecTrangThaiEnum("trang_thai").notNull().default("chua_bat_dau"),
});

export const insertCongViecSchema = createInsertSchema(CongViec).omit({ id_congviec: true });
export type InsertCongViec = z.infer<typeof insertCongViecSchema>;
export type CongViecType = typeof CongViec.$inferSelect;
