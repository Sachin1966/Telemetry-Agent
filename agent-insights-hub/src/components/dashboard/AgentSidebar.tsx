import { useState } from 'react';
import {
  LayoutDashboard,
  Bot,
  Database,
  Play,
  RefreshCw,
  FileText,
  Download,
  Activity,
  Cpu
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Dataset } from '@/services/api';
import type { AgentState } from '@/types/agent';

interface AgentSidebarProps {
  activeDataset: string;
  onDatasetChange: (dataset: string) => void;
  agentState: AgentState;
  autoRefresh: boolean;
  onAutoRefreshToggle: () => void;
  onTriggerGeneration: () => void;
  onGenerateReport: () => void;
  onDownloadReport: () => void;
  activeView: 'dashboard' | 'assistant';
  onViewChange: (view: 'dashboard' | 'assistant') => void;
  datasets: Dataset[];
}

export function AgentSidebar({
  activeDataset,
  onDatasetChange,
  agentState,
  autoRefresh,
  onAutoRefreshToggle,
  onTriggerGeneration,
  onGenerateReport,
  onDownloadReport,
  activeView,
  onViewChange,
  datasets,
}: AgentSidebarProps) {
  const stateColors: Record<AgentState, string> = {
    IDLE: 'bg-status-idle',
    LEARNING: 'bg-status-learning',
    GENERATING: 'bg-status-generating',
    COMPLETED: 'bg-status-completed',
    ERROR: 'bg-status-error',
    EVALUATING: 'bg-status-learning',
  };

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col min-h-screen h-screen sticky top-0 shrink-0 border-r border-sidebar-border relative overflow-hidden">
      {/* Decorative gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-sidebar-primary/5 via-transparent to-accent/5 pointer-events-none" />
      <div className="absolute top-0 right-0 w-32 h-32 bg-sidebar-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="p-4 border-b border-sidebar-border relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sidebar-primary to-accent flex items-center justify-center shadow-lg shadow-sidebar-primary/25">
            <Cpu className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-sidebar-foreground tracking-wide">ASTA</h1>
            <p className="text-xs text-sidebar-foreground/60">Telemetry Agent</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3 relative z-10">
        <p className="text-xs font-medium text-sidebar-foreground/50 uppercase tracking-wider mb-2 px-2">
          Navigation
        </p>
        <button
          onClick={() => onViewChange('dashboard')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
            activeView === 'dashboard'
              ? 'bg-gradient-to-r from-sidebar-primary/20 to-accent/10 text-sidebar-foreground border border-sidebar-primary/30 shadow-sm'
              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground hover:translate-x-0.5'
          )}
        >
          <LayoutDashboard className={cn('w-4 h-4', activeView === 'dashboard' && 'text-sidebar-primary')} />
          Dashboard
        </button>
        <button
          onClick={() => onViewChange('assistant')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 mt-1',
            activeView === 'assistant'
              ? 'bg-gradient-to-r from-sidebar-primary/20 to-accent/10 text-sidebar-foreground border border-sidebar-primary/30 shadow-sm'
              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground hover:translate-x-0.5'
          )}
        >
          <Bot className={cn('w-4 h-4', activeView === 'assistant' && 'text-sidebar-primary')} />
          AI Assistant
        </button>
      </nav>

      <Separator className="bg-sidebar-border/50 mx-3" />

      {/* Dataset Selection */}
      <div className="p-3 relative z-10">
        <p className="text-xs font-medium text-sidebar-foreground/50 uppercase tracking-wider mb-2 px-2">
          Dataset
        </p>
        <Select value={activeDataset} onValueChange={onDatasetChange}>
          <SelectTrigger className="bg-sidebar-accent/80 border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent transition-colors">
            <Database className="w-4 h-4 mr-2 text-accent" />
            <SelectValue placeholder="Select dataset" />
          </SelectTrigger>
          <SelectContent>
            {datasets.map((ds) => (
              <SelectItem key={ds.id} value={ds.id}>
                <div className="flex flex-col items-start">
                  <span>{ds.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="mt-2 px-2">
          <Badge className="text-xs bg-gradient-to-r from-accent/20 to-sidebar-primary/20 text-accent border border-accent/30">
            {datasets.find(d => d.id === activeDataset)?.samples?.toLocaleString() || '0'} samples
          </Badge>
        </div>
      </div>

      <Separator className="bg-sidebar-border/50 mx-3" />

      {/* Agent Controls */}
      <div className="p-3 relative z-10">
        <p className="text-xs font-medium text-sidebar-foreground/50 uppercase tracking-wider mb-2 px-2">
          Agent Controls
        </p>

        <div className="flex items-center gap-2 px-3 py-2 mb-3 bg-sidebar-accent/50 rounded-lg border border-sidebar-border/50">
          <div className={cn('w-2.5 h-2.5 rounded-full ring-2 ring-offset-1 ring-offset-sidebar', stateColors[agentState])} />
          <span className="text-xs font-medium text-sidebar-foreground/80">{agentState}</span>
          {agentState === 'LEARNING' && (
            <Activity className="w-3.5 h-3.5 text-status-learning animate-pulse-soft ml-auto" />
          )}
        </div>

        <Button
          onClick={onTriggerGeneration}
          className="w-full mb-2 bg-gradient-to-r from-sidebar-primary to-accent text-sidebar-primary-foreground hover:opacity-90 shadow-md shadow-sidebar-primary/20 transition-all"
          size="sm"
          title="Trigger payload generation"
        >
          <Play className="w-4 h-4 mr-2" />
          Trigger Generation
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onAutoRefreshToggle}
          className={cn(
            'w-full border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent transition-all',
            autoRefresh && 'bg-sidebar-accent border-accent/50'
          )}
        >
          <RefreshCw className={cn('w-4 h-4 mr-2', autoRefresh && 'animate-spin text-accent')} />
          Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}
        </Button>
      </div>

      <Separator className="bg-sidebar-border/50 mx-3" />

      {/* Reports */}
      <div className="p-3 relative z-10">
        <p className="text-xs font-medium text-sidebar-foreground/50 uppercase tracking-wider mb-2 px-2">
          Reports
        </p>
        {/* Generate Report Removed as per user request */}
        <Button
          variant="outline"
          size="sm"
          className="w-full border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:border-accent/50 transition-all group"
          onClick={onDownloadReport}
        >
          <Download className="w-4 h-4 mr-2 group-hover:text-accent transition-colors" />
          Download Live Report
        </Button>
      </div>

      {/* Footer */}
      <div className="mt-auto p-4 border-t border-sidebar-border/50 relative z-10">

        {/* Orchestrator Status */}
        <div className="mb-3 px-2">
          <div className="flex items-center gap-2 text-xs font-medium text-sidebar-foreground/80">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            Orchestrator: ONLINE
          </div>
        </div>

        <div className="px-2 text-xs text-sidebar-foreground/50 flex items-center justify-between">
          <div>
            <p className="font-medium">Version 1.2.4</p>
            <p className="mt-1 text-sidebar-foreground/40">Last sync: Just now</p>
          </div>
          <div className="w-2 h-2 rounded-full bg-status-completed animate-pulse" />
        </div>
      </div>
    </aside>
  );
}
