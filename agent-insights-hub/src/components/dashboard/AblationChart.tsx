import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { AblationExperiment } from '@/types/agent';

interface AblationChartProps {
  experiments: AblationExperiment[];
}

export function AblationChart({ experiments }: AblationChartProps) {
  const data = experiments.map(exp => ({
    name: exp.name,
    fidelity: exp.fidelityScore,
    convergence: exp.convergenceIteration / 10, // Scale for visualization
  }));

  return (
    <div className="chart-container">
      <div className="mb-4">
        <h3 className="text-sm font-medium text-foreground">Fidelity Comparison</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Synthetic data quality across model variants</p>
      </div>

      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis 
              dataKey="name" 
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <YAxis 
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              domain={[0, 80]}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 500 }}
              formatter={(value: number, name: string) => [
                name === 'fidelity' ? `${value.toFixed(1)}%` : `${(value * 10).toFixed(0)} iter`,
                name === 'fidelity' ? 'Fidelity Score' : 'Convergence'
              ]}
            />
            <Legend 
              wrapperStyle={{ fontSize: '12px' }}
              iconType="circle"
              iconSize={8}
            />
            <Bar 
              dataKey="fidelity" 
              fill="hsl(var(--chart-1))" 
              name="Fidelity Score"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
