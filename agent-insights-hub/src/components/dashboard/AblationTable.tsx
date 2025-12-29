import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, X, Download } from 'lucide-react';
import { exportMetricsAsCSV } from '@/lib/exportUtils';
import { toast } from '@/hooks/use-toast';
import type { AblationExperiment } from '@/types/agent';
import { cn } from '@/lib/utils';

interface AblationTableProps {
  experiments: AblationExperiment[];
}

export function AblationTable({ experiments }: AblationTableProps) {
  const maxFidelity = Math.max(...experiments.map(e => e.fidelityScore));

  const handleExportCSV = () => {
    const csvData = experiments.map(exp => ({
      name: exp.name,
      modelType: exp.modelType,
      latentDim: exp.latentDim,
      streaming: exp.streaming ? 'Yes' : 'No',
      fidelityScore: exp.fidelityScore,
      trainingTime: exp.trainingTime,
      convergenceIteration: exp.convergenceIteration,
    }));
    exportMetricsAsCSV(csvData, 'ablation_study_results', [
      { key: 'name', label: 'Experiment' },
      { key: 'modelType', label: 'Model Type' },
      { key: 'latentDim', label: 'Latent Dim' },
      { key: 'streaming', label: 'Streaming' },
      { key: 'fidelityScore', label: 'Fidelity (%)' },
      { key: 'trainingTime', label: 'Train Time' },
      { key: 'convergenceIteration', label: 'Convergence Iter' },
    ]);
    toast({ title: 'Data Exported', description: 'ablation_study_results.csv downloaded' });
  };

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">Ablation Study Results</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Impact of architectural and configuration choices</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCSV} className="h-7 px-2 gap-1.5">
          <Download className="w-3.5 h-3.5" />
          <span className="text-xs">Export CSV</span>
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-xs font-medium text-muted-foreground">Experiment</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Model</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-center">Latent Dim</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-center">Streaming</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Fidelity</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Train Time</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Convergence</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {experiments.map((exp, idx) => (
              <TableRow key={idx} className="border-border">
                <TableCell className="font-mono text-sm text-foreground py-3">
                  {exp.name}
                  {exp.fidelityScore === maxFidelity && (
                    <Badge variant="secondary" className="ml-2 text-[10px] bg-status-completed/10 text-status-completed">
                      Best
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground py-3">
                  {exp.modelType}
                </TableCell>
                <TableCell className="text-sm font-mono text-foreground text-center py-3">
                  {exp.latentDim}
                </TableCell>
                <TableCell className="text-center py-3">
                  {exp.streaming ? (
                    <Check className="w-4 h-4 text-status-completed mx-auto" />
                  ) : (
                    <X className="w-4 h-4 text-muted-foreground/50 mx-auto" />
                  )}
                </TableCell>
                <TableCell className={cn(
                  "text-sm font-mono text-right py-3",
                  exp.fidelityScore === maxFidelity ? "text-status-completed font-semibold" : "text-foreground"
                )}>
                  {exp.fidelityScore.toFixed(1)}%
                </TableCell>
                <TableCell className="text-sm font-mono text-muted-foreground text-right py-3">
                  {exp.trainingTime}
                </TableCell>
                <TableCell className="text-sm font-mono text-muted-foreground text-right py-3">
                  {exp.convergenceIteration}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
