import React from 'react';
import { Activity, ArrowDownToLine, ArrowUpFromLine, Gauge } from 'lucide-react';
import type { DashboardStats } from '../types/sensor';
import { formatDistance } from '../utils/formatters';

interface AnalyticsCardsProps {
  stats: DashboardStats;
}

export const AnalyticsCards: React.FC<AnalyticsCardsProps> = ({ stats }) => {
  const cards = [
    {
      label: 'CURRENT DISTANCE',
      value: formatDistance(stats.latestValid?.distanceCm),
      unit: 'cm',
      detail: stats.latestValid
        ? `Entry #${stats.latestValid.entryId}`
        : 'Waiting for reading',
      Icon: Gauge,
      primary: true,
    },
    {
      label: 'MINIMUM DISTANCE',
      value: formatDistance(stats.min),
      unit: 'cm',
      detail:
        stats.validReadings > 0
          ? `Across ${stats.validReadings} valid records`
          : 'No valid records yet',
      Icon: ArrowDownToLine,
      primary: false,
    },
    {
      label: 'MAXIMUM DISTANCE',
      value: formatDistance(stats.max),
      unit: 'cm',
      detail:
        stats.validReadings > 0
          ? `Peak recorded reading`
          : 'No valid records yet',
      Icon: ArrowUpFromLine,
      primary: false,
    },
    {
      label: 'AVERAGE DISTANCE',
      value: formatDistance(stats.average),
      unit: 'cm',
      detail:
        stats.variationRange !== null
          ? `Range: ${stats.variationRange.toFixed(2)} cm`
          : 'No valid records yet',
      Icon: Activity,
      primary: false,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, unit, detail, Icon, primary }) => (
        <article
          key={label}
          className={`group relative overflow-hidden rounded-xl border bg-[#151515] p-5 transition-colors duration-200 hover:bg-[#1A1A1A] ${
            primary
              ? 'border-[#FF2020]/60 shadow-[0_0_24px_rgba(255,32,32,0.08)]'
              : 'border-[#333333] hover:border-[#990000]'
          }`}
        >
          {/* Subtle top crimson accent line */}
          <div
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-px transition-opacity duration-200 ${
              primary
                ? 'bg-gradient-to-r from-transparent via-[#FF2020] to-transparent opacity-100'
                : 'bg-gradient-to-r from-transparent via-[#FF2020]/70 to-transparent opacity-30 group-hover:opacity-90'
            }`}
          />

          <div className="flex items-start justify-between gap-3">
            <span
              className="font-display text-xs font-semibold tracking-[0.14em] text-[#A0A0A0]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {label}
            </span>
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                primary
                  ? 'border-[#FF2020]/40 bg-[#FF2020]/10 text-[#FF2020]'
                  : 'border-[#333333] bg-[#202020] text-[#FF2020]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span
              className={`font-mono text-3xl font-bold tabular-nums tracking-tight sm:text-[2rem] ${
                value === '--.--'
                  ? 'text-[#555555]'
                  : primary
                  ? 'text-[#FF2020]'
                  : 'text-white'
              }`}
            >
              {value}
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-[#A0A0A0]">
              {unit}
            </span>
          </div>

          <p className="mt-2 font-mono text-[11px] tabular-nums text-[#A0A0A0]">
            {detail}
          </p>
        </article>
      ))}
    </div>
  );
};
