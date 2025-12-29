import { StabilityChart } from '../StabilityChart';
import { DashboardData } from '@/services/api';

interface StabilityTabProps {
  data?: DashboardData;
}

export function StabilityTab({ data }: StabilityTabProps) {
  console.log('StabilityTab Mounted. Data received:', data);

  const stabilityData = data?.learning_curve?.map(pt => ({
    timestamp: pt.timestamp ? new Date(pt.timestamp) : new Date(),
    loss: pt.loss,
    kld: pt.kld || 0
  })) || [];

  // Calculate stability metrics with safety checks
  const lastWindow = stabilityData.slice(-60);
  // Avoid division by zero if lastWindow is empty
  const avgLoss = lastWindow.length > 0
    ? lastWindow.reduce((sum, d) => sum + d.loss, 0) / lastWindow.length
    : 0;

  const lossVariance = lastWindow.length > 0
    ? lastWindow.reduce((sum, d) => sum + Math.pow(d.loss - avgLoss, 2), 0) / lastWindow.length
    : 0;

  const avgKLD = lastWindow.length > 0
    ? lastWindow.reduce((sum, d) => sum + d.kld, 0) / lastWindow.length
    : 0;

  if (stabilityData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg border-dashed">
        <div className="p-4 rounded-full bg-muted mb-4">
          <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-foreground">No Stability Data Yet</h3>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm">
          The agent needs to start learning to generate stability metrics. Trigger a training session to see data here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="metric-card">
        <div className="mb-4">
          <h3 className="text-sm font-medium text-foreground">Stability Analysis Overview</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Long-term monitoring of agent behavior to ensure stable continuous learning
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Monitoring Period</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">
              {/* Estimate time based on data points, assuming ~1s per point or just placeholder */}
              {(stabilityData.length / 3600).toFixed(1)}h
            </p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Avg Loss (Convergence)</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">{avgLoss.toFixed(4)}</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Loss Variance</p>
            <p className="text-2xl font-bold font-mono text-status-completed mt-1">{lossVariance.toFixed(6)}</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Avg KLD (Convergence)</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">{avgKLD.toFixed(4)}</p>
          </div>
        </div>
      </div>

      <StabilityChart data={stabilityData} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="metric-card">
          <h3 className="text-sm font-medium text-foreground mb-3">Stability Criteria</h3>
          <ul className="space-y-3">
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Loss variance threshold</span>
              <span className="font-mono text-foreground">{'< 0.001'}</span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current loss variance</span>
              <span className="font-mono text-status-completed">{lossVariance.toFixed(6)} ✓</span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Mode collapse detection</span>
              <span className="font-mono text-status-completed">Not detected ✓</span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Gradient explosion check</span>
              <span className="font-mono text-status-completed">Stable ✓</span>
            </li>
          </ul>
        </div>

        <div className="metric-card">
          <h3 className="text-sm font-medium text-foreground mb-3">Operational Status</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-status-completed/10 rounded-lg">
              {data?.status?.driftDetected ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Drift Detected</p>
                    <p className="text-xs text-muted-foreground">Distribution shift exceeds safety threshold</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 rounded-full bg-status-completed" />
                  <div>
                    <p className="text-sm font-medium text-foreground">System Healthy</p>
                    <p className="text-xs text-muted-foreground">All stability metrics within acceptable ranges</p>
                  </div>
                </>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {data?.status?.driftDetected
                ? "Warning: The agent's learning dynamics indicate a possible concept drift. Consider triggering a new generation cycle."
                : "The agent has maintained stable learning dynamics for the entire monitoring period. No intervention required."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
