import type { CorrelationMatrix } from '@/types/agent';

interface CorrelationHeatmapProps {
  title: string;
  data: CorrelationMatrix;
}

export function CorrelationHeatmap({ title, data }: CorrelationHeatmapProps) {
  const getColor = (value: number) => {
    // Blue for negative, white for zero, red for positive
    if (value >= 0) {
      const intensity = Math.min(value, 1);
      return `rgba(37, 99, 235, ${intensity * 0.8})`;
    } else {
      const intensity = Math.min(Math.abs(value), 1);
      return `rgba(239, 68, 68, ${intensity * 0.8})`;
    }
  };

  const cellSize = 20;

  return (
    <div className="metric-card">
      <h3 className="text-sm font-medium text-foreground mb-4">{title}</h3>
      
      <div className="overflow-x-auto">
        <div className="inline-block">
          {/* Header row */}
          <div className="flex">
            <div style={{ width: cellSize, height: cellSize }} />
            {data.labels.map((label, i) => (
              <div 
                key={i}
                style={{ width: cellSize, height: cellSize }}
                className="flex items-center justify-center text-[9px] text-muted-foreground font-mono"
              >
                {label}
              </div>
            ))}
          </div>
          
          {/* Matrix rows */}
          {data.values.map((row, i) => (
            <div key={i} className="flex">
              <div 
                style={{ width: cellSize, height: cellSize }}
                className="flex items-center justify-center text-[9px] text-muted-foreground font-mono"
              >
                {data.labels[i]}
              </div>
              {row.map((value, j) => (
                <div
                  key={j}
                  style={{ 
                    width: cellSize, 
                    height: cellSize,
                    backgroundColor: getColor(value)
                  }}
                  className="border border-background/50"
                  title={`${data.labels[i]} × ${data.labels[j]}: ${value.toFixed(2)}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-2 mt-4">
        <span className="text-[10px] text-muted-foreground">-1.0</span>
        <div className="flex h-3">
          <div className="w-8 h-full bg-gradient-to-r from-red-500 to-white" />
          <div className="w-8 h-full bg-gradient-to-r from-white to-blue-500" />
        </div>
        <span className="text-[10px] text-muted-foreground">+1.0</span>
      </div>
    </div>
  );
}
