import React from 'react';
import { formatDistance, formatISTDateTime } from '../utils/formatters';
import type { SensorReading } from '../types/sensor';

interface UltrasonicGaugeProps {
  latestValid: SensorReading | null;
  deltaFromPrevious: number | null;
  isLoading: boolean;
  hasError: boolean;
  size?: 'default' | 'compact';
}

export const UltrasonicGauge: React.FC<UltrasonicGaugeProps> = ({
  latestValid,
  deltaFromPrevious,
  isLoading,
  hasError,
  size = 'default',
}) => {
  const isCompact = size === 'compact';
  const hasValue = latestValid !== null && latestValid.distanceCm !== null;
  const formattedValue = hasValue ? formatDistance(latestValid.distanceCm) : '--.--';
  const isActiveWave = hasValue && !hasError;

  const deltaText =
    deltaFromPrevious === null
      ? 'No prior delta yet'
      : `${deltaFromPrevious >= 0 ? '+' : ''}${deltaFromPrevious.toFixed(2)} cm vs prev`;

  return (
    <div className="relative flex flex-col items-center justify-center py-4 select-none">
      {/* Outer ultrasonic wave field */}
      <div
        className={`relative flex items-center justify-center ${
          isCompact ? 'h-64 w-64 sm:h-72 sm:w-72' : 'h-72 w-72 sm:h-88 sm:w-88'
        }`}
      >
        {isActiveWave && (
          <>
            <span
              aria-hidden="true"
              className="animate-sonar-1 pointer-events-none absolute inset-4 rounded-full border border-[#FF2020]/50"
            />
            <span
              aria-hidden="true"
              className="animate-sonar-2 pointer-events-none absolute inset-4 rounded-full border border-[#FF2020]/35"
            />
            <span
              aria-hidden="true"
              className="animate-sonar-3 pointer-events-none absolute inset-4 rounded-full border border-[#990000]/45"
            />
          </>
        )}

        {/* Outer technical tick bezel */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle
            cx="160"
            cy="160"
            r="148"
            fill="none"
            stroke="#222222"
            strokeWidth="1"
          />
          <circle
            cx="160"
            cy="160"
            r="138"
            fill="none"
            stroke={hasValue ? 'rgba(255,32,32,0.28)' : '#333333'}
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          {Array.from({ length: 36 }).map((_, idx) => {
            const angle = (idx * 10 * Math.PI) / 180;
            const isMajor = idx % 3 === 0;
            const innerR = isMajor ? 128 : 133;
            const outerR = 138;
            const x1 = 160 + Math.cos(angle) * innerR;
            const y1 = 160 + Math.sin(angle) * innerR;
            const x2 = 160 + Math.cos(angle) * outerR;
            const y2 = 160 + Math.sin(angle) * outerR;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? '#FF2020' : '#444444'}
                strokeOpacity={isMajor ? 0.7 : 0.65}
                strokeWidth={isMajor ? 1.75 : 1}
              />
            );
          })}
        </svg>

        {/* Central black circular display with red neon border */}
        <div
          className={`relative z-10 flex flex-col items-center justify-center rounded-full border-2 bg-[#080808] transition-all duration-300 ${
            isCompact ? 'h-48 w-48 sm:h-52 sm:w-52' : 'h-54 w-54 sm:h-64 sm:w-64'
          } ${hasValue ? 'border-[#FF2020] glow-red-ring' : 'border-[#333333]'}`}
        >
          <span
            className="font-display text-xs font-semibold tracking-[0.26em] text-[#A0A0A0]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            DISTANCE
          </span>

          <div className="mt-2 flex items-baseline justify-center">
            <span
              className={`font-mono font-bold tabular-nums tracking-tight transition-opacity duration-300 ${
                isCompact ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'
              } ${hasValue ? 'text-[#FF2020] glow-red-text' : 'text-[#555555]'} ${
                isLoading ? 'opacity-70' : 'opacity-100'
              }`}
              aria-live="polite"
            >
              {formattedValue}
            </span>
          </div>

          <span
            className={`mt-1 font-mono text-sm font-semibold tracking-[0.22em] ${
              hasValue ? 'text-white' : 'text-[#666666]'
            }`}
          >
            CM
          </span>

          <div className="mt-3 border-t border-[#262626] pt-2 text-center">
            <span className="font-mono text-[11px] tabular-nums text-[#A0A0A0]">
              {isLoading && !hasValue ? 'Retrieving cloud feed…' : deltaText}
            </span>
          </div>
        </div>
      </div>

      {/* Caption metadata directly below the gauge */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#A0A0A0]">
        <span className="font-mono tabular-nums">
          {latestValid ? `Entry #${latestValid.entryId}` : 'Entry —'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">
          {latestValid ? formatISTDateTime(latestValid.createdAt) : 'Waiting for sensor timestamp'}
        </span>
      </div>
    </div>
  );
};
