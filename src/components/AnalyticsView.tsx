import React from 'react';
import type { DashboardStats, SensorReading } from '../types/sensor';
import { formatDistance, formatISTDateTime } from '../utils/formatters';
import { DistanceChart } from './DistanceChart';
import { DeltaBarChart } from './DeltaBarChart';

interface AnalyticsViewProps {
  readings: SensorReading[];
  stats: DashboardStats;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ readings, stats }) => {
  const summaryLines = (() => {
    if (stats.validReadings === 0 || stats.average === null || stats.min === null || stats.max === null || stats.latestValid === null || stats.latestValid.distanceCm === null) {
      return [
        'No valid ThingSpeak Field 1 distance readings are currently available for statistical analysis.',
        'Once the backend retrieves numeric measurements from channel records, minimum, maximum, average, variation range, and standard deviation will update automatically.',
      ];
    }

    const latestCm = stats.latestValid.distanceCm;
    const range = stats.variationRange ?? 0;
    const stdDev = stats.stdDeviation ?? 0;
    const diffFromAvg = latestCm - stats.average;
    const stabilityNote =
      range <= 1
        ? 'Distance measurements across this window show high stability with minimal target movement.'
        : range <= 10
        ? 'Distance measurements show moderate variation across the retrieved sample window.'
        : 'Distance measurements show significant displacement variation across the retrieved sample window.';

    return [
      `Across ${stats.validReadings} valid readings (out of ${stats.totalReadings} retrieved ThingSpeak entries), measured distances range from ${stats.min.toFixed(2)} cm to ${stats.max.toFixed(2)} cm with a mean of ${stats.average.toFixed(2)} cm and a median of ${(stats.median ?? stats.average).toFixed(2)} cm.`,
      `The latest reading is ${latestCm.toFixed(2)} cm (${diffFromAvg >= 0 ? '+' : ''}${diffFromAvg.toFixed(2)} cm relative to the window average), recorded at ${formatISTDateTime(stats.latestValid.createdAt)}.`,
      `${stabilityNote} Total historical variation (max minus min) is ${range.toFixed(2)} cm with a standard deviation of ${stdDev.toFixed(2)} cm.`,
    ];
  })();

  const metricRows = [
    { label: 'Latest Distance', value: formatDistance(stats.latestValid?.distanceCm), unit: 'cm', highlight: true },
    { label: 'Minimum Distance', value: formatDistance(stats.min), unit: 'cm' },
    { label: 'Maximum Distance', value: formatDistance(stats.max), unit: 'cm' },
    { label: 'Average Distance', value: formatDistance(stats.average), unit: 'cm' },
    { label: 'Median Distance', value: formatDistance(stats.median), unit: 'cm' },
    { label: 'Variation Range', value: formatDistance(stats.variationRange), unit: 'cm' },
    { label: 'Std. Deviation', value: formatDistance(stats.stdDeviation), unit: 'cm' },
    { label: 'Total Readings', value: String(stats.totalReadings), unit: 'entries' },
  ];

  return (
    <div className="space-y-6">
      {/* Analytical metrics strip */}
      <section className="rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
        <div className="mb-5">
          <h2
            className="font-display text-lg font-semibold tracking-wider text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            STATISTICAL BREAKDOWN
          </h2>
          <p className="mt-1 text-xs text-[#A0A0A0]">
            Computed directly from the {stats.totalReadings} retrieved ThingSpeak Field 1 entries ({stats.validReadings} valid · {stats.invalidReadings} empty/invalid)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#333333] bg-[#333333] sm:grid-cols-4">
          {metricRows.map((item) => (
            <div key={item.label} className="bg-[#0C0C0C] p-4">
              <div className="text-[11px] font-medium text-[#A0A0A0]">{item.label}</div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-2xl font-bold tabular-nums ${
                    item.highlight ? 'text-[#FF2020]' : 'text-white'
                  }`}
                >
                  {item.value}
                </span>
                <span className="font-mono text-[11px] text-[#A0A0A0]">{item.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Distance trend graph with average baseline */}
      <DistanceChart
        readings={readings}
        title="DISTANCE TREND & AVERAGE BASELINE"
        averageCm={stats.average}
        showAverageLine={true}
        heightClass="h-80 sm:h-96"
      />

      {/* Step variation & analytical summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <DeltaBarChart readings={readings} />
        </div>

        <section className="flex flex-col justify-between rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6 xl:col-span-5">
          <div>
            <h2
              className="font-display text-base font-semibold tracking-wider text-white sm:text-lg"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ANALYTICAL SUMMARY
            </h2>
            <p className="mt-1 text-xs text-[#A0A0A0]">
              Live interpretation derived from retrieved sensor data
            </p>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#E5E5E5]">
              {summaryLines.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-[#2A2A2A] pt-4 text-xs text-[#A0A0A0]">
            All statistics reflect only valid numeric readings received from ThingSpeak Cloud. No
            synthetic or interpolated sample values are added.
          </div>
        </section>
      </div>
    </div>
  );
};
