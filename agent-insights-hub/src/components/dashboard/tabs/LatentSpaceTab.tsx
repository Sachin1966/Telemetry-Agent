import { LatentSpaceVisualization } from '../LatentSpaceVisualization';
import { ExplorationCharts } from '../ExplorationCharts';
import { DashboardData } from '@/services/api';

interface LatentSpaceTabProps {
  data?: DashboardData;
}

export function LatentSpaceTab({ data }: LatentSpaceTabProps) {
  // Basic mapping or empty if backend doesn't send points yet
  const latentPoints = data?.latent_space || [];

  const latentSpaceData = latentPoints;

  // Calculate cluster statistics
  const clusters = ['Normal', 'Degrading', 'Critical'];
  const clusterStats = clusters.map(cluster => {
    const points = latentSpaceData.filter(p => p.cluster === cluster);
    const avgX = points.length > 0 ? points.reduce((sum, p) => sum + p.x, 0) / points.length : 0;
    const avgY = points.length > 0 ? points.reduce((sum, p) => sum + p.y, 0) / points.length : 0;
    return { cluster, count: points.length, centroid: { x: avgX, y: avgY } };
  });

  if (latentSpaceData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg border-dashed h-[500px]">
        <div className="p-4 rounded-full bg-muted mb-4">
          <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-foreground">Latent Space Empty</h3>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm">
          No latent embeddings available yet. The agent needs to process data to form a latent space.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="metric-card">
        <div className="mb-4">
          <h3 className="text-sm font-medium text-foreground">Latent Space Exploration</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Visualization and analysis of learned latent representations
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Latent Dimension</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">16</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Visualization Method</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">PCA</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Samples Visualized</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">{latentSpaceData.length}</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Identified Clusters</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">3</p>
          </div>
        </div>
      </div>

      <LatentSpaceVisualization data={latentSpaceData} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {clusterStats.map((stat, idx) => (
          <div key={idx} className="metric-card">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-3 h-3 rounded-full"
                style={{
                  backgroundColor: stat.cluster === 'Normal'
                    ? 'hsl(var(--chart-1))'
                    : stat.cluster === 'Degrading'
                      ? 'hsl(var(--chart-4))'
                      : 'hsl(var(--chart-3))'
                }}
              />
              <h4 className="text-sm font-medium text-foreground">{stat.cluster} Regime</h4>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Sample count</span>
                <span className="font-mono text-foreground">{stat.count}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Centroid (PC1)</span>
                <span className="font-mono text-foreground">{stat.centroid.x.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Centroid (PC2)</span>
                <span className="font-mono text-foreground">{stat.centroid.y.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="metric-card">
        <h3 className="text-sm font-medium text-foreground mb-3">Interpretation</h3>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            The latent space visualization reveals meaningful structure in the learned representations:
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-chart-1 mt-2 shrink-0" />
              <span><strong className="text-foreground">Normal operations:</strong> Form a compact cluster in the lower-left quadrant, indicating consistent healthy behavior patterns</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-chart-4 mt-2 shrink-0" />
              <span><strong className="text-foreground">Degrading state:</strong> Positioned between normal and critical, showing transitional behavior</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-chart-3 mt-2 shrink-0" />
              <span><strong className="text-foreground">Critical state:</strong> Separated from other clusters, enabling clear anomaly detection</span>
            </li>
          </ul>
          <p className="text-xs text-muted-foreground mt-4 p-3 bg-muted/50 rounded-lg">
            <strong className="text-foreground">Insight:</strong> The clear separation between clusters suggests the VAE has
            learned a disentangled representation where operational regimes are naturally separated. This structure
            can be leveraged for downstream tasks like predictive maintenance and anomaly detection.
          </p>
        </div>
      </div>

      {data?.generation_metrics && (
        <div className="pt-4 border-t border-border">
          <div className="mb-4">
            <h3 className="text-sm font-medium text-foreground">Continuous Exploration</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Real-time analysis of generative diversity and latent variance
            </p>
          </div>
          <ExplorationCharts data={data.generation_metrics} />
        </div>
      )}
    </div>
  );
}
