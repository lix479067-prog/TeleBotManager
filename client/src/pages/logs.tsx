import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Header } from "@/components/header";
import { Download, RefreshCw, Search, AlertTriangle, Info, AlertCircle, FileText } from "lucide-react";
import type { Bot, Log } from "@shared/schema";

const logLevelColors = {
  "INFO": "bg-blue-500/10 text-blue-600",
  "WARN": "bg-yellow-500/10 text-yellow-600", 
  "ERROR": "bg-red-500/10 text-red-600"
};

const logLevelIcons = {
  "INFO": Info,
  "WARN": AlertTriangle,
  "ERROR": AlertCircle
};

export default function Logs() {
  const [filters, setFilters] = useState({
    level: "",
    botId: "",
    timeRange: "24小时"
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bots = [] } = useQuery<Bot[]>({
    queryKey: ["/api/bots"],
  });

  const { data: logs = [], isLoading, refetch } = useQuery<Log[]>({
    queryKey: ["/api/logs", filters.botId, filters.level],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const clearLogsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/logs${filters.botId ? `?botId=${filters.botId}` : ""}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/logs"] });
      toast({ title: "成功", description: "日志清除成功" });
    },
    onError: () => {
      toast({ 
        title: "错误", 
        description: "清除日志失败",
        variant: "destructive"
      });
    },
  });

  const handleFilter = () => {
    refetch();
  };

  const handleExportLogs = () => {
    const csvContent = [
      ["时间", "级别", "机器人", "消息", "详情"].join(","),
      ...logs.map(log => [
        log.timestamp ? new Date(log.timestamp).toISOString() : "",
        log.level,
        bots.find(b => b.id === log.botId)?.name || "",
        `"${log.message.replace(/"/g, '""')}"`,
        `"${(log.details || "").replace(/"/g, '""')}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `telegram-bot-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <Header 
          title="日志监控" 
          description="查看机器人运行日志和错误信息"
        />
        <div className="flex-1 p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-32 bg-muted rounded-lg"></div>
            <div className="h-96 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  const filteredLogs = logs.filter(log => {
    const levelMatch = !filters.level || filters.level === "all" || log.level === filters.level;
    const botMatch = !filters.botId || filters.botId === "all" || log.botId === filters.botId;
    return levelMatch && botMatch;
  });

  const logStats = {
    total: logs.length,
    info: logs.filter(log => log.level === "INFO").length,
    warn: logs.filter(log => log.level === "WARN").length,
    error: logs.filter(log => log.level === "ERROR").length
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header 
        title="日志监控" 
        description="查看机器人运行日志和错误信息"
      />
      
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* Log Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="log-level">日志级别</Label>
                <Select 
                  value={filters.level} 
                  onValueChange={(value) => setFilters({...filters, level: value})}
                >
                  <SelectTrigger data-testid="select-log-level">
                    <SelectValue placeholder="全部" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部</SelectItem>
                    <SelectItem value="INFO">信息</SelectItem>
                    <SelectItem value="WARN">警告</SelectItem>
                    <SelectItem value="ERROR">错误</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="bot-filter">机器人</Label>
                <Select 
                  value={filters.botId} 
                  onValueChange={(value) => setFilters({...filters, botId: value})}
                >
                  <SelectTrigger data-testid="select-log-bot">
                    <SelectValue placeholder="全部机器人" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部机器人</SelectItem>
                    {bots.map((bot) => (
                      <SelectItem key={bot.id} value={bot.id}>
                        {bot.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="time-range">时间范围</Label>
                <Select 
                  value={filters.timeRange} 
                  onValueChange={(value) => setFilters({...filters, timeRange: value})}
                >
                  <SelectTrigger data-testid="select-time-range">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1小时">最近1小时</SelectItem>
                    <SelectItem value="24小时">最近24小时</SelectItem>
                    <SelectItem value="7天">最近7天</SelectItem>
                    <SelectItem value="30天">最近30天</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-end">
                <Button 
                  onClick={handleFilter} 
                  className="w-full"
                  data-testid="button-filter-logs"
                >
                  <Search className="w-4 h-4 mr-2" />
                  筛选
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Log Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold text-foreground" data-testid="stat-total-logs">
                {logStats.total}
              </p>
              <p className="text-sm text-muted-foreground">总日志数</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold text-blue-600" data-testid="stat-info-logs">
                {logStats.info}
              </p>
              <p className="text-sm text-muted-foreground">信息</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold text-yellow-600" data-testid="stat-warn-logs">
                {logStats.warn}
              </p>
              <p className="text-sm text-muted-foreground">警告</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold text-red-600" data-testid="stat-error-logs">
                {logStats.error}
              </p>
              <p className="text-sm text-muted-foreground">错误</p>
            </CardContent>
          </Card>
        </div>

        {/* Log Entries */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>日志条目</CardTitle>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleExportLogs}
                  data-testid="button-export-logs"
                >
                  <Download className="w-4 h-4 mr-2" />
                  导出
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => refetch()}
                  data-testid="button-refresh-logs"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  刷新
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => clearLogsMutation.mutate()}
                  disabled={clearLogsMutation.isPending}
                  data-testid="button-clear-logs"
                >
                  清除日志
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-96 overflow-auto">
              {filteredLogs.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    {logs.length === 0 ? "暂无日志记录" : "没有符合筛选条件的日志"}
                  </p>
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const bot = bots.find(b => b.id === log.botId);
                  const IconComponent = logLevelIcons[log.level as keyof typeof logLevelIcons] || Info;
                  
                  return (
                    <div 
                      key={log.id}
                      className="flex items-start space-x-3 p-4 border-b border-border hover:bg-muted/30 transition-colors"
                      data-testid={`log-entry-${log.id}`}
                    >
                      <div className="w-6 h-6 mt-1 flex items-center justify-center">
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <Badge 
                            variant="secondary"
                            className={logLevelColors[log.level as keyof typeof logLevelColors] || ""}
                          >
                            {log.level}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {log.timestamp ? new Date(log.timestamp).toLocaleString() : "未知时间"}
                          </span>
                          {bot && (
                            <span className="text-sm text-muted-foreground">{bot.name}</span>
                          )}
                        </div>
                        <p className="text-sm text-foreground">{log.message}</p>
                        {log.details && (
                          <p className="text-xs text-muted-foreground mt-1">{log.details}</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
