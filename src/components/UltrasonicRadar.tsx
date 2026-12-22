import React from 'react';
import { formatDistance } from '../utils/formatters';

interface UltrasonicRadarProps {
  distanceCm: number | null;
  scaleMaxCm: number;
  isLiveData: boolean;
  size?: 'default' | 'compact';
}

export const UltrasonicRadar: React.FC<UltrasonicRadarProps> = ({
  distanceCm,
  scaleMaxCm,
  isLiveData,
  size = 'default',
}) => {
  const isCompact = size === 'compact';
  const hasDistance = distanceCm !== null && Number.isFinite(distanceCm);
  const safeMax = Math.max(scaleMaxCm, 10);

  // Place target proportionally along the 0° (north/front) sensor axis
  const clampedRatio = hasDistance ? Math.min(Math.max(distanceCm / safeMax, 0.14), 0.92) : 0;
  // Convert radial ratio into % offset upward from center (radius = 44% of container)
  const targetTopPct = 50 - clampedRatio * 44;

  const rings = [0.25, 0.5, 0.75, 1.0];

  return (
    <section className="flex h-full flex-col rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            className="font-display text-base font-semibold tracking-wider text-white sm:text-lg"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            ULTRASONIC RADAR VISUALIZATION
          </h2>
          <p className="mt-1 text-xs text-[#A0A0A0]">
            Range scale: 0 – {safeMax} cm · Single-axis ultrasonic distance projection
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#FF2020]">
          {hasDistance ? `${formatDistance(distanceCm)} CM` : 'WAITING'}
        </span>
      </div>

      {/* Circular radar scope */}
      <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#080808] p-5">
        <div
          className={`relative aspect-square overflow-hidden rounded-full border border-[#990000] bg-[#050505] ${
            isCompact ? 'w-56 sm:w-64' : 'w-68 sm:w-84'
          }`}
          style={{
            boxShadow: 'inset 0 0 40px rgba(153, 0, 0, 0.25), 0 0 24px rgba(255, 32, 32, 0.12)',
          }}
        >
          {/* Rotating red scanning sweep */}
          <div
            aria-hidden="true"
            className="animate-radar-sweep pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(255,32,32,0) 0deg, rgba(255,32,32,0) 285deg, rgba(255,32,32,0.16) 338deg, rgba(255,32,32,0.52) 359deg, rgba(255,32,32,0) 360deg)',
            }}
          />

          {/* Ultrasonic pulse wave expanding from sensor center */}
          {isLiveData && (
            <span
              aria-hidden="true"
              className="animate-sonar-1 pointer-events-none absolute inset-0 m-auto h-full w-full rounded-full border border-[#FF2020]/30"
            />
          )}

          {/* Crosshair & concentric distance rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 300 300"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <line x1="150" y1="0" x2="150" y2="300" stroke="#2A2A2A" strokeWidth="1" />
            <line x1="0" y1="150" x2="300" y2="150" stroke="#2A2A2A" strokeWidth="1" />
            <line
              x1="44"
              y1="44"
              x2="256"
              y2="256"
              stroke="#1C1C1C"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <line
              x1="256"
              y1="44"
              x2="44"
              y2="256"
              stroke="#1C1C1C"
              strokeWidth="1"
              strokeDasharray="3 5"
            />

            {rings.map((ratio) => {
              const r = ratio * 132;
              const ringVal = Math.round(safeMax * ratio);
              return (
                <g key={ratio}>
                  <circle
                    cx="150"
                    cy="150"
                    r={r}
                    fill="none"
                    stroke={ratio === 1 ? '#551111' : '#2E2E2E'}
                    strokeWidth={ratio === 1 ? 1.25 : 1}
                  />
                  <text
                    x="154"
                    y={150 - r + 11}
                    fill="#A0A0A0"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {ringVal}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Red glowing target / object marker */}
          {hasDistance && (
            <>
              <span
                aria-hidden="true"
                className="animate-target-ping pointer-events-none absolute left-1/2 h-4 w-4 rounded-full border border-[#FF2020]"
                style={{ top: `${targetTopPct}%` }}
              />
              <div
                aria-label={`Detected distance marker at ${formatDistance(distanceCm)} cm`}
                className="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#FF2020] transition-all duration-500"
                style={{
                  top: `${targetTopPct}%`,
                  boxShadow: '0 0 14px rgba(255, 32, 32, 0.95), 0 0 28px rgba(255, 32, 32, 0.6)',
                }}
              />
            </>
          )}

          {/* Center readout hub */}
          <div className="absolute left-1/2 top-1/2 z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[#FF2020]/70 bg-[#080808]/95 text-center shadow-lg sm:h-22 sm:w-22">
            <span className="font-mono text-sm font-bold tabular-nums text-[#FF2020] sm:text-base">
              {hasDistance ? formatDistance(distanceCm) : '--.--'}
            </span>
            <span className="font-mono text-[10px] tracking-widest text-[#A0A0A0]">CM</span>
          </div>
        </div>

        {/* Mandatory clarity disclosure */}
        <p className="mt-4 max-w-md text-center text-[11px] leading-relaxed text-[#A0A0A0]">
          Graphical visualization of the latest ThingSpeak scalar distance value (Field 1). Not a
          physical camera feed or independent live object-tracking system.
        </p>
      </div>
    </section>
  );
};
