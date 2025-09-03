import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import Dashboard from "@/pages/dashboard";
import Bots from "@/pages/bots";
import Keyboards from "@/pages/keyboards";
import Messages from "@/pages/messages";
import Webhooks from "@/pages/webhooks";
import Apis from "@/pages/apis";
import Logs from "@/pages/logs";
import NotFound from "@/pages/not-found";

const pageConfig = {
  "/": { component: Dashboard, title: "仪表板", description: "管理您的 Telegram 机器人" },
  "/bots": { component: Bots, title: "机器人管理", description: "添加和配置您的 Telegram 机器人" },
  "/keyboards": { component: Keyboards, title: "内联键盘", description: "创建和管理机器人的内联键盘" },
  "/messages": { component: Messages, title: "消息配置", description: "设置机器人的自动回复和命令响应" },
  "/webhooks": { component: Webhooks, title: "Webhook", description: "配置机器人的 Webhook 接收和发送" },
  "/apis": { component: Apis, title: "API集成", description: "配置第三方 API 和自定义接口" },
  "/logs": { component: Logs, title: "日志监控", description: "查看机器人运行日志和错误信息" },
};

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/bots" component={Bots} />
      <Route path="/keyboards" component={Keyboards} />
      <Route path="/messages" component={Messages} />
      <Route path="/webhooks" component={Webhooks} />
      <Route path="/apis" component={Apis} />
      <Route path="/logs" component={Logs} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="flex h-screen overflow-hidden bg-background">
          <Sidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <Router />
          </div>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
