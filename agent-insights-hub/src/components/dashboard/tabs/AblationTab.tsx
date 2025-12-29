import { AblationTable } from '../AblationTable';
import { AblationChart } from '../AblationChart';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

export function AblationTab() {
  const { data: ablationExperiments = [] } = useQuery({
    queryKey: ['ablation'],
    queryFn: api.fetchAblation,
  });

  return (
    <div className="space-y-6">
      <div className="metric-card">
        <div className="mb-4">
          <h3 className="text-sm font-medium text-foreground">Ablation Study Overview</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Systematic evaluation of architectural choices and hyperparameters on synthetic data quality
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Latent Dimensions Tested</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">8, 16, 32</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Model Architectures</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">VAE, LSTM-VAE</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Best Configuration</p>
            <p className="text-2xl font-bold font-mono text-status-completed mt-1">LSTM-VAE-16</p>
          </div>
        </div>
      </div>

      <AblationTable experiments={ablationExperiments} />

      <AblationChart experiments={ablationExperiments} />

      <div className="metric-card">
        <h3 className="text-sm font-medium text-foreground mb-3">Key Findings</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
            <span><strong className="text-foreground">Latent dimension impact:</strong> Increasing from 8 to 16 provides +6.4% fidelity gain; 16 to 32 shows diminishing returns (+1.5%)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
            <span><strong className="text-foreground">Temporal modeling:</strong> LSTM-VAE outperforms vanilla VAE by +6.1% on time-series data</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
            <span><strong className="text-foreground">Streaming trade-off:</strong> Streaming mode incurs -2.7% fidelity cost but enables real-time deployment</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
