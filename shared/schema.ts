import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const bots = pgTable("bots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  username: text("username").notNull(),
  token: text("token").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  lastActivity: timestamp("last_activity"),
  messageCount: integer("message_count").default(0),
  errorRate: text("error_rate").default("0%"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const keyboards = pgTable("keyboards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  botId: varchar("bot_id").references(() => bots.id),
  buttons: json("buttons").$type<Array<Array<{ text: string; callback_data?: string; url?: string }>>>().notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  botId: varchar("bot_id").references(() => bots.id),
  command: text("command").notNull(),
  triggerType: text("trigger_type").notNull(),
  responseText: text("response_text").notNull(),
  parseMode: text("parse_mode").default("Markdown"),
  keyboardId: varchar("keyboard_id").references(() => keyboards.id),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const webhooks = pgTable("webhooks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  botId: varchar("bot_id").references(() => bots.id),
  url: text("url").notNull(),
  secretToken: text("secret_token"),
  isActive: boolean("is_active").default(true),
  maxConnections: integer("max_connections").default(40),
  timeout: integer("timeout").default(30),
  retryCount: integer("retry_count").default(3),
  events: json("events").$type<string[]>().default(['message', 'callback_query']),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const apis = pgTable("apis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  method: text("method").notNull(),
  url: text("url").notNull(),
  authType: text("auth_type").default("none"),
  authValue: text("auth_value"),
  headers: json("headers").$type<Record<string, string>>().default({}),
  requestBody: text("request_body"),
  isActive: boolean("is_active").default(true),
  enableCaching: boolean("enable_caching").default(false),
  enableLogging: boolean("enable_logging").default(true),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const logs = pgTable("logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  botId: varchar("bot_id").references(() => bots.id),
  level: text("level").notNull(),
  message: text("message").notNull(),
  details: text("details"),
  timestamp: timestamp("timestamp").default(sql`now()`),
});

export const insertBotSchema = createInsertSchema(bots).omit({
  id: true,
  createdAt: true,
  lastActivity: true,
  messageCount: true,
  errorRate: true,
});

export const insertKeyboardSchema = createInsertSchema(keyboards).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertWebhookSchema = createInsertSchema(webhooks).omit({
  id: true,
  createdAt: true,
});

export const insertApiSchema = createInsertSchema(apis).omit({
  id: true,
  createdAt: true,
});

export const insertLogSchema = createInsertSchema(logs).omit({
  id: true,
  timestamp: true,
});

export type Bot = typeof bots.$inferSelect;
export type InsertBot = z.infer<typeof insertBotSchema>;
export type Keyboard = typeof keyboards.$inferSelect;
export type InsertKeyboard = z.infer<typeof insertKeyboardSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Webhook = typeof webhooks.$inferSelect;
export type InsertWebhook = z.infer<typeof insertWebhookSchema>;
export type Api = typeof apis.$inferSelect;
export type InsertApi = z.infer<typeof insertApiSchema>;
export type Log = typeof logs.$inferSelect;
export type InsertLog = z.infer<typeof insertLogSchema>;
