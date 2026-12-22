import React, { useEffect, useRef } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
  type ChartConfiguration,
  type Plugin,
} from 'chart.js';
import type { SensorReading } from '../types/sensor';
import { formatISTDateTime, formatISTShortTime } from '../utils/formatters';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend
);

interface DistanceChartProps {
  readings: SensorReading[];
  title?: string;
  averageCm?: number | null;
  showAverageLine?: boolean;
  heightClass?: string;
}

const redGlowPlugin: Plugin<'line'> = {
  id: 'redGlowLine',
  beforeDatasetDraw(chart, args) {
    if (args.index !== 0) return;
    const { ctx } = chart;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 32, 32, 0.72)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  },
  afterDatasetDraw(chart, args) {
    if (args.index !== 0) return;
    chart.ctx.restore();
  },
};

export const DistanceChart: React.FC<DistanceChartProps> = ({
  readings,
  title = 'REAL-TIME DISTANCE MONITORING',
  averageCm = null,
  showAverageLine = false,
  heightClass = 'h-72 sm:h-80',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'line', (number | null)[], string> | null>(null);
  const readingsRef = useRef<SensorReading[]>(readings);

  // Keep latest readings reference available inside Chart.js tooltip callbacks
  readingsRef.current = readings;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gradient = ctx.createLinearGradient(0, 0, 0, 320);
    gradient.addColorStop(0, 'rgba(255, 32, 32, 0.24)');
    gradient.addColorStop(1, 'rgba(255, 32, 32, 0.0)');

    const config: ChartConfiguration<'line', (number | null)[], string> = {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Distance (cm)',
            data: [],
            borderColor: '#FF2020',
            backgroundColor: gradient,
            borderWidth: 3,
            fill: true,
            tension: 0.35,
            spanGaps: true,
            pointRadius: 4.5,
            pointHoverRadius: 7,
            pointBackgroundColor: '#FF2020',
            pointBorderColor: '#FFFFFF',
            pointBorderWidth: 1.5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderColor: '#FF2020',
            pointHoverBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        animation: {
          duration: 320,
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              color: '#FFFFFF',
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              boxHeight: 8,
              padding: 16,
              font: {
                family: 'JetBrains Mono, monospace',
                size: 11,
              },
            },
          },
          tooltip: {
            enabled: true,
            backgroundColor: '#151515',
            borderColor: '#FF2020',
            borderWidth: 1,
            titleColor: '#FFFFFF',
            bodyColor: '#FFFFFF',
            padding: 12,
            cornerRadius: 8,
            titleFont: {
              family: 'JetBrains Mono, monospace',
              size: 11,
              weight: 600,
            },
            bodyFont: {
              family: 'JetBrains Mono, monospace',
              size: 12,
            },
            callbacks: {
              title(items) {
                const idx = items[0]?.dataIndex ?? -1;
                const reading = readingsRef.current[idx];
                if (!reading) return '';
                return `${formatISTDateTime(reading.createdAt)} · Entry #${reading.entryId}`;
              },
              label(context) {
                const val = context.parsed.y;
                if (val === null || val === undefined) {
                  return `${context.dataset.label}: No valid reading`;
                }
                return `${context.dataset.label}: ${val.toFixed(2)} cm`;
              },
            },
          },
        },
        scales: {
          x: {
            title: {
              display: true,
              text: 'Time (IST)',
              color: '#FFFFFF',
              font: {
                family: 'IBM Plex Sans, sans-serif',
                size: 12,
                weight: 500,
              },
              padding: { top: 8 },
            },
            ticks: {
              color: '#FFFFFF',
              maxRotation: 30,
              autoSkip: true,
              maxTicksLimit: 8,
              font: {
                family: 'JetBrains Mono, monospace',
                size: 10,
              },
            },
            grid: {
              color: '#222222',
              lineWidth: 1,
            },
            border: {
              color: '#333333',
            },
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Distance (cm)',
              color: '#FFFFFF',
              font: {
                family: 'IBM Plex Sans, sans-serif',
                size: 12,
                weight: 500,
              },
              padding: { bottom: 8 },
            },
            ticks: {
              color: '#FFFFFF',
              font: {
                family: 'JetBrains Mono, monospace',
                size: 11,
              },
              callback(value) {
                return `${value} cm`;
              },
            },
            grid: {
              color: '#262626',
              lineWidth: 1,
            },
            border: {
              color: '#333333',
            },
          },
        },
      },
      plugins: [redGlowPlugin],
    };

    const chart = new Chart(ctx, config);
    chartRef.current = chart;

    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, []);

  // Update existing Chart.js instance in-place without recreating it
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const labels = readings.map((r) => formatISTShortTime(r.createdAt));
    const distancePoints = readings.map((r) => (r.isValid ? r.distanceCm : null));

    chart.data.labels = labels;
    chart.data.datasets[0].data = distancePoints;

    if (showAverageLine && averageCm !== null && readings.length > 0) {
      const avgSeries = readings.map(() => Number(averageCm.toFixed(2)));
      if (chart.data.datasets.length < 2) {
        chart.data.datasets.push({
          label: 'Average Baseline (cm)',
          data: avgSeries,
          borderColor: '#A0A0A0',
          borderWidth: 1.5,
          borderDash: [6, 6],
          fill: false,
          pointRadius: 0,
          pointHoverRadius: 0,
          tension: 0,
        });
      } else {
        chart.data.datasets[1].data = avgSeries;
      }
    } else if (chart.data.datasets.length > 1) {
      chart.data.datasets.splice(1);
    }

    // Add comfortable headroom above max distance value
    const validNums = distancePoints.filter((v): v is number => v !== null);
    if (validNums.length > 0 && chart.options.scales?.y) {
      const minVal = Math.min(...validNums);
      const maxVal = Math.max(...validNums);
      const spread = Math.max(maxVal - minVal, 2);
      const yMin = Math.max(0, Math.floor((minVal - spread * 0.45) * 2) / 2);
      const yMax = Math.ceil((maxVal + spread * 0.45) * 2) / 2;
      chart.options.scales.y.min = minVal > 3 ? yMin : 0;
      chart.options.scales.y.max = Math.max(yMax, yMin + 2);
    }

    chart.update();
  }, [readings, averageCm, showAverageLine]);

  return (
    <section className="flex h-full flex-col rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            className="font-display text-base font-semibold tracking-wider text-white sm:text-lg"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {title}
          </h2>
          <p className="mt-1 text-xs text-[#A0A0A0]">
            Latest {readings.length} ThingSpeak readings · Field 1 · Auto-refreshes every 20s
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#A0A0A0]">
          Scale: cm / IST
        </span>
      </div>

      <div className={`relative flex-1 min-h-[280px] w-full rounded-lg border border-[#262626] bg-[#080808] p-3 sm:p-4 ${heightClass}`}>
        <canvas ref={canvasRef} aria-label={title} role="img" />
        {readings.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-[#080808]/90 text-center">
            <p className="text-sm font-medium text-white">No ThingSpeak readings to plot</p>
            <p className="mt-1 max-w-sm text-xs text-[#A0A0A0]">
              The chart will update automatically as soon as valid sensor data is retrieved from Field 1.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
