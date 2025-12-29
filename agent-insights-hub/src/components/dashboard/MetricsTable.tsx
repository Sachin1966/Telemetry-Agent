import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface MetricRow {
  metric: string;
  value: string | number;
  description?: string;
}

interface MetricsTableProps {
  title: string;
  subtitle?: string;
  metrics: MetricRow[];
}

export function MetricsTable({ title, subtitle, metrics }: MetricsTableProps) {
  return (
    <div className="metric-card">
      <div className="mb-4">
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>

      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-xs font-medium text-muted-foreground">Metric</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground text-right">Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {metrics.map((row, idx) => (
            <TableRow key={idx} className="border-border">
              <TableCell className="text-sm text-foreground py-3">
                {row.metric}
                {row.description && (
                  <span className="block text-xs text-muted-foreground mt-0.5">{row.description}</span>
                )}
              </TableCell>
              <TableCell className="text-sm font-mono text-foreground text-right py-3">
                {typeof row.value === 'number' ? row.value.toFixed(4) : row.value}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
