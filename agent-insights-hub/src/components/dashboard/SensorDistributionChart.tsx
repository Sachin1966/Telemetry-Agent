import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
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
import type { SensorDistribution } from '@/types/agent';

interface SensorDistributionChartProps {
  data: SensorDistribution[];
}

export function SensorDistributionChart({ data }: SensorDistributionChartProps) {
  const formattedData = data.map(d => ({
    sensor: `S${d.sensorIndex}`,
    sensorIndex: d.sensorIndex,
    distance: Number(d.distance.toFixed(4)),
  }));

  const handleExportPNG = () => {
    exportChartAsPNG('sensor-distribution-chart', 'sensor_distribution');
    toast({ title: 'Chart Exported', description: 'sensor_distribution.png downloaded' });
  };

  const handleExportSVG = () => {
    exportChartAsSVG('sensor-distribution-chart', 'sensor_distribution');
    toast({ title: 'Chart Exported', description: 'sensor_distribution.svg downloaded' });
  };

  const handleExportCSV = () => {
    exportMetricsAsCSV(formattedData, 'sensor_distribution_data', [
      { key: 'sensorIndex', label: 'Sensor Index' },
      { key: 'distance', label: 'Wasserstein Distance' },
    ]);
    toast({ title: 'Data Exported', description: 'sensor_distribution_data.csv downloaded' });
  };

  return (
    <div className="chart-container">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">Distribution Distance Per Sensor</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Wasserstein distance between real and synthetic distributions</p>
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

      <div id="sensor-distribution-chart" className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formattedData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis 
              dataKey="sensor" 
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <YAxis 
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 500 }}
              formatter={(value: number) => [value.toFixed(4), 'Distance']}
            />
            <Bar dataKey="distance" radius={[4, 4, 0, 0]}>
              {formattedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.distance > 0.12 ? 'hsl(var(--chart-3))' : 'hsl(var(--chart-2))'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
