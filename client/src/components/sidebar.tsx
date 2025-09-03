import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  Bot, 
  BarChart3, 
  Keyboard, 
  MessageSquare, 
  Webhook, 
  Plug, 
  FileText,
  Menu,
  User,
  Send
} from "lucide-react";

const navigation = [
  { name: "仪表板", href: "/", icon: BarChart3 },
  { name: "机器人管理", href: "/bots", icon: Bot },
  { name: "内联键盘", href: "/keyboards", icon: Keyboard },
  { name: "消息配置", href: "/messages", icon: MessageSquare },
  { name: "Webhook", href: "/webhooks", icon: Webhook },
  { name: "API集成", href: "/apis", icon: Plug },
  { name: "日志监控", href: "/logs", icon: FileText },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();

  return (
    <div className={cn(
      "bg-card border-r border-border flex flex-col transition-all duration-300",
      collapsed ? "w-16" : "w-64"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className={cn("flex items-center space-x-3", collapsed && "hidden")}>
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Send className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-semibold text-foreground">Bot Manager</span>
        </div>
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-md hover:bg-muted"
          data-testid="button-toggle-sidebar"
        >
          <Menu className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center space-x-3 p-3 rounded-lg transition-colors",
                    isActive 
                      ? "bg-primary text-primary-foreground" 
                      : "hover:bg-muted text-foreground"
                  )}
                  data-testid={`link-nav-${item.name.toLowerCase()}`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className={cn(collapsed && "hidden")}>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-secondary-foreground" />
          </div>
          <div className={cn(collapsed && "hidden")}>
            <div className="text-sm font-medium text-foreground">管理员</div>
            <div className="text-xs text-muted-foreground">在线</div>
          </div>
        </div>
      </div>
    </div>
  );
}
