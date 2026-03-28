import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";

export const HinhAnhXe = pgTable("HinhAnhXe", {
  id_anh: serial("id_anh").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  url: text("url").notNull(),
  thu_tu: integer("thu_tu"),
  la_anh_chinh: boolean("la_anh_chinh").default(false),
});

export const insertHinhAnhXeSchema = createInsertSchema(HinhAnhXe).omit({ id_anh: true });
export type InsertHinhAnhXe = z.infer<typeof insertHinhAnhXeSchema>;
export type HinhAnhXeType = typeof HinhAnhXe.$inferSelect;
