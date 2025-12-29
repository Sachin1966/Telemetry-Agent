import { Download, FileImage, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { exportChartAsPNG, exportChartAsSVG } from '@/lib/exportUtils';
import { toast } from '@/hooks/use-toast';

interface ExportButtonProps {
  chartId: string;
  filename: string;
}

export function ExportChartButton({ chartId, filename }: ExportButtonProps) {
  const handleExportPNG = async () => {
    await exportChartAsPNG(chartId, filename);
    toast({
      title: 'Chart Exported',
      description: `${filename}.png has been downloaded`,
    });
  };

  const handleExportSVG = () => {
    exportChartAsSVG(chartId, filename);
    toast({
      title: 'Chart Exported',
      description: `${filename}.svg has been downloaded`,
    });
  };

  return (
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
