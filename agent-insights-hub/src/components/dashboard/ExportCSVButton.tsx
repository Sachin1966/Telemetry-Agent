import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { exportMetricsAsCSV } from '@/lib/exportUtils';
import { toast } from '@/hooks/use-toast';

interface ExportCSVButtonProps<T extends Record<string, unknown>> {
  data: T[];
  filename: string;
  headers?: { key: keyof T; label: string }[];
  label?: string;
}

export function ExportCSVButton<T extends Record<string, unknown>>({ 
  data, 
  filename, 
  headers,
  label = 'Export CSV'
}: ExportCSVButtonProps<T>) {
  const handleExport = () => {
    exportMetricsAsCSV(data, filename, headers);
    toast({
      title: 'Data Exported',
      description: `${filename}.csv has been downloaded`,
    });
  };

  return (
    <Button variant="outline" size="sm" onClick={handleExport} className="h-7 px-2 gap-1.5">
      <Download className="w-3.5 h-3.5" />
      <span className="text-xs">{label}</span>
    </Button>
  );
}
