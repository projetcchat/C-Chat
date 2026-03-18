import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const profile = pgTable("profile", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("C-Chat User"),
  username: text("username").notNull().default("cchat_user"),
  avatarColor: text("avatar_color").notNull().default("#7C3AED"),
  bio: text("bio"),
  status: text("status").notNull().default("Available"),
  presenceMode: text("presence_mode").notNull().default("online"),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
  ephemeralDefault: boolean("ephemeral_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertProfileSchema = createInsertSchema(profile).omit({
  id: true,
  createdAt: true,
});

export type Profile = typeof profile.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
