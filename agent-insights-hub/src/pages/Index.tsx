import { useState } from 'react';
import { AgentSidebar } from '@/components/dashboard/AgentSidebar';
import { DashboardContent } from '@/components/dashboard/DashboardContent';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

const Index = () => {
  // 1. Fetch Datasets
  const { data: datasets = [] } = useQuery({
    queryKey: ['datasets'],
    queryFn: api.fetchDatasets,
  });

  const [activeDataset, setActiveDataset] = useState<string>('');

  // Initialize activeDataset when datasets load
  if (!activeDataset && datasets.length > 0) {
    setActiveDataset(datasets[0].id);
  }

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [activeView, setActiveView] = useState<'dashboard' | 'assistant'>('dashboard');

  // 2. Fetch Dashboard Data (Real-time)
  const { data: dashboardData } = useQuery({
    queryKey: ['dashboard', activeDataset],
    queryFn: () => api.fetchDashboardData(activeDataset),
    enabled: !!activeDataset && activeView === 'dashboard',
    refetchInterval: autoRefresh ? 2000 : false,
  });

  // Derive agent state from fetched data or default
  const agentState = (dashboardData?.status?.state || 'IDLE') as 'IDLE' | 'LEARNING' | 'GENERATING' | 'COMPLETED' | 'ERROR';

  const handleDatasetChange = (dataset: string) => {
    setActiveDataset(dataset);
    toast({
      title: 'Dataset Changed',
      description: `Active dataset set to ${dataset}`,
    });
  };

  const handleAutoRefreshToggle = () => {
    setAutoRefresh(!autoRefresh);
    toast({
      title: autoRefresh ? 'Auto-refresh Disabled' : 'Auto-refresh Enabled',
      description: autoRefresh
        ? 'Dashboard will no longer update automatically'
        : 'Dashboard will update every 5 seconds',
    });
  };

  const handleTriggerGeneration = async () => {
    if (!activeDataset) return;
    try {
      await api.triggerGeneration(activeDataset);
      toast({
        title: 'Generation Triggered',
        description: `Signal sent to agent for ${activeDataset}`,
      });
    } catch (e) {
      toast({
        title: 'Error',
        description: 'Failed to trigger generation',
        variant: "destructive"
      });
    }
  };

  const handleGenerateReport = async () => {
    toast({
      title: 'Generating Report...',
      description: 'Compiling technical research report. This may take a moment.',
    });

    try {
      // Call the backend to generate the Markdown report
      const response = await fetch('http://localhost:5000/api/report/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ output_dir: 'agent_output' })
      });

      if (!response.ok) throw new Error('Generation failed');

      const data = await response.json();

      // Trigger download of the generated MD file
      const blob = new Blob([data.content], { type: 'text/markdown' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = "Autonomous_Agent_Technical_Report.md";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Report Generated',
        description: 'Technical report downloaded successfully.',
      });

    } catch (e) {
      console.error(e);
      toast({
        title: 'Report Generation Failed',
        description: 'Could not contact backend report service.',
        variant: "destructive"
      });
    }
  };

  const handleDownloadReport = () => {
    if (!activeDataset) {
      toast({ title: "Select a Dataset", description: "Please select a dataset first.", variant: "destructive" });
      return;
    }

    // Direct link to the live report file served by backend (if available) or trigger download
    // For now, let's assume valid access to the file path or just notify
    toast({
      title: 'Downloading Live Report',
      description: `Downloading live logs for ${activeDataset}...`,
    });

    // Attempt to download known path
    const link = document.createElement('a');
    link.href = `http://localhost:5000/api/report/live/${activeDataset}`;
    link.download = `${activeDataset}_live_report.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleViewChange = (view: 'dashboard' | 'assistant') => {
    setActiveView(view);
  };

  return (
    <div className="flex min-h-screen h-screen w-full overflow-hidden bg-background">
      <AgentSidebar
        activeDataset={activeDataset}
        onDatasetChange={handleDatasetChange}
        agentState={agentState}
        autoRefresh={autoRefresh}
        onAutoRefreshToggle={handleAutoRefreshToggle}
        onTriggerGeneration={handleTriggerGeneration}
        onGenerateReport={handleGenerateReport}
        onDownloadReport={handleDownloadReport}
        activeView={activeView}
        onViewChange={handleViewChange}
        datasets={datasets}
      />
      <main className="flex-1 overflow-hidden">
        <DashboardContent activeView={activeView} dashboardData={dashboardData} activeDataset={activeDataset} />
      </main>
    </div>
  );
};

export default Index;
