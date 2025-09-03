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
      
      // Check if bot username already exists
      const existingBots = await storage.getBots();
      const existingBot = existingBots.find(b => b.username === botInfo.result.username);
      if (existingBot) {
        return res.status(400).json({ error: "Bot with this username already exists" });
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
      
      // Update lastActivity when status changes
      if (updates.hasOwnProperty('isActive')) {
        updates.lastActivity = new Date();
      }
      
      const bot = await storage.updateBot(req.params.id, updates);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      // Create log entry for status change
      if (updates.hasOwnProperty('isActive')) {
        await storage.createLog({
          botId: bot.id,
          level: "INFO",
          message: `Bot "${bot.name}" ${updates.isActive ? 'activated' : 'deactivated'}`
        });
      }
      
      res.json(bot);
    } catch (error) {
      res.status(500).json({ error: "Failed to update bot" });
    }
  });

  app.delete("/api/bots/:id", async (req, res) => {
    try {
      // Get bot info before deletion for logging
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      const success = await storage.deleteBot(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      // Create log entry for deletion
      await storage.createLog({
        botId: null,
        level: "WARN",
        message: `Bot "${bot.name}" (@${bot.username}) was deleted`
      });
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete bot" });
    }
  });

  // Validate bot connection
  app.post("/api/bots/:id/validate", async (req, res) => {
    try {
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      // Validate with Telegram API
      const response = await fetch(`https://api.telegram.org/bot${bot.token}/getMe`);
      const result = await response.json();
      
      if (!result.ok) {
        await storage.createLog({
          botId: bot.id,
          level: "ERROR",
          message: `Bot validation failed: ${result.description}`
        });
        return res.status(400).json({ error: result.description });
      }
      
      // Update bot activity and status
      await storage.updateBot(bot.id, {
        lastActivity: new Date(),
        isActive: true
      });
      
      await storage.createLog({
        botId: bot.id,
        level: "INFO",
        message: `Bot "${bot.name}" validated successfully`
      });
      
      res.json({
        valid: true,
        username: result.result.username,
        botInfo: result.result
      });
    } catch (error) {
      await storage.createLog({
        botId: req.params.id,
        level: "ERROR",
        message: `Bot validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
      res.status(500).json({ 
        error: "Failed to validate bot", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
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
        if (!requestHeaders["Content-Type"]) {
          requestHeaders["Content-Type"] = "application/json";
        }
      }

      const response = await fetch(url, fetchOptions);
      let responseData;
      const contentType = response.headers.get("content-type");
      
      if (contentType && contentType.includes("application/json")) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }

      res.json({
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: responseData,
        executionTime: Date.now() - Date.now()
      });
    } catch (error) {
      res.status(500).json({ 
        error: "API test failed", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // Telegram webhook management
  // Quick webhook setup for a bot
  app.post("/api/bots/:id/setup-webhook", async (req, res) => {
    try {
      const { id } = req.params;
      
      const bot = await storage.getBot(id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }

      // Auto-generate webhook URL using Replit domain
      const replotDomain = process.env.REPLIT_DOMAINS?.split(',')[0] || req.get('host');
      const webhookUrl = `https://${replotDomain}/api/telegram/webhook/${id}`;
      const secretToken = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);

      // Set webhook with Telegram
      const telegramUrl = `https://api.telegram.org/bot${bot.token}/setWebhook`;
      const response = await fetch(telegramUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: secretToken
        })
      });

      const result = await response.json();
      if (!result.ok) {
        return res.status(400).json({ error: result.description });
      }

      // Save webhook configuration to our database
      await storage.createWebhook({
        botId: id,
        url: webhookUrl,
        secretToken,
        isActive: true
      });

      await storage.createLog({
        botId: id,
        level: "INFO",
        message: `Quick webhook setup completed: ${webhookUrl}`
      });

      res.json({ 
        success: true, 
        description: result.description, 
        webhookUrl,
        message: "Webhook设置成功！现在你的键盘和消息配置将在Telegram中正常工作。" 
      });
    } catch (error) {
      res.status(500).json({ 
        error: "Failed to setup webhook", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  app.post("/api/bots/:id/webhook", async (req, res) => {
    try {
      const { id } = req.params;
      let { url, secretToken } = req.body;
      
      const bot = await storage.getBot(id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }

      // If no URL provided, use our webhook endpoint
      if (!url) {
        const replotDomain = process.env.REPLIT_DOMAINS?.split(',')[0] || req.get('host');
        url = `https://${replotDomain}/api/telegram/webhook/${id}`;
      }

      // Set webhook with Telegram
      const telegramUrl = `https://api.telegram.org/bot${bot.token}/setWebhook`;
      const response = await fetch(telegramUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          secret_token: secretToken
        })
      });

      const result = await response.json();
      if (!result.ok) {
        return res.status(400).json({ error: result.description });
      }

      // Save webhook configuration
      await storage.createWebhook({
        botId: id,
        url,
        secretToken,
        isActive: true
      });

      await storage.createLog({
        botId: id,
        level: "INFO",
        message: `Webhook set to: ${url}`
      });

      res.json({ success: true, description: result.description, webhookUrl: url });
    } catch (error) {
      res.status(500).json({ 
        error: "Failed to set webhook", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // Delete Telegram webhook
  app.delete("/api/bots/:id/webhook", async (req, res) => {
    try {
      const { id } = req.params;
      
      const bot = await storage.getBot(id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }

      // Delete webhook from Telegram
      const telegramUrl = `https://api.telegram.org/bot${bot.token}/deleteWebhook`;
      const response = await fetch(telegramUrl, { method: "POST" });
      const result = await response.json();

      if (!result.ok) {
        return res.status(400).json({ error: result.description });
      }

      res.json({ success: true, description: result.description });
    } catch (error) {
      res.status(500).json({ 
        error: "Failed to delete webhook", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // Telegram webhook handler
  app.post("/api/telegram/webhook/:botId", async (req, res) => {
    try {
      const { botId } = req.params;
      const update = req.body;
      
      const bot = await storage.getBot(botId);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }

      // Log incoming webhook
      await storage.createLog({
        botId,
        level: "INFO",
        message: `Webhook received: ${update.update_id}`,
        details: JSON.stringify(update)
      });

      // Handle different types of updates
      if (update.message) {
        await handleMessage(bot, update.message);
      } else if (update.callback_query) {
        await handleCallbackQuery(bot, update.callback_query);
      }

      res.status(200).json({ ok: true });
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // Quick test keyboard - send to bot owner
  app.post("/api/keyboards/:keyboardId/test", async (req, res) => {
    try {
      const { keyboardId } = req.params;
      
      const keyboard = await storage.getKeyboard(keyboardId);
      if (!keyboard) {
        return res.status(404).json({ error: "Keyboard not found" });
      }

      const bot = await storage.getBot(keyboard.botId);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }

      // Get bot info to find the owner
      const telegramApiUrl = `https://api.telegram.org/bot${bot.token}/getMe`;
      const botInfoResponse = await fetch(telegramApiUrl);
      const botInfo = await botInfoResponse.json();
      
      if (!botInfo.ok) {
        return res.status(400).json({ error: "Invalid bot token" });
      }

      // For testing, we'll send to the bot's webhook test endpoint first
      // Then suggest user to send /start to the bot
      const username = botInfo.result.username || "your_bot";
      
      res.json({ 
        success: true,
        message: `🚀 键盘已就绪！请打开Telegram，找到你的机器人 @${username}，然后发送 /start 命令来看到键盘。`,
        botUsername: username
      });
    } catch (error) {
      res.status(500).json({ 
        error: "Test failed", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // Send message with keyboard
  app.post("/api/bots/:id/send-message", async (req, res) => {
    try {
      const { id } = req.params;
      const { chatId, text, keyboardId, parseMode } = req.body;
      
      const bot = await storage.getBot(id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }

      let replyMarkup = undefined;
      if (keyboardId) {
        const keyboard = await storage.getKeyboard(keyboardId);
        if (keyboard) {
          replyMarkup = { inline_keyboard: keyboard.buttons };
        }
      }

      const telegramUrl = `https://api.telegram.org/bot${bot.token}/sendMessage`;
      const response = await fetch(telegramUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: parseMode || "Markdown",
          reply_markup: replyMarkup
        })
      });

      const result = await response.json();
      if (!result.ok) {
        throw new Error(result.description);
      }

      await storage.createLog({
        botId: id,
        level: "INFO",
        message: `Message sent to chat ${chatId}`,
        details: text
      });

      res.json(result);
    } catch (error) {
      await storage.createLog({
        botId: req.params.id,
        level: "ERROR",
        message: `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
      res.status(500).json({ 
        error: "Failed to send message", 
        details: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  const httpServer = createServer(app);
  
  // Message handling functions
  async function handleMessage(bot: any, message: any) {
    try {
      const text = message.text || "";
      const chatId = message.chat.id;
      
      // Find matching message configuration
      const messages = await storage.getMessages(bot.id);
      
      for (const msgConfig of messages) {
        let matches = false;
        
        switch (msgConfig.triggerType) {
          case "command":
            matches = text.startsWith(msgConfig.command);
            break;
          case "keyword":
            matches = text.toLowerCase().includes(msgConfig.command.toLowerCase());
            break;
          case "regex":
            try {
              const regex = new RegExp(msgConfig.command, "i");
              matches = regex.test(text);
            } catch (e) {
              console.error("Invalid regex:", msgConfig.command);
            }
            break;
          case "photo":
            matches = !!message.photo;
            break;
          case "document":
            matches = !!message.document;
            break;
          case "voice":
            matches = !!message.voice;
            break;
          case "sticker":
            matches = !!message.sticker;
            break;
        }
        
        if (matches) {
          // Send response with keyboard if configured
          let replyMarkup = undefined;
          if (msgConfig.keyboardId) {
            const keyboard = await storage.getKeyboard(msgConfig.keyboardId);
            if (keyboard) {
              replyMarkup = { inline_keyboard: keyboard.buttons };
            }
          }
          
          const telegramUrl = `https://api.telegram.org/bot${bot.token}/sendMessage`;
          await fetch(telegramUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: msgConfig.responseText,
              parse_mode: msgConfig.parseMode || "Markdown",
              reply_markup: replyMarkup
            })
          });
          
          // Update bot message count
          await storage.updateBot(bot.id, {
            messageCount: (bot.messageCount || 0) + 1,
            lastActivity: new Date()
          });
          
          await storage.createLog({
            botId: bot.id,
            level: "INFO",
            message: `Auto-reply sent for trigger: ${msgConfig.command}`,
            details: `Response: ${msgConfig.responseText.substring(0, 100)}...`
          });
          
          break; // Only send first matching response
        }
      }
    } catch (error) {
      await storage.createLog({
        botId: bot.id,
        level: "ERROR",
        message: `Message handling error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }
  }
  
  async function handleCallbackQuery(bot: any, callbackQuery: any) {
    try {
      const chatId = callbackQuery.message.chat.id;
      const messageId = callbackQuery.message.message_id;
      const data = callbackQuery.callback_data;
      
      // Look for callback_query trigger messages
      const messages = await storage.getMessages(bot.id);
      const callbackMessage = messages.find(msg => 
        msg.triggerType === "callback_query" && msg.command === data
      );
      
      if (callbackMessage) {
        // Send response
        let replyMarkup = undefined;
        if (callbackMessage.keyboardId) {
          const keyboard = await storage.getKeyboard(callbackMessage.keyboardId);
          if (keyboard) {
            replyMarkup = { inline_keyboard: keyboard.buttons };
          }
        }
        
        const telegramUrl = `https://api.telegram.org/bot${bot.token}/sendMessage`;
        await fetch(telegramUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: callbackMessage.responseText,
            parse_mode: callbackMessage.parseMode || "Markdown",
            reply_markup: replyMarkup
          })
        });
      }
      
      // Answer callback query to remove loading state
      const answerUrl = `https://api.telegram.org/bot${bot.token}/answerCallbackQuery`;
      await fetch(answerUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callback_query_id: callbackQuery.id,
          text: "处理成功"
        })
      });
      
      await storage.createLog({
        botId: bot.id,
        level: "INFO",
        message: `Callback query handled: ${data}`,
        details: `Chat: ${chatId}, Message: ${messageId}`
      });
    } catch (error) {
      await storage.createLog({
        botId: bot.id,
        level: "ERROR",
        message: `Callback query error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }
  }
  return httpServer;
}
