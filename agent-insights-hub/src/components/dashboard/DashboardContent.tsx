import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OverviewTab } from './tabs/OverviewTab';
import { DataQualityTab } from './tabs/DataQualityTab';
import { AblationTab } from './tabs/AblationTab';
import { StabilityTab } from './tabs/StabilityTab';
import { GeneralizationTab } from './tabs/GeneralizationTab';
import { LatentSpaceTab } from './tabs/LatentSpaceTab';
import { AIAssistantPanel } from './AIAssistantPanel';

import { DashboardData } from '@/services/api';

interface DashboardContentProps {
  activeView: 'dashboard' | 'assistant';
  dashboardData?: DashboardData;
  activeDataset?: string;
}

export function DashboardContent({ activeView, dashboardData, activeDataset }: DashboardContentProps) {
  const [activeTab, setActiveTab] = useState('overview');

  // DEBUG: Log tab changes
  console.log('DashboardContent Render: Active Tab =', activeTab, 'Has Data =', !!dashboardData);

  if (activeView === 'assistant') {
    return (
      <div className="flex-1 flex flex-col min-h-screen bg-card">
        <AIAssistantPanel />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <header className="border-b border-border bg-gradient-to-r from-card via-card to-primary/5 px-6 py-4 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground bg-gradient-to-r from-foreground to-primary bg-clip-text">
              Autonomous System Telemetry Agent
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">Research & Evaluation Dashboard</p>
          </div>
          <div className="flex items-center gap-2 text-xs bg-status-completed/10 text-status-completed px-3 py-1.5 rounded-full border border-status-completed/30">
            <div className="w-2 h-2 rounded-full bg-status-completed animate-pulse" />
            <span className="font-medium">Connected</span>
          </div>
        </div>
      </header>

      {/* Tabs Navigation */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <div className="border-b border-border bg-gradient-to-r from-card to-accent/5 px-6 shrink-0">
            <TabsList className="h-12 bg-transparent gap-1 p-0">
              <TabsTrigger
                value="overview"
                className="h-10 px-4 rounded-t-lg border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-primary/5 data-[state=active]:shadow-none text-sm transition-all hover:text-primary"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="data-quality"
                className="h-10 px-4 rounded-t-lg border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-accent/5 data-[state=active]:shadow-none text-sm transition-all hover:text-accent"
              >
                Data Quality
              </TabsTrigger>
              <TabsTrigger
                value="ablation"
                className="h-10 px-4 rounded-t-lg border-b-2 border-transparent data-[state=active]:border-chart-3 data-[state=active]:bg-chart-3/5 data-[state=active]:shadow-none text-sm transition-all hover:text-chart-3"
              >
                Ablation
              </TabsTrigger>
              <TabsTrigger
                value="stability"
                className="h-10 px-4 rounded-t-lg border-b-2 border-transparent data-[state=active]:border-chart-4 data-[state=active]:bg-chart-4/5 data-[state=active]:shadow-none text-sm transition-all hover:text-chart-4"
              >
                Stability
              </TabsTrigger>
              <TabsTrigger
                value="generalization"
                className="h-10 px-4 rounded-t-lg border-b-2 border-transparent data-[state=active]:border-chart-5 data-[state=active]:bg-chart-5/5 data-[state=active]:shadow-none text-sm transition-all hover:text-chart-5"
              >
                Generalization
              </TabsTrigger>
              <TabsTrigger
                value="latent-space"
                className="h-10 px-4 rounded-t-lg border-b-2 border-transparent data-[state=active]:border-status-learning data-[state=active]:bg-status-learning/5 data-[state=active]:shadow-none text-sm transition-all hover:text-status-learning"
              >
                Latent Space
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6 flex-1 bg-gradient-to-br from-background via-background to-primary/3">
            <TabsContent value="overview" className="mt-0 h-full">
              <OverviewTab data={dashboardData} />
            </TabsContent>
            <TabsContent value="data-quality" className="mt-0 h-full">
              <DataQualityTab data={dashboardData} />
            </TabsContent>
            <TabsContent value="ablation" className="mt-0 h-full">
              <AblationTab />
            </TabsContent>
            <TabsContent value="stability" className="mt-0 h-full">
              <StabilityTab data={dashboardData} />
            </TabsContent>
            <TabsContent value="generalization" className="mt-0 h-full">
              <GeneralizationTab currentDataset={activeDataset || "train_FD001"} />
            </TabsContent>
            <TabsContent value="latent-space" className="mt-0 h-full">
              <LatentSpaceTab data={dashboardData} />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
