import { Clock, Activity, Zap, Info, AlertCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { AgentLogEntry } from '@/types/agent';

interface AgentLogPanelProps {
  logs: AgentLogEntry[];
}

const typeConfig: Record<AgentLogEntry['type'], { icon: typeof Clock; color: string }> = {
  STATE_CHANGE: { icon: Activity, color: 'text-status-learning' },
  ACTION: { icon: Zap, color: 'text-status-generating' },
  METRIC: { icon: Clock, color: 'text-status-completed' },
  INFO: { icon: Info, color: 'text-muted-foreground' },
};

export function AgentLogPanel({ logs }: AgentLogPanelProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const formatRelativeTime = (date: Date) => {
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  return (
    <div className="metric-card h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">Live Agent Working Report</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Real-time operational log</p>
        </div>
        <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 rounded-full">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-soft" />
          <span className="text-xs text-primary font-medium">Recording</span>
        </div>
      </div>

      <ScrollArea className="flex-1 -mx-4 px-4">
        <div className="space-y-3">
          {logs.slice().reverse().map((log, idx) => {
            const config = typeConfig[log.type] || typeConfig['INFO'];
            const Icon = config.icon;

            return (
              <div
                key={idx}
                className={cn(
                  "p-3 rounded-lg border border-border bg-muted/30 animate-slide-in",
                  idx === 0 && "border-primary/30 bg-primary/5"
                )}
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className="flex items-start gap-3">
                  <div className={cn("mt-0.5", config.color)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground truncate">
                        {log.message}
                      </p>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatRelativeTime(log.timestamp)}
                      </span>
                    </div>
                    {log.details && (
                      <p className="text-xs text-muted-foreground mt-1 font-mono">
                        {log.details}
                      </p>
                    )}
                    <p className="text-[10px] text-muted-foreground/60 mt-1 font-mono">
                      {formatTime(log.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
