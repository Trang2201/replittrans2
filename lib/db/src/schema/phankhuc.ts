import { pgTable, serial, varchar, text, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const PhanKhuc = pgTable("PhanKhuc", {
  id_phankhuc: serial("id_phankhuc").primaryKey(),
  ten: varchar("ten", { length: 200 }).notNull(),
  mo_ta: text("mo_ta"),
  min_so_lan_thue: integer("min_so_lan_thue"),
  min_tong_tien: numeric("min_tong_tien", { precision: 15, scale: 2 }),
});

export const insertPhanKhucSchema = createInsertSchema(PhanKhuc).omit({ id_phankhuc: true });
export type InsertPhanKhuc = z.infer<typeof insertPhanKhucSchema>;
export type PhanKhucType = typeof PhanKhuc.$inferSelect;
