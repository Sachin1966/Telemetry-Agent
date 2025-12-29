
import { Brain, ArrowRight, Activity, Download } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DashboardData } from '@/services/api';

interface ReasoningPanelProps {
    logs: DashboardData['recent_logs'];
}

export function ReasoningPanel({ logs }: ReasoningPanelProps) {
    // Filter only logs that have reasoning data
    const reasoningLogs = logs.filter(l => l.reasoning).slice().reverse();

    const handleDownloadReport = () => {
        // Generate simple text report
        let content = "AGENT OPERATIONAL REASONING REPORT\n";
        content += `Generated: ${new Date().toLocaleString()}\n`;
        content += "========================================\n\n";

        reasoningLogs.forEach(log => {
            content += `[${new Date(log.timestamp).toLocaleString()}] ${log.message}\n`;
            content += `OBSERVATION: ${log.reasoning?.observation}\n`;
            content += `CAUSE:       ${log.reasoning?.cause}\n`;
            content += `PLAN:        ${log.reasoning?.plan}\n`;
            content += "----------------------------------------\n\n";
        });

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'agent_reasoning_report.txt';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (reasoningLogs.length === 0) return null;

    return (
        <div className="metric-card bg-gradient-to-br from-card to-muted/20 border-l-4 border-l-primary/50">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-primary/10 rounded-md">
                        <Brain className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-foreground">Explainable Reasoning Layer</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">Automated decision transparency</p>
                    </div>
                </div>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={handleDownloadReport}>
                    <Download className="w-3 h-3" />
                    Export Report
                </Button>
            </div>

            <ScrollArea className="h-[250px] pr-4">
                <div className="space-y-6 relative ml-2">
                    {/* Timeline Line */}
                    <div className="absolute left-0 top-2 bottom-0 w-px bg-border" />

                    {reasoningLogs.map((log, idx) => (
                        <div key={idx} className="relative pl-6">
                            {/* Timeline Dot */}
                            <div className="absolute left-[-4px] top-1.5 w-2 h-2 rounded-full ring-4 ring-card bg-primary" />

                            <div className="mb-1 flex items-center justify-between">
                                <span className="text-xs font-mono text-muted-foreground">
                                    {new Date(log.timestamp).toLocaleTimeString()}
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-primary/80">
                                    {log.type}
                                </span>
                            </div>

                            <div className="p-3 bg-muted/40 rounded-lg border border-border/50">
                                <h4 className="text-sm font-medium mb-2">{log.message}</h4>
                                <div className="space-y-2 text-xs">
                                    <div className="grid grid-cols-[80px_1fr] gap-2">
                                        <span className="text-muted-foreground font-semibold">OBSERVATION</span>
                                        <span className="text-foreground">{log.reasoning?.observation}</span>
                                    </div>
                                    <div className="grid grid-cols-[80px_1fr] gap-2">
                                        <span className="text-muted-foreground font-semibold">CAUSE</span>
                                        <span className="text-foreground">{log.reasoning?.cause}</span>
                                    </div>
                                    <div className="grid grid-cols-[80px_1fr] gap-2">
                                        <span className="text-muted-foreground font-semibold">PLAN</span>
                                        <span className="text-primary font-medium flex items-center gap-1">
                                            {log.reasoning?.plan}
                                            <ArrowRight className="w-3 h-3" />
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </ScrollArea>
        </div>
    );
}
