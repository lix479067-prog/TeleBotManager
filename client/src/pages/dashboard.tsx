import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, MessageSquare, Plug, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Bot as BotType, Log } from "@shared/schema";

export default function Dashboard() {
  const { data: bots = [], isLoading: botsLoading } = useQuery<BotType[]>({
    queryKey: ["/api/bots"],
  });

  const { data: logs = [], isLoading: logsLoading } = useQuery<Log[]>({
    queryKey: ["/api/logs"],
  });

  const activeBots = bots.filter(bot => bot.isActive);
  const totalMessages = bots.reduce((sum, bot) => sum + (bot.messageCount || 0), 0);
  const errorLogs = logs.filter(log => log.level === "ERROR");
  const errorRate = logs.length > 0 ? (errorLogs.length / logs.length * 100).toFixed(1) : "0.0";

  const recentLogs = logs.slice(0, 5);

  if (botsLoading || logsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">活跃机器人</p>
                <p className="text-3xl font-bold text-foreground" data-testid="stat-active-bots">
                  {activeBots.length}
                </p>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <Bot className="w-6 h-6 text-primary" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-secondary mr-1">+12%</span>
              <span className="text-muted-foreground">较上月</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">总消息数</p>
                <p className="text-3xl font-bold text-foreground" data-testid="stat-total-messages">
                  {totalMessages.toLocaleString()}
                </p>
              </div>
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-secondary" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-secondary mr-1">+8%</span>
              <span className="text-muted-foreground">较昨日</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">API调用</p>
                <p className="text-3xl font-bold text-foreground" data-testid="stat-api-calls">
                  {logs.filter(log => log.message.includes("API")).length}
                </p>
              </div>
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                <Plug className="w-6 h-6 text-accent" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-destructive mr-1">-3%</span>
              <span className="text-muted-foreground">较昨日</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">错误率</p>
                <p className="text-3xl font-bold text-foreground" data-testid="stat-error-rate">
                  {errorRate}%
                </p>
              </div>
              <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-secondary mr-1">-15%</span>
              <span className="text-muted-foreground">较上周</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & Bot Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>最近活动</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentLogs.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">暂无活动记录</p>
              ) : (
                recentLogs.map((log) => (
                  <div key={log.id} className="flex items-start space-x-3" data-testid={`activity-${log.id}`}>
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mt-1">
                      {log.level === "ERROR" ? (
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                      ) : (
                        <MessageSquare className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-foreground">{log.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.timestamp?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Bot Status */}
        <Card>
          <CardHeader>
            <CardTitle>机器人状态</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {bots.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">暂无机器人</p>
              ) : (
                bots.map((bot) => (
                  <div 
                    key={bot.id} 
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    data-testid={`bot-status-${bot.id}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                        <Bot className="w-5 h-5 text-primary-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{bot.name}</p>
                        <p className="text-sm text-muted-foreground">@{bot.username}</p>
                      </div>
                    </div>
                    <Badge variant={bot.isActive ? "default" : "secondary"}>
                      {bot.isActive ? "在线" : "离线"}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
