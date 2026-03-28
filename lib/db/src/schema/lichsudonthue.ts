import { pgTable, serial, integer, varchar, text, timestamp } from "drizzle-orm/pg-core";
import { DonThue } from "./donthue";

export const LichSuDonThue = pgTable("LichSuDonThue", {
  id_lichsu: serial("id_lichsu").primaryKey(),
  id_don: integer("id_don").references(() => DonThue.id_don).notNull(),
  hanh_dong: varchar("hanh_dong", { length: 100 }).notNull(),
  noi_dung: text("noi_dung"),
  nguoi_thuc_hien: varchar("nguoi_thuc_hien", { length: 200 }),
  thoi_gian: timestamp("thoi_gian").defaultNow(),
});

export type LichSuDonThueType = typeof LichSuDonThue.$inferSelect;
