
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useState } from 'react';

interface GenerationMetric {
    timestamp: string;
    temperature: number;
    latent_variance: number;
    diversity_score: number;
}

interface ExplorationChartsProps {
    data: GenerationMetric[];
}

export function ExplorationCharts({ data }: ExplorationChartsProps) {
    const [temperature, setTemperature] = useState([0.8]);
    const [exploratoryMode, setExploratoryMode] = useState(false);

    if (!data || data.length === 0) return null;

    // Format data for chart
    const formattedData = data.map(d => ({
        ...d,
        timestamp: new Date(d.timestamp).toLocaleTimeString(),
        temperature: Number(d.temperature.toFixed(2)),
        latent_variance: Number(d.latent_variance.toFixed(3)),
        diversity_score: Number(d.diversity_score.toFixed(3)),
    }));

    const currentVariance = formattedData[formattedData.length - 1]?.latent_variance || 0;
    const currentDiversity = formattedData[formattedData.length - 1]?.diversity_score || 0;

    return (
        <div className="space-y-6">
            {/* Controls */}
            <div className="metric-card bg-muted/30">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-foreground">Generation Controls</h3>
                    <Badge variant={exploratoryMode ? "default" : "secondary"}>
                        {exploratoryMode ? "Exploratory Mode" : "Stable Mode"}
                    </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-sm text-muted-foreground">Latent Temperature</Label>
                            <span className="font-mono text-sm">{temperature[0]}</span>
                        </div>
                        <Slider
                            value={temperature}
                            onValueChange={setTemperature}
                            max={2.0}
                            step={0.1}
                            className="w-full"
                        />
                        <p className="text-[10px] text-muted-foreground">Higher temperature increases diversity but may reduce stability.</p>
                    </div>

                    <div className="flex items-center justify-between space-x-2">
                        <div className="space-y-1">
                            <Label className="text-sm text-muted-foreground">Exploratory Sampling</Label>
                            <p className="text-[10px] text-muted-foreground">Allow interpolation between regimes</p>
                        </div>
                        <Switch checked={exploratoryMode} onCheckedChange={setExploratoryMode} />
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Latent Variance Chart */}
                <div className="metric-card">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-medium text-foreground">Latent Variance</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">Spread of latent codes over time</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-muted-foreground">Current Variance</p>
                            <p className="text-lg font-mono font-bold text-primary">{currentVariance.toFixed(3)}</p>
                        </div>
                    </div>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={formattedData}>
                                <defs>
                                    <linearGradient id="colorVar" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                                <XAxis dataKey="timestamp" tick={false} axisLine={false} />
                                <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
                                <Area type="monotone" dataKey="latent_variance" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorVar)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Diversity Score Chart */}
                <div className="metric-card">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-medium text-foreground">Diversity Score</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">Uniqueness of generated samples</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-muted-foreground">Current Score</p>
                            <p className="text-lg font-mono font-bold text-chart-2">{currentDiversity.toFixed(3)}</p>
                        </div>
                    </div>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={formattedData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                                <XAxis dataKey="timestamp" tick={false} axisLine={false} />
                                <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
                                <Line type="monotone" dataKey="diversity_score" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                                <Line type="monotone" dataKey="temperature" stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" strokeWidth={1} dot={false} name="Temperature Factor" />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
