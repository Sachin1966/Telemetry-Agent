
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { cn } from '@/lib/utils';

interface DriftMetric {
    timestamp: string;
    drift_score: number;
    threshold: number;
}

interface DriftChartProps {
    data: DriftMetric[];
}

export function DriftChart({ data }: DriftChartProps) {
    if (!data || data.length === 0) return null;

    // Format data for chart
    const formattedData = data.map(d => ({
        ...d,
        timestamp: new Date(d.timestamp).toLocaleTimeString(),
        drift_score: Number(d.drift_score.toFixed(3)),
    }));

    const currentScore = formattedData[formattedData.length - 1]?.drift_score || 0;
    const threshold = formattedData[0]?.threshold || 0.5;
    const isDrifting = currentScore > threshold;

    return (
        <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-foreground">Drift Monitoring</h3>
                        {isDrifting && <span className="flex h-2 w-2 rounded-full bg-destructive animate-pulse" />}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">Distribution Shift vs Time</p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-muted-foreground">Current Score</p>
                    <p className={cn("text-lg font-mono font-bold", isDrifting ? "text-destructive" : "text-status-completed")}>
                        {currentScore.toFixed(3)}
                    </p>
                </div>
            </div>

            <div className="h-[150px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={formattedData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorDrift" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={isDrifting ? "hsl(var(--destructive))" : "hsl(var(--primary))"} stopOpacity={0.3} />
                                <stop offset="95%" stopColor={isDrifting ? "hsl(var(--destructive))" : "hsl(var(--primary))"} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                            dataKey="timestamp"
                            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                            tickLine={false}
                            axisLine={false}
                            interval="preserveStartEnd"
                            minTickGap={30}
                        />
                        <YAxis
                            domain={[0, 1]}
                            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                                fontSize: '12px'
                            }}
                        />
                        <ReferenceLine y={threshold} stroke="hsl(var(--destructive))" strokeDasharray="3 3" label={{ value: 'Threshold', fontSize: 10, fill: 'hsl(var(--destructive))', position: 'insideTopLeft' }} />
                        <Area
                            type="monotone"
                            dataKey="drift_score"
                            stroke={isDrifting ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
                            fillOpacity={1}
                            fill="url(#colorDrift)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
