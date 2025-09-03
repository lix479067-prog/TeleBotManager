import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBotSchema, insertKeyboardSchema, insertMessageSchema, insertWebhookSchema, insertApiSchema, insertLogSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Bot routes
  app.get("/api/bots", async (req, res) => {
    try {
      const bots = await storage.getBots();
      res.json(bots);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bots" });
    }
  });

  app.get("/api/bots/:id", async (req, res) => {
    try {
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      res.json(bot);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bot" });
    }
  });

  app.post("/api/bots", async (req, res) => {
    try {
      const data = insertBotSchema.parse(req.body);
      
      // Verify bot token with Telegram API
      const response = await fetch(`https://api.telegram.org/bot${data.token}/getMe`);
      if (!response.ok) {
        return res.status(400).json({ error: "Invalid bot token" });
      }
      
      const botInfo = await response.json();
      if (!botInfo.ok) {
        return res.status(400).json({ error: "Invalid bot token" });
      }

      const bot = await storage.createBot({
        ...data,
        username: botInfo.result.username,
        isActive: true
      });

      // Create initial log entry
      await storage.createLog({
        botId: bot.id,
        level: "INFO",
        message: `Bot "${bot.name}" connected successfully`
      });

      res.status(201).json(bot);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create bot" });
    }
  });

  app.patch("/api/bots/:id", async (req, res) => {
    try {
      const updates = req.body;
      const bot = await storage.updateBot(req.params.id, updates);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      res.json(bot);
    } catch (error) {
      res.status(500).json({ error: "Failed to update bot" });
    }
  });

  app.delete("/api/bots/:id", async (req, res) => {
    try {
      const success = await storage.deleteBot(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Bot not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete bot" });
    }
  });

  // Keyboard routes
  app.get("/api/keyboards", async (req, res) => {
    try {
      const botId = req.query.botId as string;
      const keyboards = await storage.getKeyboards(botId);
      res.json(keyboards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch keyboards" });
    }
  });

  app.post("/api/keyboards", async (req, res) => {
    try {
      const data = insertKeyboardSchema.parse(req.body);
      const keyboard = await storage.createKeyboard(data);
      res.status(201).json(keyboard);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create keyboard" });
    }
  });

  app.patch("/api/keyboards/:id", async (req, res) => {
    try {
      const updates = req.body;
      const keyboard = await storage.updateKeyboard(req.params.id, updates);
      if (!keyboard) {
        return res.status(404).json({ error: "Keyboard not found" });
      }
      res.json(keyboard);
    } catch (error) {
      res.status(500).json({ error: "Failed to update keyboard" });
    }
  });

  app.delete("/api/keyboards/:id", async (req, res) => {
    try {
      const success = await storage.deleteKeyboard(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Keyboard not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete keyboard" });
    }
  });

  // Message routes
  app.get("/api/messages", async (req, res) => {
    try {
      const botId = req.query.botId as string;
      const messages = await storage.getMessages(botId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const data = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(data);
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create message" });
    }
  });

  app.patch("/api/messages/:id", async (req, res) => {
    try {
      const updates = req.body;
      const message = await storage.updateMessage(req.params.id, updates);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      res.status(500).json({ error: "Failed to update message" });
    }
  });

  app.delete("/api/messages/:id", async (req, res) => {
    try {
      const success = await storage.deleteMessage(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete message" });
    }
  });

  // Webhook routes
  app.get("/api/webhooks", async (req, res) => {
    try {
      const botId = req.query.botId as string;
      const webhooks = await storage.getWebhooks(botId);
      res.json(webhooks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch webhooks" });
    }
  });

  app.post("/api/webhooks", async (req, res) => {
    try {
      const data = insertWebhookSchema.parse(req.body);
      const webhook = await storage.createWebhook(data);
      res.status(201).json(webhook);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create webhook" });
    }
  });

  app.patch("/api/webhooks/:id", async (req, res) => {
    try {
      const updates = req.body;
      const webhook = await storage.updateWebhook(req.params.id, updates);
      if (!webhook) {
        return res.status(404).json({ error: "Webhook not found" });
      }
      res.json(webhook);
    } catch (error) {
      res.status(500).json({ error: "Failed to update webhook" });
    }
  });

  app.delete("/api/webhooks/:id", async (req, res) => {
    try {
      const success = await storage.deleteWebhook(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Webhook not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete webhook" });
    }
  });

  // API routes
  app.get("/api/apis", async (req, res) => {
    try {
      const apis = await storage.getApis();
      res.json(apis);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch APIs" });
    }
  });

  app.post("/api/apis", async (req, res) => {
    try {
      const data = insertApiSchema.parse(req.body);
      const api = await storage.createApi(data);
      res.status(201).json(api);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create API" });
    }
  });

  app.patch("/api/apis/:id", async (req, res) => {
    try {
      const updates = req.body;
      const api = await storage.updateApi(req.params.id, updates);
      if (!api) {
        return res.status(404).json({ error: "API not found" });
      }
      res.json(api);
    } catch (error) {
      res.status(500).json({ error: "Failed to update API" });
    }
  });

  app.delete("/api/apis/:id", async (req, res) => {
    try {
      const success = await storage.deleteApi(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "API not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete API" });
    }
  });

  // Log routes
  app.get("/api/logs", async (req, res) => {
    try {
      const botId = req.query.botId as string;
      const level = req.query.level as string;
      const logs = await storage.getLogs(botId, level);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch logs" });
    }
  });

  app.post("/api/logs", async (req, res) => {
    try {
      const data = insertLogSchema.parse(req.body);
      const log = await storage.createLog(data);
      res.status(201).json(log);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create log" });
    }
  });

  app.delete("/api/logs", async (req, res) => {
    try {
      const botId = req.query.botId as string;
      await storage.clearLogs(botId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to clear logs" });
    }
  });

  // Test API endpoint
  app.post("/api/test-api", async (req, res) => {
    try {
      const { url, method, headers, authType, authValue, requestBody } = req.body;
      
      const requestHeaders: Record<string, string> = { ...headers };
      
      if (authType === "Bearer Token" && authValue) {
        requestHeaders["Authorization"] = `Bearer ${authValue}`;
      } else if (authType === "API Key" && authValue) {
        requestHeaders["X-API-Key"] = authValue;
      }

      const fetchOptions: RequestInit = {
        method,
        headers: requestHeaders,
      };

      if (requestBody && (method === "POST" || method === "PUT" || method === "PATCH")) {
        fetchOptions.body = requestBody;
      }

      const response = await fetch(url, fetchOptions);
      const data = await response.text();

      res.json({
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: data
      });
    } catch (error) {
      res.status(500).json({ 
        error: "API test failed", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
