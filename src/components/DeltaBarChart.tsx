import React, { useEffect, useRef } from 'react';
import {
  Chart,
  BarController,
  BarElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  type ChartConfiguration,
} from 'chart.js';
import type { SensorReading } from '../types/sensor';
import { formatISTShortTime } from '../utils/formatters';

Chart.register(BarController, BarElement, LinearScale, CategoryScale, Tooltip, Legend);

interface DeltaBarChartProps {
  readings: SensorReading[];
}

export const DeltaBarChart: React.FC<DeltaBarChartProps> = ({ readings }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'bar', number[], string> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config: ChartConfiguration<'bar', number[], string> = {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Reading-to-Reading Δ (cm)',
            data: [],
            backgroundColor: [],
            borderColor: '#FF2020',
            borderWidth: 1,
            borderRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 280,
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              color: '#FFFFFF',
              boxWidth: 10,
              boxHeight: 10,
              font: {
                family: 'JetBrains Mono, monospace',
                size: 11,
              },
            },
          },
          tooltip: {
            backgroundColor: '#151515',
            borderColor: '#FF2020',
            borderWidth: 1,
            titleColor: '#FFFFFF',
            bodyColor: '#FFFFFF',
            titleFont: { family: 'JetBrains Mono, monospace', size: 11 },
            bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
            callbacks: {
              label(context) {
                const v = context.parsed.y ?? 0;
                return `Change: ${v >= 0 ? '+' : ''}${v.toFixed(2)} cm`;
              },
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: '#FFFFFF',
              maxRotation: 30,
              autoSkip: true,
              maxTicksLimit: 8,
              font: { family: 'JetBrains Mono, monospace', size: 10 },
            },
            grid: { color: '#1F1F1F' },
            border: { color: '#333333' },
          },
          y: {
            ticks: {
              color: '#FFFFFF',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback(v) {
                const num = Number(v);
                return `${num > 0 ? '+' : ''}${num.toFixed(2)}`;
              },
            },
            grid: { color: '#262626' },
            border: { color: '#333333' },
          },
        },
      },
    };

    const chart = new Chart(ctx, config);
    chartRef.current = chart;

    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const valid = readings.filter(
      (r): r is SensorReading & { distanceCm: number } => r.isValid && r.distanceCm !== null
    );

    const labels: string[] = [];
    const deltas: number[] = [];
    const colors: string[] = [];

    for (let i = 1; i < valid.length; i += 1) {
      const diff = Number((valid[i].distanceCm - valid[i - 1].distanceCm).toFixed(2));
      labels.push(formatISTShortTime(valid[i].createdAt));
      deltas.push(diff);
      colors.push(diff >= 0 ? 'rgba(255, 32, 32, 0.72)' : 'rgba(153, 0, 0, 0.72)');
    }

    chart.data.labels = labels;
    chart.data.datasets[0].data = deltas;
    chart.data.datasets[0].backgroundColor = colors;
    chart.update();
  }, [readings]);

  const validCount = readings.filter((r) => r.isValid && r.distanceCm !== null).length;

  return (
    <section className="rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            className="font-display text-base font-semibold tracking-wider text-white sm:text-lg"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            STEP-TO-STEP DISTANCE VARIATION
          </h2>
          <p className="mt-1 text-xs text-[#A0A0A0]">
            Change in measured distance between consecutive valid ThingSpeak entries
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#A0A0A0]">Unit: Δ cm</span>
      </div>

      <div className="relative h-64 w-full rounded-lg border border-[#262626] bg-[#080808] p-3 sm:p-4">
        <canvas ref={canvasRef} aria-label="Step-to-step distance variation chart" role="img" />
        {validCount < 2 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-[#080808]/90 text-center">
            <p className="text-xs text-[#A0A0A0]">
              At least 2 valid ThingSpeak readings are required to display variation deltas.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
