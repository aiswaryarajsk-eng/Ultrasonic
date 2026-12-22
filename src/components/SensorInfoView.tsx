import React from 'react';
import { Cloud, Cpu, Radio, ShieldCheck } from 'lucide-react';
import type {
  ChannelInfo,
  CloudConnectionState,
  DataAvailabilityState,
  SensorReading,
} from '../types/sensor';
import { formatISTDateTime, formatRelativeAge } from '../utils/formatters';

interface SensorInfoViewProps {
  channelId: string;
  channel: ChannelInfo | null;
  cloudStatus: CloudConnectionState;
  dataStatus: DataAvailabilityState;
  lastApiRetrieval: string | null;
  latestReading: SensorReading | null;
  keyConfigured: boolean;
  nowMs: number;
  refreshIntervalSeconds: number;
}

export const SensorInfoView: React.FC<SensorInfoViewProps> = ({
  channelId,
  channel,
  cloudStatus,
  dataStatus,
  lastApiRetrieval,
  latestReading,
  keyConfigured,
  nowMs,
  refreshIntervalSeconds,
}) => {
  const specs = [
    { label: 'Sensor Name', value: 'HC-SR04 Ultrasonic Sensor' },
    { label: 'Controller', value: 'ESP32 Development Board' },
    { label: 'Cloud Platform', value: 'ThingSpeak IoT Cloud' },
    { label: 'Channel ID', value: String(channel?.id ?? channelId) },
    { label: 'Channel Name', value: channel?.name ?? 'Pending retrieval' },
    { label: 'Field Number', value: 'Field 1 (Distance)' },
    { label: 'Measurement Unit', value: 'Centimetres (cm)' },
    { label: 'Polling Interval', value: `Every ${refreshIntervalSeconds} seconds` },
  ];

  const hardwareCards = [
    {
      Icon: Radio,
      title: 'HC-SR04 Ultrasonic Sensor',
      description:
        '40 kHz ultrasonic transducer measuring distance via echo time-of-flight with trigger and echo digital pins.',
      rows: [
        ['Operating Voltage', '5 V DC'],
        ['Typical Range', '2 cm – 400 cm'],
        ['Measuring Angle', '~15° acoustic cone'],
      ],
    },
    {
      Icon: Cpu,
      title: 'ESP32 Microcontroller',
      description:
        'Dual-core Wi-Fi MCU that triggers the HC-SR04, calculates distance in cm, and posts updates to ThingSpeak.',
      rows: [
        ['Connectivity', '2.4 GHz Wi-Fi (802.11 b/g/n)'],
        ['Target Field', 'Field 1 (numeric cm)'],
        ['Display Timezone', 'IST (UTC +05:30)'],
      ],
    },
    {
      Icon: Cloud,
      title: 'ThingSpeak Cloud API',
      description:
        'Stores time-stamped sensor feeds in the cloud. Read requests are proxied server-side so credentials stay private.',
      rows: [
        ['API Endpoint', 'fields/1.json (HTTPS)'],
        ['Read Key Status', keyConfigured ? 'Configured on server' : 'Not configured'],
        ['Write Key Usage', 'Never used for reading'],
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live Status Matrix */}
      <section className="rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2
              className="font-display text-lg font-semibold tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SENSOR &amp; CLOUD STATUS MONITORING
            </h2>
            <p className="mt-1 text-xs text-[#A0A0A0]">
              Live distinction between ThingSpeak Cloud API connectivity and sensor upload availability
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#A0A0A0]">
            <ShieldCheck className="h-4 w-4 text-[#FF2020]" aria-hidden="true" />
            <span>Server-side read proxy active</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-[#333333] bg-[#080808] p-5">
            <div className="text-xs font-medium text-[#A0A0A0]">Cloud API Connectivity</div>
            <div className="mt-2 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full ${
                  cloudStatus === 'CONNECTED' ? 'bg-[#FF2020] shadow-[0_0_10px_#FF2020]' : 'bg-[#666666]'
                }`}
              />
              <span
                className={`font-mono text-lg font-bold tracking-wider ${
                  cloudStatus === 'CONNECTED' ? 'text-white' : 'text-[#FF2020]'
                }`}
              >
                {cloudStatus}
              </span>
            </div>
            <p className="mt-3 text-xs text-[#A0A0A0]">
              Last successful API retrieval:{' '}
              <span className="font-mono tabular-nums text-white">
                {lastApiRetrieval ? formatISTDateTime(lastApiRetrieval) : 'Not yet retrieved'}
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-[#333333] bg-[#080808] p-5">
            <div className="text-xs font-medium text-[#A0A0A0]">Data Availability Status</div>
            <div className="mt-2 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full ${
                  dataStatus === 'DATA AVAILABLE' ? 'bg-[#FF2020] shadow-[0_0_10px_#FF2020]' : 'bg-[#666666]'
                }`}
              />
              <span
                className={`font-mono text-lg font-bold tracking-wider ${
                  dataStatus === 'DATA AVAILABLE' ? 'text-white' : 'text-[#A0A0A0]'
                }`}
              >
                {dataStatus}
              </span>
            </div>
            <p className="mt-3 text-xs text-[#A0A0A0]">
              Latest sensor data timestamp:{' '}
              <span className="font-mono tabular-nums text-white">
                {latestReading ? formatISTDateTime(latestReading.createdAt) : 'Waiting for data'}
              </span>
              {latestReading && (
                <span className="ml-2 font-mono text-[#FF2020]">
                  ({formatRelativeAge(latestReading.createdAt, nowMs)})
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-[#990000]/60 bg-[#990000]/10 p-4 text-xs leading-relaxed text-[#E5E5E5]">
          <strong className="font-semibold text-white">Device Connectivity Note: </strong>
          A <span className="font-mono">CONNECTED</span> status indicates that this dashboard&apos;s
          backend successfully reached ThingSpeak Cloud. It does not guarantee that the physical
          ESP32 board is currently powered on or transmitting. Check the latest sensor data
          timestamp above to verify recent uploads from the hardware.
        </div>
      </section>

      {/* Channel specification table */}
      <section className="rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
        <h2
          className="mb-4 font-display text-base font-semibold tracking-wider text-white sm:text-lg"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          CONFIGURATION SPECIFICATIONS
        </h2>
        <div className="grid grid-cols-1 gap-x-8 divide-y divide-[#262626] sm:grid-cols-2 sm:divide-y-0">
          {specs.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 border-b border-[#262626] py-3.5 text-sm"
            >
              <span className="text-[#A0A0A0]">{row.label}</span>
              <span className="font-mono text-right text-xs font-medium tabular-nums text-white sm:text-sm">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Hardware cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {hardwareCards.map(({ Icon, title, description, rows }) => (
          <article
            key={title}
            className="flex flex-col rounded-xl border border-[#333333] bg-[#151515] p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#FF2020]/40 bg-[#FF2020]/10 text-[#FF2020]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3
                className="font-display text-sm font-semibold tracking-wide text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#A0A0A0]">{description}</p>
            <div className="mt-4 space-y-2 border-t border-[#262626] pt-3 text-xs">
              {rows.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <span className="text-[#A0A0A0]">{k}</span>
                  <span className="font-mono text-right tabular-nums text-white">{v}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
