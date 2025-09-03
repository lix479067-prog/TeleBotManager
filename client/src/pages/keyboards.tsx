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

interface ButtonData {
  text: string;
  type: "callback_data" | "url" | "inline_query" | "switch_inline_query_current_chat" | "web_app" | "login_url";
  value: string;
  row: number;
}

interface ButtonRow {
  id: string;
  buttons: ButtonData[];
}

export default function Keyboards() {
  const [showBuilder, setShowBuilder] = useState(false);
  const [keyboardName, setKeyboardName] = useState("");
  const [selectedBotId, setSelectedBotId] = useState("");
  const [buttonRows, setButtonRows] = useState<ButtonRow[]>([
    {
      id: '1',
      buttons: [{ text: "", type: "callback_data", value: "", row: 0 }]
    }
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
    setButtonRows([
      {
        id: '1',
        buttons: [{ text: "", type: "callback_data", value: "", row: 0 }]
      }
    ]);
    setShowBuilder(false);
  };

  const addButtonRow = () => {
    const newRowId = (buttonRows.length + 1).toString();
    setButtonRows([...buttonRows, {
      id: newRowId,
      buttons: [{ text: "", type: "callback_data", value: "", row: buttonRows.length }]
    }]);
  };

  const removeButtonRow = (rowId: string) => {
    setButtonRows(buttonRows.filter(row => row.id !== rowId));
  };

  const addButtonToRow = (rowId: string) => {
    const newButtonRows = buttonRows.map(row => {
      if (row.id === rowId) {
        return {
          ...row,
          buttons: [...row.buttons, { text: "", type: "callback_data" as ButtonData['type'], value: "", row: parseInt(rowId) - 1 }]
        };
      }
      return row;
    });
    setButtonRows(newButtonRows);
  };

  const removeButtonFromRow = (rowId: string, buttonIndex: number) => {
    const newButtonRows = buttonRows.map(row => {
      if (row.id === rowId) {
        return {
          ...row,
          buttons: row.buttons.filter((_, index) => index !== buttonIndex)
        };
      }
      return row;
    });
    setButtonRows(newButtonRows);
  };

  const updateButton = (rowId: string, buttonIndex: number, field: keyof ButtonData, value: string) => {
    const newButtonRows = buttonRows.map(row => {
      if (row.id === rowId) {
        const newButtons = [...row.buttons];
        if (field === 'type') {
          newButtons[buttonIndex] = { 
            ...newButtons[buttonIndex], 
            [field]: value as ButtonData['type']
          };
        } else {
          newButtons[buttonIndex] = { ...newButtons[buttonIndex], [field]: value };
        }
        return { ...row, buttons: newButtons };
      }
      return row;
    });
    setButtonRows(newButtonRows);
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

    // Validate and convert button rows
    const validButtonRows = buttonRows
      .map(row => row.buttons.filter(btn => btn.text && btn.value))
      .filter(row => row.length > 0);
    
    if (validButtonRows.length === 0) {
      toast({ 
        title: "错误", 
        description: "请至少添加一个有效按钮",
        variant: "destructive"
      });
      return;
    }

    // Convert to Telegram inline keyboard format
    const inlineKeyboard = validButtonRows.map(rowButtons => 
      rowButtons.map(btn => {
        const buttonData: any = { text: btn.text };
        switch (btn.type) {
          case "callback_data":
            buttonData.callback_data = btn.value;
            break;
          case "url":
            buttonData.url = btn.value;
            break;
          case "inline_query":
            buttonData.switch_inline_query = btn.value;
            break;
          case "switch_inline_query_current_chat":
            buttonData.switch_inline_query_current_chat = btn.value;
            break;
          case "web_app":
            buttonData.web_app = { url: btn.value };
            break;
          case "login_url":
            buttonData.login_url = { url: btn.value };
            break;
        }
        return buttonData;
      })
    );

    createKeyboardMutation.mutate({
      name: keyboardName,
      botId: selectedBotId,
      buttons: inlineKeyboard
    });
  };

  const generatePreviewKeyboard = () => {
    return buttonRows
      .map(row => row.buttons.filter(btn => btn.text && btn.value))
      .filter(row => row.length > 0)
      .map(rowButtons => 
        rowButtons.map(btn => {
          const buttonData: any = { text: btn.text };
          switch (btn.type) {
            case "callback_data":
              buttonData.callback_data = btn.value;
              break;
            case "url":
              buttonData.url = btn.value;
              break;
            case "inline_query":
              buttonData.switch_inline_query = btn.value;
              break;
            case "switch_inline_query_current_chat":
              buttonData.switch_inline_query_current_chat = btn.value;
              break;
            case "web_app":
              buttonData.web_app = { url: btn.value };
              break;
            case "login_url":
              buttonData.login_url = { url: btn.value };
              break;
          }
          return buttonData;
        })
      );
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
                  <h4 className="font-medium text-foreground">按钮布局</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={addButtonRow}
                    data-testid="button-add-row"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    添加行
                  </Button>
                </div>
                
                <div className="space-y-4">
                  {buttonRows.map((row, rowIndex) => (
                    <div key={row.id} className="border border-border rounded-lg p-4" data-testid={`button-row-${row.id}`}>
                      <div className="flex items-center justify-between mb-3">
                        <h5 className="text-sm font-medium text-foreground">第 {rowIndex + 1} 行</h5>
                        <div className="flex space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => addButtonToRow(row.id)}
                            data-testid={`button-add-to-row-${row.id}`}
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            按钮
                          </Button>
                          {buttonRows.length > 1 && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => removeButtonRow(row.id)}
                              data-testid={`button-remove-row-${row.id}`}
                            >
                              <Trash2 className="w-3 h-3 mr-1 text-destructive" />
                              删除行
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="space-y-3">
                        {row.buttons.map((button, buttonIndex) => (
                          <div key={buttonIndex} className="border border-muted rounded-md p-3" data-testid={`button-editor-${row.id}-${buttonIndex}`}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <Input 
                                placeholder="按钮文本"
                                value={button.text}
                                onChange={(e) => updateButton(row.id, buttonIndex, "text", e.target.value)}
                                data-testid={`input-button-text-${row.id}-${buttonIndex}`}
                              />
                              <Select 
                                value={button.type} 
                                onValueChange={(value) => updateButton(row.id, buttonIndex, "type", value)}
                              >
                                <SelectTrigger data-testid={`select-button-type-${row.id}-${buttonIndex}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="callback_data">回调数据</SelectItem>
                                  <SelectItem value="url">URL链接</SelectItem>
                                  <SelectItem value="inline_query">内联查询</SelectItem>
                                  <SelectItem value="switch_inline_query_current_chat">当前聊天内联</SelectItem>
                                  <SelectItem value="web_app">网页应用</SelectItem>
                                  <SelectItem value="login_url">登录链接</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="mt-3">
                              <Input 
                                placeholder={
                                  button.type === "url" || button.type === "web_app" || button.type === "login_url" 
                                    ? "https://example.com" : 
                                  button.type === "inline_query" || button.type === "switch_inline_query_current_chat" 
                                    ? "查询文本" : 
                                  "回调数据"
                                }
                                value={button.value}
                                onChange={(e) => updateButton(row.id, buttonIndex, "value", e.target.value)}
                                data-testid={`input-button-value-${row.id}-${buttonIndex}`}
                              />
                            </div>
                            {row.buttons.length > 1 && (
                              <div className="mt-3 flex justify-end">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => removeButtonFromRow(row.id, buttonIndex)}
                                  data-testid={`button-remove-${row.id}-${buttonIndex}`}
                                >
                                  <Trash2 className="w-3 h-3 mr-1 text-destructive" />
                                  删除
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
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
                
                <div className="space-y-2 max-w-sm">
                  {generatePreviewKeyboard().length > 0 ? (
                    <div className="space-y-2">
                      {generatePreviewKeyboard().map((buttonRow, rowIndex) => (
                        <div key={rowIndex} className="flex flex-wrap gap-2" data-testid={`preview-row-${rowIndex}`}>
                          {buttonRow.map((btn, buttonIndex) => (
                            <Button 
                              key={buttonIndex}
                              variant="outline" 
                              size="sm" 
                              className="flex-1 min-w-0 justify-center"
                              data-testid={`preview-button-${rowIndex}-${buttonIndex}`}
                            >
                              {btn.text}
                            </Button>
                          ))}
                        </div>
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
                      inline_keyboard: generatePreviewKeyboard()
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
