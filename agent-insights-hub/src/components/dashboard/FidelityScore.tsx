import { cn } from '@/lib/utils';

interface FidelityScoreProps {
  score: number;
  label?: string;
  description?: string;
  highlight?: boolean;
}

export function FidelityScore({
  score,
  label = 'Synthetic Fidelity Score',
  description = 'Quantitative similarity between real and synthetic telemetry',
  highlight = false
}: FidelityScoreProps) {
  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-status-completed';
    if (score >= 50) return 'text-status-learning';
    return 'text-status-idle';
  };

  const getScoreBg = (score: number) => {
    if (score >= 70) return 'bg-status-completed/10';
    if (score >= 50) return 'bg-status-learning/10';
    return 'bg-status-idle/10';
  };

  return (
    <div className={cn(
      "metric-card flex flex-col items-center justify-center py-8 transition-all hover:shadow-md",
      highlight && "border-primary/50 bg-primary/5 shadow-sm"
    )}>
      <p className="text-sm font-medium text-muted-foreground mb-2">{label}</p>
      <div className={cn('px-6 py-4 rounded-xl', getScoreBg(score))}>
        <span className={cn('text-5xl font-bold font-mono', getScoreColor(score))}>
          {score.toFixed(2)}%
        </span>
      </div>
      <p className="text-xs text-muted-foreground mt-3 text-center max-w-xs">
        {description}
      </p>
    </div>
  );
}
