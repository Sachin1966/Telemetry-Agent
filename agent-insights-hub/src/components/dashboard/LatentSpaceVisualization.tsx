import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Download, FileImage, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { exportChartAsPNG, exportChartAsSVG, exportMetricsAsCSV } from '@/lib/exportUtils';
import { toast } from '@/hooks/use-toast';
import type { LatentPoint } from '@/types/agent';

interface LatentSpaceVisualizationProps {
  data: LatentPoint[];
}

const clusterColors: Record<string, string> = {
  'Normal': 'hsl(var(--chart-1))',
  'Degrading': 'hsl(var(--chart-4))',
  'Critical': 'hsl(var(--chart-3))',
};

export function LatentSpaceVisualization({ data }: LatentSpaceVisualizationProps) {
  const clusters = ['Normal', 'Degrading', 'Critical'];
  
  const scatterData = clusters.map(cluster => ({
    name: cluster,
    data: data.filter(d => d.cluster === cluster).map(d => ({ x: d.x, y: d.y })),
    color: clusterColors[cluster],
  }));

  const handleExportPNG = () => {
    exportChartAsPNG('latent-space-chart', 'latent_space');
    toast({ title: 'Chart Exported', description: 'latent_space.png downloaded' });
  };

  const handleExportSVG = () => {
    exportChartAsSVG('latent-space-chart', 'latent_space');
    toast({ title: 'Chart Exported', description: 'latent_space.svg downloaded' });
  };

  const handleExportCSV = () => {
    const csvData = data.map(d => ({
      x: Number(d.x.toFixed(4)),
      y: Number(d.y.toFixed(4)),
      cluster: d.cluster,
      regime: d.regime,
    }));
    exportMetricsAsCSV(csvData, 'latent_space_data', [
      { key: 'x', label: 'PC1' },
      { key: 'y', label: 'PC2' },
      { key: 'cluster', label: 'Cluster' },
      { key: 'regime', label: 'Regime' },
    ]);
    toast({ title: 'Data Exported', description: 'latent_space_data.csv downloaded' });
  };

  return (
    <div className="chart-container">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">Latent Space Visualization (PCA)</h3>
          <p className="text-xs text-muted-foreground mt-0.5">2D projection of learned latent representations colored by system regime</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 px-2">
              <Download className="w-3.5 h-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleExportPNG}>
              <FileImage className="w-4 h-4 mr-2" />
              Export as PNG
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportSVG}>
              <FileCode className="w-4 h-4 mr-2" />
              Export as SVG
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportCSV}>
              <Download className="w-4 h-4 mr-2" />
              Export as CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div id="latent-space-chart" className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              type="number" 
              dataKey="x" 
              name="PC1"
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              domain={[-4, 4]}
              label={{ value: 'Principal Component 1', position: 'insideBottom', offset: -10, fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name="PC2"
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              domain={[-3, 3]}
              label={{ value: 'PC2', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 500 }}
              formatter={(value: number) => value.toFixed(3)}
            />
            <Legend 
              wrapperStyle={{ fontSize: '12px' }}
              iconType="circle"
              iconSize={8}
            />
            {scatterData.map((cluster) => (
              <Scatter 
                key={cluster.name}
                name={cluster.name} 
                data={cluster.data} 
                fill={cluster.color}
                opacity={0.7}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 p-3 bg-muted/50 rounded-lg">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Latent space analysis:</span> Clear cluster separation 
          indicates the model has learned meaningful representations of different operational regimes. 
          Normal operations form a tight cluster, while degrading and critical states show distinct trajectories.
        </p>
      </div>
    </div>
  );
}
