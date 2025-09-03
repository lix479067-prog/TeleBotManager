import { 
  type Bot, type InsertBot,
  type Keyboard, type InsertKeyboard,
  type Message, type InsertMessage,
  type Webhook, type InsertWebhook,
  type Api, type InsertApi,
  type Log, type InsertLog
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Bot operations
  getBot(id: string): Promise<Bot | undefined>;
  getBots(): Promise<Bot[]>;
  createBot(bot: InsertBot): Promise<Bot>;
  updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined>;
  deleteBot(id: string): Promise<boolean>;

  // Keyboard operations
  getKeyboard(id: string): Promise<Keyboard | undefined>;
  getKeyboards(botId?: string): Promise<Keyboard[]>;
  createKeyboard(keyboard: InsertKeyboard): Promise<Keyboard>;
  updateKeyboard(id: string, updates: Partial<Keyboard>): Promise<Keyboard | undefined>;
  deleteKeyboard(id: string): Promise<boolean>;

  // Message operations
  getMessage(id: string): Promise<Message | undefined>;
  getMessages(botId?: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined>;
  deleteMessage(id: string): Promise<boolean>;

  // Webhook operations
  getWebhook(id: string): Promise<Webhook | undefined>;
  getWebhooks(botId?: string): Promise<Webhook[]>;
  createWebhook(webhook: InsertWebhook): Promise<Webhook>;
  updateWebhook(id: string, updates: Partial<Webhook>): Promise<Webhook | undefined>;
  deleteWebhook(id: string): Promise<boolean>;

  // API operations
  getApi(id: string): Promise<Api | undefined>;
  getApis(): Promise<Api[]>;
  createApi(api: InsertApi): Promise<Api>;
  updateApi(id: string, updates: Partial<Api>): Promise<Api | undefined>;
  deleteApi(id: string): Promise<boolean>;

  // Log operations
  getLogs(botId?: string, level?: string): Promise<Log[]>;
  createLog(log: InsertLog): Promise<Log>;
  clearLogs(botId?: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private bots: Map<string, Bot>;
  private keyboards: Map<string, Keyboard>;
  private messages: Map<string, Message>;
  private webhooks: Map<string, Webhook>;
  private apis: Map<string, Api>;
  private logs: Map<string, Log>;

  constructor() {
    this.bots = new Map();
    this.keyboards = new Map();
    this.messages = new Map();
    this.webhooks = new Map();
    this.apis = new Map();
    this.logs = new Map();
  }

  // Bot operations
  async getBot(id: string): Promise<Bot | undefined> {
    return this.bots.get(id);
  }

  async getBots(): Promise<Bot[]> {
    return Array.from(this.bots.values());
  }

  async createBot(insertBot: InsertBot): Promise<Bot> {
    const id = randomUUID();
    const bot: Bot = { 
      ...insertBot, 
      id, 
      createdAt: new Date(),
      lastActivity: new Date(),
      messageCount: 0,
      errorRate: "0%",
      description: insertBot.description || null,
      isActive: insertBot.isActive ?? true
    };
    this.bots.set(id, bot);
    return bot;
  }

  async updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined> {
    const bot = this.bots.get(id);
    if (!bot) return undefined;
    
    const updatedBot = { ...bot, ...updates };
    this.bots.set(id, updatedBot);
    return updatedBot;
  }

  async deleteBot(id: string): Promise<boolean> {
    return this.bots.delete(id);
  }

  // Keyboard operations
  async getKeyboard(id: string): Promise<Keyboard | undefined> {
    return this.keyboards.get(id);
  }

  async getKeyboards(botId?: string): Promise<Keyboard[]> {
    const keyboards = Array.from(this.keyboards.values());
    return botId ? keyboards.filter(k => k.botId === botId) : keyboards;
  }

  async createKeyboard(insertKeyboard: InsertKeyboard): Promise<Keyboard> {
    const id = randomUUID();
    const keyboard: Keyboard = { 
      ...insertKeyboard, 
      id, 
      createdAt: new Date(),
      botId: insertKeyboard.botId || null,
      buttons: insertKeyboard.buttons as Array<Array<{ text: string; callback_data?: string; url?: string }>>
    };
    this.keyboards.set(id, keyboard);
    return keyboard;
  }

  async updateKeyboard(id: string, updates: Partial<Keyboard>): Promise<Keyboard | undefined> {
    const keyboard = this.keyboards.get(id);
    if (!keyboard) return undefined;
    
    const updatedKeyboard = { ...keyboard, ...updates };
    this.keyboards.set(id, updatedKeyboard);
    return updatedKeyboard;
  }

  async deleteKeyboard(id: string): Promise<boolean> {
    return this.keyboards.delete(id);
  }

  // Message operations
  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async getMessages(botId?: string): Promise<Message[]> {
    const messages = Array.from(this.messages.values());
    return botId ? messages.filter(m => m.botId === botId) : messages;
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = { 
      ...insertMessage, 
      id, 
      createdAt: new Date(),
      botId: insertMessage.botId || null,
      parseMode: insertMessage.parseMode || null,
      keyboardId: insertMessage.keyboardId || null
    };
    this.messages.set(id, message);
    return message;
  }

  async updateMessage(id: string, updates: Partial<Message>): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (!message) return undefined;
    
    const updatedMessage = { ...message, ...updates };
    this.messages.set(id, updatedMessage);
    return updatedMessage;
  }

  async deleteMessage(id: string): Promise<boolean> {
    return this.messages.delete(id);
  }

  // Webhook operations
  async getWebhook(id: string): Promise<Webhook | undefined> {
    return this.webhooks.get(id);
  }

  async getWebhooks(botId?: string): Promise<Webhook[]> {
    const webhooks = Array.from(this.webhooks.values());
    return botId ? webhooks.filter(w => w.botId === botId) : webhooks;
  }

  async createWebhook(insertWebhook: InsertWebhook): Promise<Webhook> {
    const id = randomUUID();
    const webhook: Webhook = { 
      ...insertWebhook, 
      id, 
      createdAt: new Date(),
      botId: insertWebhook.botId || null,
      secretToken: insertWebhook.secretToken || null,
      isActive: insertWebhook.isActive ?? true,
      maxConnections: insertWebhook.maxConnections ?? 40,
      timeout: insertWebhook.timeout ?? 30,
      retryCount: insertWebhook.retryCount ?? 3,
      events: (insertWebhook.events as string[]) || ['message', 'callback_query']
    };
    this.webhooks.set(id, webhook);
    return webhook;
  }

  async updateWebhook(id: string, updates: Partial<Webhook>): Promise<Webhook | undefined> {
    const webhook = this.webhooks.get(id);
    if (!webhook) return undefined;
    
    const updatedWebhook = { ...webhook, ...updates };
    this.webhooks.set(id, updatedWebhook);
    return updatedWebhook;
  }

  async deleteWebhook(id: string): Promise<boolean> {
    return this.webhooks.delete(id);
  }

  // API operations
  async getApi(id: string): Promise<Api | undefined> {
    return this.apis.get(id);
  }

  async getApis(): Promise<Api[]> {
    return Array.from(this.apis.values());
  }

  async createApi(insertApi: InsertApi): Promise<Api> {
    const id = randomUUID();
    const api: Api = { 
      ...insertApi, 
      id, 
      createdAt: new Date(),
      authType: insertApi.authType || null,
      authValue: insertApi.authValue || null,
      headers: insertApi.headers || null,
      requestBody: insertApi.requestBody || null,
      isActive: insertApi.isActive ?? true,
      enableCaching: insertApi.enableCaching ?? false,
      enableLogging: insertApi.enableLogging ?? true
    };
    this.apis.set(id, api);
    return api;
  }

  async updateApi(id: string, updates: Partial<Api>): Promise<Api | undefined> {
    const api = this.apis.get(id);
    if (!api) return undefined;
    
    const updatedApi = { ...api, ...updates };
    this.apis.set(id, updatedApi);
    return updatedApi;
  }

  async deleteApi(id: string): Promise<boolean> {
    return this.apis.delete(id);
  }

  // Log operations
  async getLogs(botId?: string, level?: string): Promise<Log[]> {
    let logs = Array.from(this.logs.values());
    
    if (botId) {
      logs = logs.filter(l => l.botId === botId);
    }
    
    if (level && level !== "全部") {
      const levelMap = { "信息": "INFO", "警告": "WARN", "错误": "ERROR" };
      const targetLevel = levelMap[level as keyof typeof levelMap] || level;
      logs = logs.filter(l => l.level === targetLevel);
    }
    
    return logs.sort((a, b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0));
  }

  async createLog(insertLog: InsertLog): Promise<Log> {
    const id = randomUUID();
    const log: Log = { 
      ...insertLog, 
      id, 
      timestamp: new Date(),
      botId: insertLog.botId || null,
      details: insertLog.details || null
    };
    this.logs.set(id, log);
    return log;
  }

  async clearLogs(botId?: string): Promise<boolean> {
    if (botId) {
      const logsToDelete = Array.from(this.logs.entries())
        .filter(([_, log]) => log.botId === botId)
        .map(([id]) => id);
      
      logsToDelete.forEach(id => this.logs.delete(id));
    } else {
      this.logs.clear();
    }
    return true;
  }
}

// Import database storage
import { databaseStorage } from "./database";

export const storage = databaseStorage;
