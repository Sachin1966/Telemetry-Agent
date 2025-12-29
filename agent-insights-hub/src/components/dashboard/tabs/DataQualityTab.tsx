import { FidelityScore } from '../FidelityScore';
import { MetricsTable } from '../MetricsTable';
import { CorrelationHeatmap } from '../CorrelationHeatmap';
import { SensorDistributionChart } from '../SensorDistributionChart';
import { DashboardData } from '@/services/api';

interface DataQualityTabProps {
  data?: DashboardData;
}

export function DataQualityTab({ data }: DataQualityTabProps) {
  if (!data || !data.quality_metrics || !data.correlations) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg border-dashed h-[500px]">
        <div className="p-4 rounded-full bg-muted mb-4">
          <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-foreground">Data Quality Assessment Unavailable</h3>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm">
          Fidelity scores and correlations will appear here once the agent has learned from a dataset.
        </p>
      </div>
    );
  }

  const { quality_metrics, correlations } = data;

  const qualityMetrics = [
    { metric: 'Mean Absolute Error', value: quality_metrics.meanAbsError, description: 'Average reconstruction error' },
    { metric: 'Variance Absolute Error', value: quality_metrics.varianceAbsError, description: 'Variance preservation accuracy' },
    { metric: 'Avg Wasserstein Distance', value: quality_metrics.avgWassersteinDistance, description: 'Distribution similarity measure' },
    { metric: 'Avg Correlation Difference', value: quality_metrics.avgCorrelationDifference, description: 'Sensor correlation preservation' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FidelityScore score={quality_metrics.syntheticFidelityScore} />
        <MetricsTable
          title="Quantitative Metrics"
          subtitle="Statistical comparison between real and synthetic data"
          metrics={qualityMetrics}
        />
      </div>

      <div>
        <h3 className="text-sm font-medium text-foreground mb-4">Correlation Matrix Similarity</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CorrelationHeatmap
            title="Real Telemetry Correlation"
            data={correlations.real}
          />
          <CorrelationHeatmap
            title="Synthetic Telemetry Correlation"
            data={correlations.synthetic}
          />
        </div>
      </div>

      {/* Sensor Distribution - Placeholder or fetch if available */}
      {/* <SensorDistributionChart data={sensorDistributions} /> */}
    </div>
  );
}
