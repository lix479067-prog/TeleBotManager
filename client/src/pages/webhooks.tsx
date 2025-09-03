import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Save, TestTube, Eye, Link, Zap, Plus } from "lucide-react";
import type { Bot, Webhook, InsertWebhook } from "@shared/schema";

const webhookEvents = [
  { id: "message", name: "消息事件", description: "接收用户消息" },
  { id: "callback_query", name: "回调查询", description: "内联键盘回调" },
  { id: "edited_message", name: "编辑消息", description: "消息编辑事件" },
  { id: "inline_query", name: "内联查询", description: "内联查询事件" },
  { id: "chosen_inline_result", name: "内联结果", description: "选择内联结果" },
];

export default function Webhooks() {
  const [selectedBotId, setSelectedBotId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showQuickSetup, setShowQuickSetup] = useState(false);
  const [formData, setFormData] = useState({
    url: "",
    secretToken: "",
    isActive: true,
    maxConnections: 40,
    timeout: 30,
    retryCount: 3,
    events: ["message", "callback_query"]
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bots = [] } = useQuery<Bot[]>({
    queryKey: ["/api/bots"],
  });

  const { data: webhooks = [], isLoading } = useQuery<Webhook[]>({
    queryKey: ["/api/webhooks"],
  });

  const createWebhookMutation = useMutation({
    mutationFn: async (data: InsertWebhook) => {
      const response = await apiRequest("POST", "/api/webhooks", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ title: "成功", description: "Webhook 配置保存成功" });
    },
    onError: (error: any) => {
      toast({ 
        title: "错误", 
        description: error.message || "保存 Webhook 配置失败",
        variant: "destructive"
      });
    },
  });

  const quickSetupMutation = useMutation({
    mutationFn: async (botId: string) => {
      const response = await apiRequest("POST", `/api/bots/${botId}/setup-webhook`);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ 
        title: "成功！", 
        description: data.message || "Webhook设置成功，你的键盘现在可以在Telegram中正常工作了！" 
      });
      setShowQuickSetup(false);
    },
    onError: (error: any) => {
      toast({ 
        title: "设置失败", 
        description: error.message || "快速设置Webhook失败",
        variant: "destructive"
      });
    },
  });

  const testWebhookMutation = useMutation({
    mutationFn: async (url: string) => {
      const response = await apiRequest("POST", "/api/test-api", {
        url,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        requestBody: JSON.stringify({ test: true })
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.status < 400) {
        toast({ title: "成功", description: "Webhook 连接测试成功" });
      } else {
        toast({ 
          title: "测试失败", 
          description: `状态码: ${data.status}`,
          variant: "destructive"
        });
      }
    },
    onError: () => {
      toast({ 
        title: "错误", 
        description: "Webhook 连接测试失败",
        variant: "destructive"
      });
    },
  });

  const generateSecretToken = () => {
    const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
    setFormData({ ...formData, secretToken: token });
  };

  const handleEventChange = (eventId: string, checked: boolean) => {
    if (checked) {
      setFormData({ 
        ...formData, 
        events: [...formData.events, eventId] 
      });
    } else {
      setFormData({ 
        ...formData, 
        events: formData.events.filter(e => e !== eventId) 
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedBotId || !formData.url) {
      toast({ 
        title: "错误", 
        description: "请选择机器人并填写 Webhook URL",
        variant: "destructive"
      });
      return;
    }

    createWebhookMutation.mutate({
      botId: selectedBotId,
      url: formData.url,
      secretToken: formData.secretToken,
      isActive: formData.isActive,
      maxConnections: formData.maxConnections,
      timeout: formData.timeout,
      retryCount: formData.retryCount,
      events: formData.events
    });
  };

  const handleTestConnection = () => {
    if (!formData.url) {
      toast({ 
        title: "错误", 
        description: "请先填写 Webhook URL",
        variant: "destructive"
      });
      return;
    }
    testWebhookMutation.mutate(formData.url);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-96 bg-muted rounded-lg"></div>
          <div className="h-48 bg-muted rounded-lg"></div>
        </div>
      </div>
    );
  }

  const botWebhooks = webhooks.filter(w => !selectedBotId || w.botId === selectedBotId);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Webhook 配置</h2>
          <p className="text-muted-foreground">配置机器人的 Webhook 接收端点，让键盘和消息在 Telegram 中正常工作</p>
        </div>
        <div className="flex space-x-2">
          <Button 
            variant="outline"
            onClick={() => setShowQuickSetup(!showQuickSetup)}
            data-testid="button-quick-setup"
          >
            <Zap className="w-4 h-4 mr-2" />
            一键设置
          </Button>
          <Button 
            onClick={() => setShowForm(!showForm)}
            data-testid="button-add-webhook"
          >
            <Plus className="w-4 h-4 mr-2" />
            手动配置
          </Button>
        </div>
      </div>

      {/* Quick Setup Card */}
      {showQuickSetup && (
        <Card className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950">
          <CardHeader>
            <CardTitle className="flex items-center text-green-700 dark:text-green-300">
              <Zap className="w-5 h-5 mr-2" />
              快速设置 Webhook
            </CardTitle>
            <p className="text-green-600 dark:text-green-400 text-sm">
              一键连接你的机器人，让刚创建的键盘和消息配置立即在 Telegram 中生效！
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="quick-bot-select">选择要连接的机器人</Label>
                <Select value={selectedBotId} onValueChange={setSelectedBotId}>
                  <SelectTrigger data-testid="select-quick-setup-bot">
                    <SelectValue placeholder="选择机器人" />
                  </SelectTrigger>
                  <SelectContent>
                    {bots.filter(bot => bot.isActive).map((bot) => (
                      <SelectItem key={bot.id} value={bot.id}>
                        {bot.name} {bot.token ? "✅" : "⚠️"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex space-x-3">
                <Button 
                  onClick={() => selectedBotId && quickSetupMutation.mutate(selectedBotId)}
                  disabled={!selectedBotId || quickSetupMutation.isPending}
                  className="bg-green-600 hover:bg-green-700 text-white"
                  data-testid="button-quick-setup-webhook"
                >
                  {quickSetupMutation.isPending ? (
                    <>设置中...</>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      立即连接！
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setShowQuickSetup(false)}
                >
                  取消
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Manual Webhook Settings */}
      {showForm && (
        <Card>
        <CardHeader>
          <CardTitle>Webhook 设置</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" data-testid="form-webhook">
            <div>
              <Label htmlFor="bot-select">选择机器人</Label>
              <Select value={selectedBotId} onValueChange={setSelectedBotId}>
                <SelectTrigger data-testid="select-webhook-bot">
                  <SelectValue placeholder="选择要配置的机器人" />
                </SelectTrigger>
                <SelectContent>
                  {bots.map((bot) => (
                    <SelectItem key={bot.id} value={bot.id}>
                      {bot.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <Input 
                  id="webhook-url"
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({...formData, url: e.target.value})}
                  placeholder="https://your-domain.com/webhook"
                  required
                  data-testid="input-webhook-url"
                />
              </div>
              <div>
                <Label htmlFor="status">状态</Label>
                <Select 
                  value={formData.isActive ? "enabled" : "disabled"} 
                  onValueChange={(value) => setFormData({...formData, isActive: value === "enabled"})}
                >
                  <SelectTrigger data-testid="select-webhook-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="enabled">启用</SelectItem>
                    <SelectItem value="disabled">禁用</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="secret-token">Secret Token</Label>
              <div className="flex space-x-2">
                <Input 
                  id="secret-token"
                  type="password"
                  value={formData.secretToken}
                  onChange={(e) => setFormData({...formData, secretToken: e.target.value})}
                  placeholder="可选的安全令牌"
                  data-testid="input-secret-token"
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={generateSecretToken}
                  data-testid="button-generate-token"
                >
                  生成
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="max-connections">最大连接数</Label>
                <Input 
                  id="max-connections"
                  type="number"
                  value={formData.maxConnections}
                  onChange={(e) => setFormData({...formData, maxConnections: parseInt(e.target.value)})}
                  min="1"
                  max="100"
                  data-testid="input-max-connections"
                />
              </div>
              <div>
                <Label htmlFor="timeout">超时时间 (秒)</Label>
                <Input 
                  id="timeout"
                  type="number"
                  value={formData.timeout}
                  onChange={(e) => setFormData({...formData, timeout: parseInt(e.target.value)})}
                  min="1"
                  max="60"
                  data-testid="input-timeout"
                />
              </div>
              <div>
                <Label htmlFor="retry-count">重试次数</Label>
                <Input 
                  id="retry-count"
                  type="number"
                  value={formData.retryCount}
                  onChange={(e) => setFormData({...formData, retryCount: parseInt(e.target.value)})}
                  min="1"
                  max="10"
                  data-testid="input-retry-count"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleTestConnection}
                disabled={testWebhookMutation.isPending}
                data-testid="button-test-webhook"
              >
                <TestTube className="w-4 h-4 mr-2" />
                测试连接
              </Button>
              <Button 
                type="submit"
                disabled={createWebhookMutation.isPending}
                data-testid="button-save-webhook"
              >
                <Save className="w-4 h-4 mr-2" />
                保存设置
              </Button>
            </div>
          </form>
        </CardContent>
        </Card>
      )}

      {/* Webhook Events */}
      <Card>
        <CardHeader>
          <CardTitle>事件监听</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {webhookEvents.map((event) => (
              <div 
                key={event.id}
                className="flex items-center space-x-3 p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                data-testid={`webhook-event-${event.id}`}
              >
                <Checkbox 
                  id={event.id}
                  checked={formData.events.includes(event.id)}
                  onCheckedChange={(checked) => handleEventChange(event.id, checked as boolean)}
                />
                <div>
                  <Label htmlFor={event.id} className="font-medium text-foreground cursor-pointer">
                    {event.name}
                  </Label>
                  <p className="text-sm text-muted-foreground">{event.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Existing Webhooks */}
      {botWebhooks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>已配置的 Webhooks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {botWebhooks.map((webhook) => {
                const bot = bots.find(b => b.id === webhook.botId);
                return (
                  <div 
                    key={webhook.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg"
                    data-testid={`webhook-item-${webhook.id}`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <Link className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{webhook.url}</p>
                        <p className="text-sm text-muted-foreground">
                          {bot?.name} • {webhook.events?.length || 0} 个事件
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span 
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          webhook.isActive 
                            ? "bg-secondary/10 text-secondary" 
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {webhook.isActive ? "启用" : "禁用"}
                      </span>
                      <Button variant="ghost" size="sm" data-testid={`button-view-webhook-${webhook.id}`}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
