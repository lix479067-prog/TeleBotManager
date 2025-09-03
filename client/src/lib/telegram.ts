export interface TelegramBotInfo {
  id: number;
  is_bot: boolean;
  first_name: string;
  username: string;
  can_join_groups: boolean;
  can_read_all_group_messages: boolean;
  supports_inline_queries: boolean;
}

export interface TelegramApiResponse<T> {
  ok: boolean;
  result: T;
  description?: string;
}

export class TelegramBot {
  private token: string;
  private baseUrl: string;

  constructor(token: string) {
    this.token = token;
    this.baseUrl = `https://api.telegram.org/bot${token}`;
  }

  async getMe(): Promise<TelegramBotInfo> {
    const response = await fetch(`${this.baseUrl}/getMe`);
    const data: TelegramApiResponse<TelegramBotInfo> = await response.json();
    
    if (!data.ok) {
      throw new Error(data.description || "Failed to get bot info");
    }
    
    return data.result;
  }

  async setWebhook(url: string, secretToken?: string): Promise<boolean> {
    const params = new URLSearchParams({
      url,
      ...(secretToken && { secret_token: secretToken })
    });

    const response = await fetch(`${this.baseUrl}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params
    });
    
    const data: TelegramApiResponse<boolean> = await response.json();
    return data.ok;
  }

  async deleteWebhook(): Promise<boolean> {
    const response = await fetch(`${this.baseUrl}/deleteWebhook`, {
      method: "POST"
    });
    
    const data: TelegramApiResponse<boolean> = await response.json();
    return data.ok;
  }

  async sendMessage(chatId: string, text: string, replyMarkup?: any): Promise<boolean> {
    const body = {
      chat_id: chatId,
      text,
      ...(replyMarkup && { reply_markup: replyMarkup })
    };

    const response = await fetch(`${this.baseUrl}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    
    const data: TelegramApiResponse<any> = await response.json();
    return data.ok;
  }
}

export function validateBotToken(token: string): boolean {
  // Basic validation for Telegram bot token format
  const tokenRegex = /^\d+:[A-Za-z0-9_-]{35}$/;
  return tokenRegex.test(token);
}
