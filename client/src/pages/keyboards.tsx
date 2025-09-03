import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Trash2, Save, Keyboard } from "lucide-react";
import type { Bot, Keyboard as KeyboardType, InsertKeyboard } from "@shared/schema";

interface ButtonRow {
  text: string;
  type: "callback_data" | "url" | "inline_query";
  value: string;
}

export default function Keyboards() {
  const [showBuilder, setShowBuilder] = useState(false);
  const [keyboardName, setKeyboardName] = useState("");
  const [selectedBotId, setSelectedBotId] = useState("");
  const [buttons, setButtons] = useState<ButtonRow[]>([
    { text: "", type: "callback_data", value: "" }
  ]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bots = [] } = useQuery<Bot[]>({
    queryKey: ["/api/bots"],
  });

  const { data: keyboards = [], isLoading } = useQuery<KeyboardType[]>({
    queryKey: ["/api/keyboards"],
  });

  const createKeyboardMutation = useMutation({
    mutationFn: async (data: InsertKeyboard) => {
      const response = await apiRequest("POST", "/api/keyboards", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/keyboards"] });
      toast({ title: "成功", description: "键盘创建成功" });
      resetForm();
    },
    onError: (error: any) => {
      toast({ 
        title: "错误", 
        description: error.message || "创建键盘失败",
        variant: "destructive"
      });
    },
  });

  const deleteKeyboardMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/keyboards/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/keyboards"] });
      toast({ title: "成功", description: "键盘删除成功" });
    },
  });

  const resetForm = () => {
    setKeyboardName("");
    setSelectedBotId("");
    setButtons([{ text: "", type: "callback_data", value: "" }]);
    setShowBuilder(false);
  };

  const addButton = () => {
    setButtons([...buttons, { text: "", type: "callback_data", value: "" }]);
  };

  const removeButton = (index: number) => {
    setButtons(buttons.filter((_, i) => i !== index));
  };

  const updateButton = (index: number, field: keyof ButtonRow, value: string) => {
    const newButtons = [...buttons];
    newButtons[index] = { ...newButtons[index], [field]: value };
    setButtons(newButtons);
  };

  const handleSave = () => {
    if (!keyboardName || !selectedBotId) {
      toast({ 
        title: "错误", 
        description: "请填写键盘名称和选择机器人",
        variant: "destructive"
      });
      return;
    }

    const validButtons = buttons.filter(btn => btn.text && btn.value);
    if (validButtons.length === 0) {
      toast({ 
        title: "错误", 
        description: "请至少添加一个有效按钮",
        variant: "destructive"
      });
      return;
    }

    // Convert to Telegram inline keyboard format
    const inlineKeyboard = [validButtons.map(btn => ({
      text: btn.text,
      ...(btn.type === "callback_data" ? { callback_data: btn.value } : 
          btn.type === "url" ? { url: btn.value } : 
          { switch_inline_query: btn.value })
    }))];

    createKeyboardMutation.mutate({
      name: keyboardName,
      botId: selectedBotId,
      buttons: inlineKeyboard
    });
  };

  const generatePreviewKeyboard = () => {
    const validButtons = buttons.filter(btn => btn.text && btn.value);
    return validButtons.map(btn => ({
      text: btn.text,
      ...(btn.type === "callback_data" ? { callback_data: btn.value } : 
          btn.type === "url" ? { url: btn.value } : 
          { switch_inline_query: btn.value })
    }));
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 bg-muted rounded-lg"></div>
            <div className="h-96 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">内联键盘配置</h2>
          <p className="text-muted-foreground">创建和管理机器人的内联键盘</p>
        </div>
        <Button 
          onClick={() => setShowBuilder(!showBuilder)}
          data-testid="button-create-keyboard"
        >
          <Plus className="w-4 h-4 mr-2" />
          创建键盘
        </Button>
      </div>

      {showBuilder && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Keyboard Builder */}
          <Card>
            <CardHeader>
              <CardTitle>键盘构建器</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="keyboard-name">键盘名称</Label>
                <Input 
                  id="keyboard-name"
                  value={keyboardName}
                  onChange={(e) => setKeyboardName(e.target.value)}
                  placeholder="主菜单"
                  data-testid="input-keyboard-name"
                />
              </div>
              
              <div>
                <Label htmlFor="bot-select">关联机器人</Label>
                <Select value={selectedBotId} onValueChange={setSelectedBotId}>
                  <SelectTrigger data-testid="select-bot">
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

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-foreground">按钮编辑</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={addButton}
                    data-testid="button-add-button"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    添加按钮
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {buttons.map((button, index) => (
                    <div key={index} className="border border-border rounded-lg p-3" data-testid={`button-editor-${index}`}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Input 
                          placeholder="按钮文本"
                          value={button.text}
                          onChange={(e) => updateButton(index, "text", e.target.value)}
                          data-testid={`input-button-text-${index}`}
                        />
                        <Select 
                          value={button.type} 
                          onValueChange={(value: "callback_data" | "url" | "inline_query") => 
                            updateButton(index, "type", value)
                          }
                        >
                          <SelectTrigger data-testid={`select-button-type-${index}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="callback_data">回调数据</SelectItem>
                            <SelectItem value="url">URL链接</SelectItem>
                            <SelectItem value="inline_query">内联查询</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="mt-3">
                        <Input 
                          placeholder={
                            button.type === "url" ? "https://example.com" : 
                            button.type === "inline_query" ? "查询文本" : 
                            "回调数据"
                          }
                          value={button.value}
                          onChange={(e) => updateButton(index, "value", e.target.value)}
                          data-testid={`input-button-value-${index}`}
                        />
                      </div>
                      <div className="mt-3 flex justify-end">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => removeButton(index)}
                          data-testid={`button-remove-${index}`}
                        >
                          <Trash2 className="w-4 h-4 mr-1 text-destructive" />
                          删除
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border">
                <div className="flex space-x-3">
                  <Button 
                    variant="outline" 
                    onClick={resetForm}
                    data-testid="button-cancel-keyboard"
                  >
                    取消
                  </Button>
                  <Button 
                    onClick={handleSave}
                    disabled={createKeyboardMutation.isPending}
                    data-testid="button-save-keyboard"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    保存键盘配置
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Keyboard Preview */}
          <Card>
            <CardHeader>
              <CardTitle>预览</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/30 rounded-lg p-4 mb-4">
                <div className="bg-primary text-primary-foreground rounded-2xl rounded-bl-sm p-3 mb-3 inline-block max-w-xs">
                  <p className="text-sm">欢迎使用我们的客服机器人！请选择您需要的服务：</p>
                </div>
                
                <div className="space-y-2 max-w-xs">
                  {generatePreviewKeyboard().length > 0 ? (
                    <div className="grid grid-cols-1 gap-2">
                      {generatePreviewKeyboard().map((btn, index) => (
                        <Button 
                          key={index}
                          variant="outline" 
                          size="sm" 
                          className="justify-start"
                          data-testid={`preview-button-${index}`}
                        >
                          {btn.text}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">添加按钮以查看预览</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-foreground mb-2">JSON 输出</h4>
                <div className="bg-muted p-3 rounded-lg text-sm font-mono text-muted-foreground overflow-auto">
                  <pre data-testid="json-output">
                    {JSON.stringify({
                      inline_keyboard: generatePreviewKeyboard().length > 0 ? 
                        [generatePreviewKeyboard()] : []
                    }, null, 2)}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Existing Keyboards */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">已创建的键盘</h3>
        {keyboards.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Keyboard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">暂无键盘，点击上方按钮创建第一个键盘</p>
            </CardContent>
          </Card>
        ) : (
          keyboards.map((keyboard) => {
            const bot = bots.find(b => b.id === keyboard.botId);
            return (
              <Card key={keyboard.id} data-testid={`keyboard-card-${keyboard.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-foreground">{keyboard.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        关联机器人: {bot?.name || "未知"}
                      </p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => deleteKeyboardMutation.mutate(keyboard.id)}
                      disabled={deleteKeyboardMutation.isPending}
                      data-testid={`button-delete-keyboard-${keyboard.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">按钮配置:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {keyboard.buttons?.[0]?.map((btn: any, index: number) => (
                        <div 
                          key={index}
                          className="border border-border rounded p-2 text-sm"
                          data-testid={`keyboard-button-${keyboard.id}-${index}`}
                        >
                          <div className="font-medium">{btn.text}</div>
                          <div className="text-xs text-muted-foreground">
                            {btn.callback_data ? `回调: ${btn.callback_data}` :
                             btn.url ? `链接: ${btn.url}` :
                             btn.switch_inline_query ? `查询: ${btn.switch_inline_query}` : ""}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
