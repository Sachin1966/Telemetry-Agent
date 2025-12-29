export function exportChartAsPNG(elementId: string, filename: string): void {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id "${elementId}" not found`);
    return;
  }

  // Use canvas-based approach
  const svgElement = element.querySelector('svg');
  if (!svgElement) {
    console.error('No SVG element found in container');
    return;
  }

  // Clone node to avoid modifying live DOM
  const clonedSvg = svgElement.cloneNode(true) as SVGElement;

  // Explicitly set dimensions if missing (common in Recharts)
  if (!clonedSvg.getAttribute('width')) clonedSvg.setAttribute('width', `${svgElement.clientWidth}`);
  if (!clonedSvg.getAttribute('height')) clonedSvg.setAttribute('height', `${svgElement.clientHeight}`);

  // FIX: Force visible colors for dark-mode elements on white background
  // 1. Text elements: Force black
  const textElements = clonedSvg.querySelectorAll('text');
  textElements.forEach(text => {
    text.style.fill = '#000000';
    text.style.stroke = 'none'; // Ensure clean text
  });

  // 2. Path/Line elements (Common in Area/Line charts)
  // Recharts often uses 'stroke' for lines. If it's variable (CSS var), it might be white.
  // We can't easily compute styles of clones, so we assume "stroke" is the line color.
  // If we identify it as a grid line, keep it light.
  const pathElements = clonedSvg.querySelectorAll('path, line, rect');
  pathElements.forEach((el: SVGElement) => {
    const classStr = el.getAttribute('class') || '';
    const style = el.getAttribute('style') || '';

    // Keep grid lines light
    if (classStr.includes('recharts-cartesian-grid')) {
      el.setAttribute('stroke', '#e5e7eb'); // Light gray
      return;
    }

    // Main chart lines/areas
    // Note: Recharts puts the main curve in a 'path' often without specific classes if custom
    // But we can check if it has a stroke.
    // A simple heuristic: force all strokes to be a darker shade if they are likely the data
    // For now, let's force a dark blue for strokes to ensure visibility if they are data lines
    if (classStr.includes('recharts-line-curve') || classStr.includes('recharts-area-area')) {
      // If area, we might have fill.
      el.style.stroke = '#2563eb'; // Blue-600
      if (el.getAttribute('fill') && el.getAttribute('fill') !== 'none') {
        // It's an area
        el.style.fill = '#3b82f6'; // Blue-500
        el.style.fillOpacity = '0.2';
      }
    }

    // Fallback: If it's a generic path and not text/grid, and has a stroke, darken it
    const stroke = el.getAttribute('stroke');
    if (stroke && stroke !== 'none' && !classStr.includes('grid')) {
      // Only override if it looks like a variable or system color
      if (stroke.includes('var(') || stroke.includes('hsl')) {
        el.style.stroke = '#2563eb';
      }
    }
  });

  // Specific fix for Recharts: ".recharts-layer.recharts-line"
  const lines = clonedSvg.querySelectorAll('.recharts-line path');
  lines.forEach(line => {
    const el = line as SVGElement;
    const existingStroke = el.style.stroke || el.getAttribute('stroke') || '';
    // Only force blue if no color or using variables
    if (!existingStroke || existingStroke.includes('var(')) {
      el.style.stroke = '#2563eb';
      el.style.strokeWidth = '2px';
    }
  });

  const areas = clonedSvg.querySelectorAll('.recharts-area-curve');
  areas.forEach(area => {
    const el = area as SVGElement;
    const existingStroke = el.style.stroke || el.getAttribute('stroke') || '';
    if (!existingStroke || existingStroke.includes('var(')) {
      el.style.stroke = '#2563eb';
    }
  });

  const svgData = new XMLSerializer().serializeToString(clonedSvg);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();

  // Encode SVG string to base64 for reliable loading
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  img.onload = () => {
    // 2x scaling for high DPI
    const width = svgElement.clientWidth * 2;
    const height = svgElement.clientHeight * 2;

    canvas.width = width;
    canvas.height = height;

    if (ctx) {
      // 1. Fill white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // 2. Scale and Draw
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);

      // 3. Download
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }

    URL.revokeObjectURL(url);
  };

  img.onerror = (e) => {
    console.error("Error loading SVG for export", e);
  };

  img.src = url;
}

export function exportChartAsSVG(elementId: string, filename: string): void {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id "${elementId}" not found`);
    return;
  }

  const svgElement = element.querySelector('svg');
  if (!svgElement) {
    console.error('No SVG element found in container');
    return;
  }

  const svgData = new XMLSerializer().serializeToString(svgElement);
  const blob = new Blob([svgData], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.download = `${filename}.svg`;
  link.href = url;
  link.click();

  URL.revokeObjectURL(url);
}

export function exportMetricsAsCSV<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  headers?: { key: keyof T; label: string }[]
): void {
  if (data.length === 0) {
    console.error('No data to export');
    return;
  }

  const keys = headers ? headers.map(h => h.key) : (Object.keys(data[0]) as (keyof T)[]);
  const headerRow = headers
    ? headers.map(h => h.label).join(',')
    : keys.join(',');

  const rows = data.map(item =>
    keys.map(key => {
      const value = item[key];
      if (typeof value === 'string' && value.includes(',')) {
        return `"${value}"`;
      }
      return String(value ?? '');
    }).join(',')
  );

  const csvContent = [headerRow, ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.download = `${filename}.csv`;
  link.href = url;
  link.click();

  URL.revokeObjectURL(url);
}

export function exportJSONReport<T>(data: T, filename: string): void {
  const jsonContent = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.download = `${filename}.json`;
  link.href = url;
  link.click();

  URL.revokeObjectURL(url);
}
