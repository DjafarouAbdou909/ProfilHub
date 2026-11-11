import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import { useEffect, useRef } from 'react';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const FONT = { family: "'Funnel Sans', system-ui, sans-serif", size: 12 };

export function BarChart({ points, label, color = '#1f5bf2', unit = 'visite' }: {
  points: { date: string; count: number }[]; label: string; color?: string; unit?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current) return;
    const last = points.length - 1;
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        labels: points.map((p) => p.date),
        datasets: [{
          data: points.map((p) => p.count),
          // Today stands out; the other days are lighter.
          backgroundColor: points.map((_, i) => (i === last ? color : `${color}8c`)),
          hoverBackgroundColor: color,
          borderRadius: 5,
          borderSkipped: false,
          maxBarThickness: 22,
          minBarLength: 3,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0a1428',
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
            titleFont: { ...FONT, weight: 600 },
            bodyFont: FONT,
            callbacks: { label: (item) => `${item.parsed.y} ${unit}${(item.parsed.y ?? 0) > 1 ? 's' : ''}` },
          },
        },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: '#818a9b', font: FONT, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: '#eef1f6' },
            ticks: { color: '#818a9b', font: FONT, precision: 0, maxTicksLimit: 5 },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [points, color, unit]);
  return <div className="chart"><canvas ref={canvas} aria-label={label} role="img" /></div>;
}
