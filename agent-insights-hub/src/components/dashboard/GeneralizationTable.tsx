import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ArrowRight, Download } from 'lucide-react';
import { exportMetricsAsCSV } from '@/lib/exportUtils';
import { toast } from '@/hooks/use-toast';
import type { GeneralizationResult } from '@/types/agent';
import { cn } from '@/lib/utils';

interface GeneralizationTableProps {
  results: GeneralizationResult[];
}

export function GeneralizationTable({ results }: GeneralizationTableProps) {
  const handleExportCSV = () => {
    const csvData = results.map(r => ({
      trainDataset: r.trainDataset,
      evalDataset: r.evalDataset,
      fidelityScore: r.fidelityScore,
      meanAbsError: r.metrics.meanAbsError,
      correlationDiff: r.metrics.correlationDiff,
    }));
    exportMetricsAsCSV(csvData, 'generalization_results', [
      { key: 'trainDataset', label: 'Train Dataset' },
      { key: 'evalDataset', label: 'Eval Dataset' },
      { key: 'fidelityScore', label: 'Fidelity (%)' },
      { key: 'meanAbsError', label: 'Mean Abs Error' },
      { key: 'correlationDiff', label: 'Correlation Diff' },
    ]);
    toast({ title: 'Data Exported', description: 'generalization_results.csv downloaded' });
  };

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">Cross-Dataset Generalization</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Evaluating synthetic data quality when trained on one dataset and evaluated on another</p>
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
              <TableHead className="text-xs font-medium text-muted-foreground">Train → Eval</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Fidelity Score</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Mean Abs Error</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Correlation Diff</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((result, idx) => (
              <TableRow key={idx} className="border-border">
                <TableCell className="py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm text-foreground">{result.trainDataset}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground" />
                    <span className="font-mono text-sm text-foreground">{result.evalDataset}</span>
                  </div>
                </TableCell>
                <TableCell className={cn(
                  "text-sm font-mono text-right py-3",
                  result.fidelityScore >= 50 ? "text-status-completed" : "text-status-idle"
                )}>
                  {result.fidelityScore.toFixed(1)}%
                </TableCell>
                <TableCell className="text-sm font-mono text-muted-foreground text-right py-3">
                  {result.metrics.meanAbsError.toFixed(4)}
                </TableCell>
                <TableCell className="text-sm font-mono text-muted-foreground text-right py-3">
                  {result.metrics.correlationDiff.toFixed(4)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 p-3 bg-muted/50 rounded-lg">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Interpretation:</span> Fidelity scores decrease as 
          evaluation datasets differ more from training data. This expected behavior confirms the model 
          captures dataset-specific patterns rather than generic noise.
        </p>
      </div>
    </div>
  );
}
