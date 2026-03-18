import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { conversations } from "./conversations";

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("user"),
  senderId: text("sender_id").notNull().default("me"),
  senderName: text("sender_name").notNull().default("You"),
  content: text("content").notNull(),
  status: text("status").notNull().default("sent"),
  replyToId: integer("reply_to_id"),
  replyToContent: text("reply_to_content"),
  isPrivate: boolean("is_private").notNull().default(false),
  isImportant: boolean("is_important").notNull().default(false),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
