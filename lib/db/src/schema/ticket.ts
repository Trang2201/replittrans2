import { pgTable, serial, varchar, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";

export const ticketTrangThaiEnum = pgEnum("ticket_trang_thai", [
  "cho_tiep_nhan",
  "da_tiep_nhan",
  "dang_xu_ly",
  "da_xu_ly",
  "da_dong",
]);

export const Ticket = pgTable("Ticket", {
  id_ticket: serial("id_ticket").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach).notNull(),
  tieu_de: varchar("tieu_de", { length: 300 }).notNull(),
  noi_dung: text("noi_dung"),
  hinh_anh: text("hinh_anh"),
  do_uu_tien: varchar("do_uu_tien", { length: 50 }),
  thoi_gian_tao: timestamp("thoi_gian_tao").defaultNow(),
  thoi_gian_cap_nhat: timestamp("thoi_gian_cap_nhat").defaultNow(),
  trang_thai: ticketTrangThaiEnum("trang_thai").notNull().default("cho_tiep_nhan"),
});

export const insertTicketSchema = createInsertSchema(Ticket).omit({ id_ticket: true, thoi_gian_tao: true, thoi_gian_cap_nhat: true });
export type InsertTicket = z.infer<typeof insertTicketSchema>;
export type TicketType = typeof Ticket.$inferSelect;
