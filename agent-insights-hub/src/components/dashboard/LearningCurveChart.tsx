import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts';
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
import { cn } from '@/lib/utils';
import { AgentState, LearningDataPoint } from '@/types/agent';

interface LearningCurveChartProps {
  data: LearningDataPoint[];
  state: AgentState | string;
}

export function LearningCurveChart({ data, state }: LearningCurveChartProps) {
  const isMonitoring = String(state).includes('IDLE');

  const formattedData = data.map(d => ({
    iteration: d.iteration,
    loss: Number(d.loss.toFixed(4)),
    kld: Number(d.kld.toFixed(4)),
  }));

  const handleExportPNG = () => {
    exportChartAsPNG('learning-curve-chart', 'learning_curve');
    toast({ title: 'Chart Exported', description: 'learning_curve.png downloaded' });
  };

  const handleExportSVG = () => {
    exportChartAsSVG('learning-curve-chart', 'learning_curve');
    toast({ title: 'Chart Exported', description: 'learning_curve.svg downloaded' });
  };

  const handleExportCSV = () => {
    exportMetricsAsCSV(formattedData, 'learning_curve_data', [
      { key: 'iteration', label: 'Iteration' },
      { key: 'loss', label: 'Loss' },
      { key: 'kld', label: 'Latent KLD' },
    ]);
    toast({ title: 'Data Exported', description: 'learning_curve_data.csv downloaded' });
  };

  // Custom label to show only the last value
  const LastPointLabel = (props: any) => {
    const { x, y, value, index } = props;
    const isLast = index === formattedData.length - 1;

    if (isLast) {
      return (
        <text x={x} y={y} dy={-10} fill="currentColor" fontSize={12} textAnchor="middle" className="fill-foreground font-bold">
          {value}
        </text>
      );
    }
    return null;
  };

  return (
    <div className="chart-container">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">Real-Time Learning Curve</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Loss and KLD vs Training Iteration</p>
        </div>
        <div className="flex items-center gap-2">
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full",
            isMonitoring ? "bg-status-completed/10" : "bg-status-learning/10"
          )}>
            <div className={cn(
              "w-1.5 h-1.5 rounded-full",
              isMonitoring ? "bg-status-completed" : "bg-status-learning animate-pulse-soft"
            )} />
            <span className={cn(
              "text-xs font-medium",
              isMonitoring ? "text-status-completed" : "text-status-learning"
            )}>
              {isMonitoring ? "Historical (Converged)" : "Live"}
            </span>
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
      </div>

      <div id="learning-curve-chart" className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formattedData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="iteration"
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
              label={{ value: 'Iteration', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#6b7280' }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
              label={{ value: 'Value', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#6b7280' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '12px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
              }}
              labelStyle={{ color: '#111827', fontWeight: 500 }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
              iconType="circle"
              iconSize={8}
            />
            {/* Loss Line - Primary Blue */}
            <Line
              type="monotone"
              dataKey="loss"
              stroke="#2563eb"
              strokeWidth={2}
              dot={false}
              name="Loss"
              isAnimationActive={false} // Disable animation for better export reliability
            >
              {/* @ts-ignore */}
              <LabelList content={<LastPointLabel />} />
            </Line>
            {/* KLD Line - Rose/Pink */}
            <Line
              type="monotone"
              dataKey="kld"
              stroke="#e11d48"
              strokeWidth={2}
              dot={false}
              name="Latent KLD"
              isAnimationActive={false}
            >
              {/* @ts-ignore */}
              <LabelList content={<LastPointLabel />} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
