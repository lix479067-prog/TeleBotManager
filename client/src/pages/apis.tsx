import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Header } from "@/components/header";
import { Plus, Trash2, Edit, TestTube, Save, Plug } from "lucide-react";
import type { Api, InsertApi } from "@shared/schema";

export default function Apis() {
  const [showForm, setShowForm] = useState(false);
  const [editingApi, setEditingApi] = useState<Api | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    method: "GET",
    url: "",
    authType: "none",
    authValue: "",
    headers: "{}",
    requestBody: "",
    enableCaching: false,
    enableLogging: true
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: apis = [], isLoading } = useQuery<Api[]>({
    queryKey: ["/api/apis"],
  });

  const createApiMutation = useMutation({
    mutationFn: async (data: InsertApi) => {
      const response = await apiRequest("POST", "/api/apis", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/apis"] });
      toast({ title: "成功", description: "API 配置保存成功" });
      resetForm();
    },
    onError: (error: any) => {
      toast({ 
        title: "错误", 
        description: error.message || "保存 API 配置失败",
        variant: "destructive"
      });
    },
  });

  const updateApiMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Api> }) => {
      const response = await apiRequest("PATCH", `/api/apis/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/apis"] });
      toast({ title: "成功", description: "API 配置更新成功" });
      resetForm();
    },
  });

  const deleteApiMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/apis/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/apis"] });
      toast({ title: "成功", description: "API 配置删除成功" });
    },
  });

  const testApiMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/test-api", data);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.status < 400) {
        toast({ title: "成功", description: "API 测试成功" });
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
        description: "API 测试失败",
        variant: "destructive"
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      method: "GET",
      url: "",
      authType: "none",
      authValue: "",
      headers: "{}",
      requestBody: "",
      enableCaching: false,
      enableLogging: true
    });
    setEditingApi(null);
    setShowForm(false);
  };

  const handleEdit = (api: Api) => {
    setEditingApi(api);
    setFormData({
      name: api.name,
      method: api.method,
      url: api.url,
      authType: api.authType || "none",
      authValue: api.authValue || "",
      headers: JSON.stringify(api.headers || {}, null, 2),
      requestBody: api.requestBody || "",
      enableCaching: api.enableCaching || false,
      enableLogging: api.enableLogging !== false
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.url) {
      toast({ 
        title: "错误", 
        description: "请填写 API 名称和 URL",
        variant: "destructive"
      });
      return;
    }

    let headers = {};
    try {
      headers = JSON.parse(formData.headers);
    } catch (error) {
      toast({ 
        title: "错误", 
        description: "请求头格式错误，请输入有效的 JSON",
        variant: "destructive"
      });
      return;
    }

    const data: InsertApi = {
      name: formData.name,
      method: formData.method,
      url: formData.url,
      authType: formData.authType,
      authValue: formData.authValue || undefined,
      headers,
      requestBody: formData.requestBody || undefined,
      enableCaching: formData.enableCaching,
      enableLogging: formData.enableLogging
    };

    if (editingApi) {
      updateApiMutation.mutate({ id: editingApi.id, data });
    } else {
      createApiMutation.mutate(data);
    }
  };

  const handleTestApi = () => {
    if (!formData.url) {
      toast({ 
        title: "错误", 
        description: "请先填写 API URL",
        variant: "destructive"
      });
      return;
    }

    let headers = {};
    try {
      headers = JSON.parse(formData.headers);
    } catch (error) {
      toast({ 
        title: "错误", 
        description: "请求头格式错误",
        variant: "destructive"
      });
      return;
    }

    testApiMutation.mutate({
      url: formData.url,
      method: formData.method,
      headers,
      authType: formData.authType,
      authValue: formData.authValue,
      requestBody: formData.requestBody
    });
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <Header 
          title="API集成" 
          description="配置第三方 API 和自定义接口"
          onAddClick={() => setShowForm(!showForm)}
          addButtonText="添加 API"
        />
        <div className="flex-1 p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-96 bg-muted rounded-lg"></div>
            <div className="h-48 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="API集成" 
        description="配置第三方 API 和自定义接口"
        onAddClick={() => setShowForm(!showForm)}
        addButtonText="添加 API"
      />
      
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* API Endpoints */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>API 端点</CardTitle>
              {!showForm && (
                <Button onClick={() => setShowForm(true)} data-testid="button-add-api-inline">
                  <Plus className="w-4 h-4 mr-2" />
                  添加 API
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {apis.length === 0 ? (
                <div className="text-center py-8">
                  <Plug className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">暂无 API 配置，点击上方按钮添加第一个 API</p>
                </div>
              ) : (
                apis.map((api) => (
                  <div key={api.id} className="border border-border rounded-lg p-4" data-testid={`api-item-${api.id}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center">
                          <Plug className="w-4 h-4 text-accent" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">{api.name}</h4>
                          <p className="text-sm text-muted-foreground">{api.method} {api.url}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={api.isActive ? "default" : "secondary"}>
                          {api.isActive ? "活跃" : "禁用"}
                        </Badge>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleEdit(api)}
                          data-testid={`button-edit-api-${api.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => deleteApiMutation.mutate(api.id)}
                          disabled={deleteApiMutation.isPending}
                          data-testid={`button-delete-api-${api.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">端点 URL</p>
                        <p className="font-mono text-foreground break-all">{api.url}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">认证方式</p>
                        <p className="text-foreground">{api.authType === "none" ? "无认证" : api.authType}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">创建时间</p>
                        <p className="text-foreground">
                          {api.createdAt ? new Date(api.createdAt).toLocaleString() : "未知"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* API Configuration Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>
                {editingApi ? "编辑 API" : "添加新 API"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="form-api">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="api-name">API 名称</Label>
                    <Input 
                      id="api-name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="输入 API 名称"
                      required
                      data-testid="input-api-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="api-method">请求方法</Label>
                    <Select 
                      value={formData.method} 
                      onValueChange={(value) => setFormData({...formData, method: value})}
                    >
                      <SelectTrigger data-testid="select-api-method">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GET">GET</SelectItem>
                        <SelectItem value="POST">POST</SelectItem>
                        <SelectItem value="PUT">PUT</SelectItem>
                        <SelectItem value="DELETE">DELETE</SelectItem>
                        <SelectItem value="PATCH">PATCH</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="api-url">API URL</Label>
                  <Input 
                    id="api-url"
                    type="url"
                    value={formData.url}
                    onChange={(e) => setFormData({...formData, url: e.target.value})}
                    placeholder="https://api.example.com/endpoint"
                    required
                    data-testid="input-api-url"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="auth-type">认证类型</Label>
                    <Select 
                      value={formData.authType} 
                      onValueChange={(value) => setFormData({...formData, authType: value})}
                    >
                      <SelectTrigger data-testid="select-auth-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">无认证</SelectItem>
                        <SelectItem value="Bearer Token">Bearer Token</SelectItem>
                        <SelectItem value="API Key">API Key</SelectItem>
                        <SelectItem value="Basic Auth">Basic Auth</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="auth-value">认证值</Label>
                    <Input 
                      id="auth-value"
                      type="password"
                      value={formData.authValue}
                      onChange={(e) => setFormData({...formData, authValue: e.target.value})}
                      placeholder="输入认证信息"
                      data-testid="input-auth-value"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="headers">请求头 (JSON)</Label>
                  <Textarea 
                    id="headers"
                    value={formData.headers}
                    onChange={(e) => setFormData({...formData, headers: e.target.value})}
                    className="font-mono text-sm"
                    rows={3}
                    placeholder='{"Content-Type": "application/json"}'
                    data-testid="textarea-headers"
                  />
                </div>
                
                <div>
                  <Label htmlFor="request-body">请求体模板 (可选)</Label>
                  <Textarea 
                    id="request-body"
                    value={formData.requestBody}
                    onChange={(e) => setFormData({...formData, requestBody: e.target.value})}
                    className="font-mono text-sm"
                    rows={4}
                    placeholder='{"user_id": "{{user_id}}", "message": "{{message}}"}'
                    data-testid="textarea-request-body"
                  />
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="enable-caching"
                      checked={formData.enableCaching}
                      onCheckedChange={(checked) => setFormData({...formData, enableCaching: checked as boolean})}
                      data-testid="checkbox-enable-caching"
                    />
                    <Label htmlFor="enable-caching">启用缓存</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="enable-logging"
                      checked={formData.enableLogging}
                      onCheckedChange={(checked) => setFormData({...formData, enableLogging: checked as boolean})}
                      data-testid="checkbox-enable-logging"
                    />
                    <Label htmlFor="enable-logging">记录日志</Label>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={resetForm}
                    data-testid="button-cancel-api"
                  >
                    取消
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={handleTestApi}
                    disabled={testApiMutation.isPending}
                    data-testid="button-test-api"
                  >
                    <TestTube className="w-4 h-4 mr-2" />
                    测试 API
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createApiMutation.isPending || updateApiMutation.isPending}
                    data-testid="button-save-api"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    保存配置
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* API Usage Statistics */}
        {apis.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>API 使用统计</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-total-apis">
                    {apis.length}
                  </p>
                  <p className="text-sm text-muted-foreground">总配置数</p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-active-apis">
                    {apis.filter(api => api.isActive).length}
                  </p>
                  <p className="text-sm text-muted-foreground">活跃配置</p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-cached-apis">
                    {apis.filter(api => api.enableCaching).length}
                  </p>
                  <p className="text-sm text-muted-foreground">启用缓存</p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-logged-apis">
                    {apis.filter(api => api.enableLogging).length}
                  </p>
                  <p className="text-sm text-muted-foreground">记录日志</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
