import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Edit, Trash2, Save, MessageSquare } from "lucide-react";
import type { Bot, Message, Keyboard, InsertMessage } from "@shared/schema";

export default function Messages() {
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    command: "",
    triggerType: "command",
    responseText: "",
    parseMode: "Markdown",
    botId: "",
    keyboardId: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bots = [] } = useQuery<Bot[]>({
    queryKey: ["/api/bots"],
  });

  const { data: keyboards = [] } = useQuery<Keyboard[]>({
    queryKey: ["/api/keyboards"],
  });

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages"],
  });

  const createMessageMutation = useMutation({
    mutationFn: async (data: InsertMessage) => {
      const response = await apiRequest("POST", "/api/messages", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      toast({ title: "成功", description: "消息配置保存成功" });
      resetForm();
    },
    onError: (error: any) => {
      toast({ 
        title: "错误", 
        description: error.message || "保存消息配置失败",
        variant: "destructive"
      });
    },
  });

  const updateMessageMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Message> }) => {
      const response = await apiRequest("PATCH", `/api/messages/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      toast({ title: "成功", description: "消息配置更新成功" });
      resetForm();
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/messages/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      toast({ title: "成功", description: "消息配置删除成功" });
    },
  });

  const resetForm = () => {
    setFormData({
      command: "",
      triggerType: "command",
      responseText: "",
      parseMode: "Markdown",
      botId: "",
      keyboardId: ""
    });
    setEditingMessage(null);
    setShowForm(false);
  };

  const handleEdit = (message: Message) => {
    setEditingMessage(message);
    setFormData({
      command: message.command,
      triggerType: message.triggerType,
      responseText: message.responseText,
      parseMode: message.parseMode || "Markdown",
      botId: message.botId || "",
      keyboardId: message.keyboardId || ""
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.command || !formData.responseText || !formData.botId) {
      toast({ 
        title: "错误", 
        description: "请填写所有必填字段",
        variant: "destructive"
      });
      return;
    }

    const data: InsertMessage = {
      command: formData.command,
      triggerType: formData.triggerType,
      responseText: formData.responseText,
      parseMode: formData.parseMode,
      botId: formData.botId,
      keyboardId: (formData.keyboardId && formData.keyboardId !== "none") ? formData.keyboardId : undefined
    };

    if (editingMessage) {
      updateMessageMutation.mutate({ id: editingMessage.id, data });
    } else {
      createMessageMutation.mutate(data);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="h-96 bg-muted rounded-lg"></div>
            <div className="lg:col-span-2 h-96 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">消息和命令配置</h2>
          <p className="text-muted-foreground">设置机器人的自动回复和命令响应</p>
        </div>
        <Button 
          onClick={() => setShowForm(!showForm)}
          data-testid="button-add-message"
        >
          <Plus className="w-4 h-4 mr-2" />
          添加消息配置
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Commands List */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>命令列表</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {messages.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">暂无命令配置</p>
                ) : (
                  messages.map((message) => {
                    const bot = bots.find(b => b.id === message.botId);
                    return (
                      <div 
                        key={message.id}
                        className="p-3 rounded-lg border border-border hover:bg-muted/50 cursor-pointer transition-colors"
                        data-testid={`message-item-${message.id}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">{message.command}</p>
                            <p className="text-sm text-muted-foreground">
                              {bot?.name || "未知机器人"} • {message.triggerType}
                            </p>
                          </div>
                          <div className="flex space-x-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleEdit(message)}
                              data-testid={`button-edit-message-${message.id}`}
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => deleteMessageMutation.mutate(message.id)}
                              disabled={deleteMessageMutation.isPending}
                              data-testid={`button-delete-message-${message.id}`}
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Message Editor */}
        <div className="lg:col-span-2">
          {showForm ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  {editingMessage ? "编辑消息配置" : "添加消息配置"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4" data-testid="form-message">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="command">命令/关键词</Label>
                      <Input 
                        id="command"
                        value={formData.command}
                        onChange={(e) => setFormData({...formData, command: e.target.value})}
                        placeholder="/start"
                        required
                        data-testid="input-command"
                      />
                    </div>
                    <div>
                      <Label htmlFor="trigger-type">触发类型</Label>
                      <Select 
                        value={formData.triggerType} 
                        onValueChange={(value) => setFormData({...formData, triggerType: value})}
                      >
                        <SelectTrigger data-testid="select-trigger-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="command">命令</SelectItem>
                          <SelectItem value="keyword">关键词</SelectItem>
                          <SelectItem value="regex">正则表达式</SelectItem>
                          <SelectItem value="callback_query">内联按钮回调</SelectItem>
                          <SelectItem value="photo">图片消息</SelectItem>
                          <SelectItem value="document">文档消息</SelectItem>
                          <SelectItem value="voice">语音消息</SelectItem>
                          <SelectItem value="sticker">贴纸消息</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="bot-select">关联机器人</Label>
                    <Select 
                      value={formData.botId} 
                      onValueChange={(value) => setFormData({...formData, botId: value})}
                    >
                      <SelectTrigger data-testid="select-message-bot">
                        <SelectValue placeholder="选择机器人" />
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
                  
                  <div>
                    <Label htmlFor="response-text">回复消息</Label>
                    <Textarea 
                      id="response-text"
                      value={formData.responseText}
                      onChange={(e) => setFormData({...formData, responseText: e.target.value})}
                      rows={6}
                      placeholder="输入回复消息..."
                      required
                      data-testid="textarea-response"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="parse-mode">解析模式</Label>
                      <Select 
                        value={formData.parseMode} 
                        onValueChange={(value) => setFormData({...formData, parseMode: value})}
                      >
                        <SelectTrigger data-testid="select-parse-mode">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Markdown">Markdown</SelectItem>
                          <SelectItem value="HTML">HTML</SelectItem>
                          <SelectItem value="MarkdownV2">Markdown V2</SelectItem>
                          <SelectItem value="None">纯文本</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="keyboard-select">内联键盘 (可选)</Label>
                      <Select 
                        value={formData.keyboardId} 
                        onValueChange={(value) => setFormData({...formData, keyboardId: value})}
                      >
                        <SelectTrigger data-testid="select-keyboard">
                          <SelectValue placeholder="选择键盘" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">无</SelectItem>
                          {keyboards
                            .filter(k => k.botId === formData.botId)
                            .map((keyboard) => (
                              <SelectItem key={keyboard.id} value={keyboard.id}>
                                {keyboard.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={resetForm}
                      data-testid="button-cancel-message"
                    >
                      取消
                    </Button>
                    <Button 
                      type="submit"
                      disabled={createMessageMutation.isPending || updateMessageMutation.isPending}
                      data-testid="button-save-message"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      保存配置
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  选择左侧的命令进行编辑，或点击上方按钮添加新的消息配置
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
