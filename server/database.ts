import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import {
  bots, keyboards, messages, webhooks, apis, logs,
  type Bot, type InsertBot,
  type Keyboard, type InsertKeyboard,
  type Message, type InsertMessage,
  type Webhook, type InsertWebhook,
  type Api, type InsertApi,
  type Log, type InsertLog
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import type { IStorage } from "./storage";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

export class DatabaseStorage implements IStorage {
  // Bot operations
  async getBot(id: string): Promise<Bot | undefined> {
    const result = await db.select().from(bots).where(eq(bots.id, id));
    return result[0];
  }

  async getBots(): Promise<Bot[]> {
    return await db.select().from(bots).orderBy(desc(bots.createdAt));
  }

  async createBot(bot: InsertBot): Promise<Bot> {
    const result = await db.insert(bots).values(bot).returning();
    return result[0];
  }

  async updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined> {
    const result = await db.update(bots).set(updates).where(eq(bots.id, id)).returning();
    return result[0];
  }

  async deleteBot(id: string): Promise<boolean> {
    const result = await db.delete(bots).where(eq(bots.id, id));
    return result.rowCount > 0;
  }

  // Keyboard operations
  async getKeyboard(id: string): Promise<Keyboard | undefined> {
    const result = await db.select().from(keyboards).where(eq(keyboards.id, id));
    return result[0];
  }

  async getKeyboards(botId?: string): Promise<Keyboard[]> {
    if (botId) {
      return await db.select().from(keyboards)
        .where(eq(keyboards.botId, botId))
        .orderBy(desc(keyboards.createdAt));
    }
    return await db.select().from(keyboards).orderBy(desc(keyboards.createdAt));
  }

  async createKeyboard(keyboard: InsertKeyboard): Promise<Keyboard> {
    const result = await db.insert(keyboards).values({
      ...keyboard,
      buttons: keyboard.buttons as Array<Array<{ text: string; callback_data?: string; url?: string }>>
    }).returning();
    return result[0];
  }

  async updateKeyboard(id: string, updates: Partial<Keyboard>): Promise<Keyboard | undefined> {
    const result = await db.update(keyboards).set(updates).where(eq(keyboards.id, id)).returning();
    return result[0];
  }

  async deleteKeyboard(id: string): Promise<boolean> {
    const result = await db.delete(keyboards).where(eq(keyboards.id, id));
    return result.rowCount > 0;
  }

  // Message operations
  async getMessage(id: string): Promise<Message | undefined> {
    const result = await db.select().from(messages).where(eq(messages.id, id));
    return result[0];
  }

  async getMessages(botId?: string): Promise<Message[]> {
    if (botId) {
      return await db.select().from(messages)
        .where(eq(messages.botId, botId))
        .orderBy(desc(messages.createdAt));
    }
    return await db.select().from(messages).orderBy(desc(messages.createdAt));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const result = await db.insert(messages).values(message).returning();
    return result[0];
  }

  async updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined> {
    const result = await db.update(messages).set(updates).where(eq(messages.id, id)).returning();
    return result[0];
  }

  async deleteMessage(id: string): Promise<boolean> {
    const result = await db.delete(messages).where(eq(messages.id, id));
    return result.rowCount > 0;
  }

  // Webhook operations
  async getWebhook(id: string): Promise<Webhook | undefined> {
    const result = await db.select().from(webhooks).where(eq(webhooks.id, id));
    return result[0];
  }

  async getWebhooks(botId?: string): Promise<Webhook[]> {
    if (botId) {
      return await db.select().from(webhooks)
        .where(eq(webhooks.botId, botId))
        .orderBy(desc(webhooks.createdAt));
    }
    return await db.select().from(webhooks).orderBy(desc(webhooks.createdAt));
  }

  async createWebhook(webhook: InsertWebhook): Promise<Webhook> {
    const result = await db.insert(webhooks).values({
      ...webhook,
      events: webhook.events as string[]
    }).returning();
    return result[0];
  }

  async updateWebhook(id: string, updates: Partial<Webhook>): Promise<Webhook | undefined> {
    const result = await db.update(webhooks).set(updates).where(eq(webhooks.id, id)).returning();
    return result[0];
  }

  async deleteWebhook(id: string): Promise<boolean> {
    const result = await db.delete(webhooks).where(eq(webhooks.id, id));
    return result.rowCount > 0;
  }

  // API operations
  async getApi(id: string): Promise<Api | undefined> {
    const result = await db.select().from(apis).where(eq(apis.id, id));
    return result[0];
  }

  async getApis(): Promise<Api[]> {
    return await db.select().from(apis).orderBy(desc(apis.createdAt));
  }

  async createApi(api: InsertApi): Promise<Api> {
    const result = await db.insert(apis).values(api).returning();
    return result[0];
  }

  async updateApi(id: string, updates: Partial<Api>): Promise<Api | undefined> {
    const result = await db.update(apis).set(updates).where(eq(apis.id, id)).returning();
    return result[0];
  }

  async deleteApi(id: string): Promise<boolean> {
    const result = await db.delete(apis).where(eq(apis.id, id));
    return result.rowCount > 0;
  }

  // Log operations
  async getLogs(botId?: string, level?: string): Promise<Log[]> {
    let baseQuery = db.select().from(logs);
    
    const conditions = [];
    if (botId) {
      conditions.push(eq(logs.botId, botId));
    }
    if (level && level !== "全部") {
      const levelMap = { "信息": "INFO", "警告": "WARN", "错误": "ERROR" };
      const targetLevel = levelMap[level as keyof typeof levelMap] || level;
      conditions.push(eq(logs.level, targetLevel));
    }
    
    if (conditions.length > 0) {
      return await baseQuery.where(and(...conditions)).orderBy(desc(logs.timestamp));
    }
    
    return await baseQuery.orderBy(desc(logs.timestamp));
  }

  async createLog(log: InsertLog): Promise<Log> {
    const result = await db.insert(logs).values(log).returning();
    return result[0];
  }

  async clearLogs(botId?: string): Promise<boolean> {
    if (botId) {
      const result = await db.delete(logs).where(eq(logs.botId, botId));
      return result.rowCount >= 0;
    } else {
      const result = await db.delete(logs);
      return result.rowCount >= 0;
    }
  }
}

export const databaseStorage = new DatabaseStorage();