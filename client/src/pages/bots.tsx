import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Bot, Settings, Trash2, Plus } from "lucide-react";
import type { Bot as BotType, InsertBot } from "@shared/schema";

export default function Bots() {
  const [showAddForm, setShowAddForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bots = [], isLoading } = useQuery<BotType[]>({
    queryKey: ["/api/bots"],
  });

  const createBotMutation = useMutation({
    mutationFn: async (data: InsertBot) => {
      const response = await apiRequest("POST", "/api/bots", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      toast({ title: "成功", description: "机器人添加成功" });
      setShowAddForm(false);
    },
    onError: (error: any) => {
      toast({ 
        title: "错误", 
        description: error.message || "添加机器人失败",
        variant: "destructive"
      });
    },
  });

  const deleteBotMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/bots/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      toast({ title: "成功", description: "机器人删除成功" });
    },
    onError: () => {
      toast({ 
        title: "错误", 
        description: "删除机器人失败",
        variant: "destructive"
      });
    },
  });

  const toggleBotStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await apiRequest("PATCH", `/api/bots/${id}`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      toast({ title: "成功", description: "机器人状态更新成功" });
    },
    onError: () => {
      toast({ 
        title: "错误", 
        description: "更新机器人状态失败",
        variant: "destructive"
      });
    },
  });

  const validateBotMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("POST", `/api/bots/${id}/validate`);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      toast({ 
        title: "验证成功", 
        description: `机器人 @${data.username} 连接正常` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "验证失败", 
        description: error.message || "无法连接到机器人",
        variant: "destructive"
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: InsertBot = {
      name: formData.get("name") as string,
      username: formData.get("username") as string,
      token: formData.get("token") as string,
      description: formData.get("description") as string,
    };
    createBotMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-muted rounded-lg"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">机器人管理</h2>
          <p className="text-muted-foreground">添加和配置您的 Telegram 机器人</p>
        </div>
        <Button 
          onClick={() => setShowAddForm(!showAddForm)}
          data-testid="button-add-bot"
        >
          <Plus className="w-4 h-4 mr-2" />
          添加新机器人
        </Button>
      </div>

      {/* Add Bot Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>连接新机器人</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" data-testid="form-add-bot">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">机器人名称</Label>
                  <Input 
                    id="name" 
                    name="name" 
                    placeholder="输入机器人名称" 
                    required 
                    data-testid="input-bot-name"
                  />
                </div>
                <div>
                  <Label htmlFor="username">机器人用户名</Label>
                  <Input 
                    id="username" 
                    name="username" 
                    placeholder="@your_bot_username" 
                    required 
                    data-testid="input-bot-username"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="token">Bot Token</Label>
                <Input 
                  id="token" 
                  name="token" 
                  type="password" 
                  placeholder="1234567890:XXXXXXXXXXXXXXXXXXXXXXXXXX" 
                  required 
                  data-testid="input-bot-token"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  从 @BotFather 获取的机器人令牌
                </p>
              </div>
              <div>
                <Label htmlFor="description">描述</Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  placeholder="描述机器人的用途..." 
                  rows={3} 
                  data-testid="input-bot-description"
                />
              </div>
              <div className="flex justify-end space-x-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddForm(false)}
                  data-testid="button-cancel-add-bot"
                >
                  取消
                </Button>
                <Button 
                  type="submit" 
                  disabled={createBotMutation.isPending}
                  data-testid="button-submit-add-bot"
                >
                  {createBotMutation.isPending ? "连接中..." : "连接机器人"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Existing Bots */}
      <div className="space-y-4">
        {bots.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">暂无机器人，点击上方按钮添加第一个机器人</p>
            </CardContent>
          </Card>
        ) : (
          bots.map((bot) => (
            <Card key={bot.id} data-testid={`bot-card-${bot.id}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                      <Bot className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-foreground">{bot.name}</h4>
                      <p className="text-sm text-muted-foreground">@{bot.username}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Badge 
                      variant={bot.isActive ? "default" : "secondary"}
                      className="cursor-pointer"
                      onClick={() => toggleBotStatusMutation.mutate({ 
                        id: bot.id, 
                        isActive: !bot.isActive 
                      })}
                    >
                      {bot.isActive ? "在线" : "离线"}
                    </Badge>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => validateBotMutation.mutate(bot.id)}
                      disabled={validateBotMutation.isPending}
                      data-testid={`button-validate-${bot.id}`}
                      title="验证机器人连接"
                    >
                      <Settings className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => deleteBotMutation.mutate(bot.id)}
                      disabled={deleteBotMutation.isPending}
                      data-testid={`button-delete-${bot.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">消息数</p>
                    <p className="font-semibold text-foreground">{bot.messageCount || 0}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">错误率</p>
                    <p className="font-semibold text-foreground">{bot.errorRate || "0%"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">最后活动</p>
                    <p className="font-semibold text-foreground">
                      {bot.lastActivity ? new Date(bot.lastActivity).toLocaleString() : "从未"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">创建时间</p>
                    <p className="font-semibold text-foreground">
                      {bot.createdAt ? new Date(bot.createdAt).toLocaleDateString() : "未知"}
                    </p>
                  </div>
                </div>
                {bot.description && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-sm text-muted-foreground">{bot.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
