import { cn } from '@/lib/utils';
import type { AgentState } from '@/types/agent';

interface StatusCardProps {
  state: AgentState;
  currentIteration: number;
  totalIterations: number;
  currentLoss: number;
  latentKLD: number;
  phase: string;
  status?: any; // Pass full status object for drift check
}

export function StatusCard({
  state = 'IDLE',
  currentIteration = 0,
  totalIterations = 2000,
  currentLoss = 0,
  latentKLD = 0,
  phase = 'Ready',
  status
}: StatusCardProps) {
  const stateStyles: Record<AgentState, { bg: string; text: string; dot: string }> = {
    IDLE: { bg: 'bg-[hsl(var(--status-idle)/0.1)]', text: 'text-status-idle', dot: 'bg-status-idle' },
    LEARNING: { bg: 'bg-[hsl(var(--status-learning)/0.1)]', text: 'text-status-learning', dot: 'bg-status-learning' },
    GENERATING: { bg: 'bg-[hsl(var(--status-generating)/0.1)]', text: 'text-status-generating', dot: 'bg-status-generating' },
    EVALUATING: { bg: 'bg-[hsl(var(--status-evaluating)/0.1)]', text: 'text-status-evaluating', dot: 'bg-status-evaluating' }, // New
    COMPLETED: { bg: 'bg-[hsl(var(--status-completed)/0.1)]', text: 'text-status-completed', dot: 'bg-status-completed' },
    ERROR: { bg: 'bg-[hsl(var(--status-error)/0.1)]', text: 'text-status-error', dot: 'bg-status-error' },
  };

  // Helper to match complex state strings to base keys
  const getBaseState = (s: string): AgentState => {
    if (s.includes('IDLE')) return 'IDLE';
    if (s.includes('LEARNING')) return 'LEARNING';
    if (s.includes('GENERATING')) return 'GENERATING';
    if (s.includes('EVALUATING')) return 'EVALUATING'; // Requires updated AgentState type or ignore
    if (s.includes('COMPLETED')) return 'COMPLETED';
    if (s.includes('ERROR')) return 'ERROR';
    return 'IDLE';
  };

  const baseState = getBaseState(state as string);
  const safeState = stateStyles[baseState] ? baseState : 'IDLE';
  // Use provided state string for display, or safeState if exact match
  const displayState = typeof state === 'string' ? state : safeState;

  const progress = totalIterations > 0 ? Math.min((currentIteration / totalIterations) * 100, 100) : 0;

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">System Status</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Phase: <span className="font-mono text-primary/80">{phase}</span></p>
        </div>
        <div className="flex items-center gap-2">
          {/* Drift Indicator */}
          {(phase.includes('Converged') || phase.includes('Monitoring') || displayState.includes('IDLE')) && (
            <div className={cn(
              "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border",
              status?.driftStatus === 'DRIFT_DETECTED'
                ? "bg-destructive/10 text-destructive border-destructive/20 animate-pulse"
                : "bg-status-completed/10 text-status-completed border-status-completed/20"
            )}>
              {status?.driftStatus === 'DRIFT_DETECTED' ? 'Drift Detected' : 'Stable'}
            </div>
          )}

          <div
            className={cn('flex items-center gap-2 px-3 py-1.5 rounded-full cursor-help', stateStyles[safeState].bg)}
            title={displayState.includes('IDLE')
              ? "Agent has converged and is actively monitoring telemetry streams for drift or new data."
              : "Agent is active and monitoring telemetry streams"}
          >
            <div className={cn('w-2 h-2 rounded-full', stateStyles[safeState].dot, baseState === 'LEARNING' && 'animate-pulse-soft')} />
            <span className={cn('text-xs font-medium', stateStyles[safeState].text)}>{displayState}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="metric-label mb-1">Current Iteration</p>
          <p className="metric-value text-xl">{currentIteration?.toLocaleString() || '0'}</p>
          <p className="text-xs text-muted-foreground mt-1">Iterations processed</p>
        </div>
        <div>
          <p className="metric-label mb-1">Current Loss</p>
          <p className="metric-value text-xl font-mono">{currentLoss?.toFixed(4) || '0.0000'}</p>
          <p className="text-xs text-muted-foreground mt-1">reconstruction</p>
        </div>
        <div>
          <p className="metric-label mb-1">Latent KLD</p>
          <p className="metric-value text-xl font-mono">{latentKLD?.toFixed(4) || '0.0000'}</p>
          <p className="text-xs text-muted-foreground mt-1">divergence</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-4">
        <div className="flex justify-between text-xs text-muted-foreground mb-1">
          <span>{displayState.includes('IDLE') ? 'Training Completed' : 'Streaming mode: continuous'}</span>
          <span>{displayState.includes('IDLE') ? '100.0' : progress.toFixed(1)}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-500 ease-out rounded-full",
              displayState.includes('IDLE') ? "bg-status-completed" : "bg-primary"
            )}
            style={{ width: `${displayState.includes('IDLE') ? 100 : progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
