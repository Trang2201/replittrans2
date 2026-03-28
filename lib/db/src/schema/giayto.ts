import { pgTable, serial, varchar, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { NguoiLai } from "./nguoilai";

export const giayToTrangThaiEnum = pgEnum("giay_to_trang_thai", [
  "cho_duyet",
  "hop_le",
  "khong_hop_le",
]);

export const GiayTo = pgTable("GiayTo", {
  id_giayto: serial("id_giayto").primaryKey(),
  id_nguoilai: integer("id_nguoilai").references(() => NguoiLai.id_nguoilai),
  loai_giay_to: varchar("loai_giay_to", { length: 100 }).notNull(),
  file_anh: text("file_anh").notNull(),
  trang_thai: giayToTrangThaiEnum("trang_thai").default("cho_duyet"),
  ghi_chu: text("ghi_chu"),
  thoi_gian_cap_nhat: timestamp("thoi_gian_cap_nhat").defaultNow(),
});

export const insertGiayToSchema = createInsertSchema(GiayTo).omit({ id_giayto: true });
export type InsertGiayTo = z.infer<typeof insertGiayToSchema>;
export type GiayToType = typeof GiayTo.$inferSelect;
