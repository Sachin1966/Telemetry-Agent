import { StatusCard } from '../StatusCard';
import { LearningCurveChart } from '../LearningCurveChart';
import { AgentLogPanel } from '../AgentLogPanel';
import { DriftChart } from '../DriftChart';
import { ReasoningPanel } from '../ReasoningPanel';
import { DashboardData } from '@/services/api';

interface OverviewTabProps {
  data?: DashboardData;
}

export function OverviewTab({ data }: OverviewTabProps) {
  if (!data) return null;

  const { learning_curve, recent_logs } = data;
  const status = (data.status || {}) as any;

  // Use real logs from backend
  const logs = recent_logs || [];

  const chartData = (learning_curve || []).map(pt => ({
    ...pt,
    kld: pt.kld || 0,
    timestamp: pt.timestamp ? new Date(pt.timestamp) : new Date()
  }));

  return (
    <div className="space-y-6">
      <StatusCard
        state={(status.state as any) || 'IDLE'}
        currentIteration={status.currentIteration || 0}
        totalIterations={2000} // TODO: Fetch from config
        currentLoss={status.currentLoss || 0}
        latentKLD={status.latentKLD || 0}
        phase={status.phase || 'Initializing'}
        status={status}
      />

      {data.drift_metrics && data.drift_metrics.length > 0 && (
        <DriftChart data={data.drift_metrics} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <LearningCurveChart data={chartData} state={status.state || 'IDLE'} />
          <ReasoningPanel logs={logs} />
        </div>
        <div className="lg:col-span-1 h-full min-h-[400px]">
          <AgentLogPanel logs={logs.map(l => ({ ...l, timestamp: new Date(l.timestamp) }))} />
        </div>
      </div>
    </div >
  );
}
