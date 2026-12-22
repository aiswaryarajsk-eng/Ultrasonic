import React from 'react';
import { Cloud, Cpu, Globe, Radio, ShieldCheck, Wifi } from 'lucide-react';

export const AboutView: React.FC = () => {
  const pipeline = [
    { Icon: Radio, title: 'HC-SR04 Sensor', subtitle: 'Emits ultrasonic pulse & measures echo' },
    { Icon: Cpu, title: 'ESP32 Board', subtitle: 'Computes distance in centimetres (cm)' },
    { Icon: Wifi, title: 'Wi-Fi Network', subtitle: 'Transmits reading over HTTPS' },
    { Icon: Cloud, title: 'ThingSpeak Cloud', subtitle: 'Stores timestamped Field 1 feed' },
    { Icon: ShieldCheck, title: 'Secure Proxy', subtitle: 'Reads with server-side API key' },
    { Icon: Globe, title: 'Web Dashboard', subtitle: 'Visualizes live IST telemetry' },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#333333] bg-[#151515] p-6 sm:p-8">
        <h2
          className="font-display text-xl font-bold tracking-wider text-white sm:text-2xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          SMART DISTANCE MONITORING SYSTEM USING ESP32 AND IoT
        </h2>
        <p className="mt-1 text-xs font-mono uppercase tracking-wider text-[#FF2020]">
          Project Overview &amp; Working Principle
        </p>

        <div className="mt-6 max-w-3xl space-y-4 text-sm leading-relaxed text-[#E5E5E5] sm:text-base">
          <p>
            The Smart Distance Monitoring System using ESP32 and IoT is designed to measure and
            monitor the distance between an ultrasonic sensor and an object.
          </p>
          <p>
            The HC-SR04 ultrasonic sensor transmits ultrasonic waves and receives the reflected echo
            from any obstacle placed in its sensing path. Using the measured time interval between
            transmission and echo reception, the ESP32 microcontroller calculates the exact distance
            in centimetres based on the speed of sound in air:
          </p>
          <div className="rounded-lg border border-[#333333] bg-[#080808] px-5 py-4 font-mono text-sm text-white">
            <span className="text-[#FF2020]">Distance (cm)</span> = (Echo Time in μs × 0.0343) ÷ 2
          </div>
          <p>
            Once computed, the ESP32 transmits the measured distance over Wi-Fi connectivity to
            ThingSpeak IoT Cloud under Field 1. This dedicated monitoring dashboard retrieves the
            latest 20 cloud readings every 20 seconds through a secure server-side endpoint,
            converting timestamps into Indian Standard Time (IST) and presenting real-time gauges,
            Chart.js graphs, radar projection, analytics, and downloadable CSV history.
          </p>
        </div>
      </section>

      {/* End-to-end architecture flow */}
      <section className="rounded-xl border border-[#333333] bg-[#151515] p-6 sm:p-8">
        <h3
          className="font-display text-base font-semibold tracking-wider text-white sm:text-lg"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          SYSTEM ARCHITECTURE FLOW
        </h3>
        <p className="mt-1 text-xs text-[#A0A0A0]">
          End-to-end signal path from physical ultrasonic measurement to web visualization
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {pipeline.map(({ Icon, title, subtitle }, idx) => (
            <div
              key={title}
              className="relative flex flex-col items-start rounded-lg border border-[#333333] bg-[#080808] p-4"
            >
              <span className="font-mono text-[10px] tabular-nums text-[#FF2020]">
                0{idx + 1}
              </span>
              <span className="mt-2 flex h-9 w-9 items-center justify-center rounded-lg border border-[#333333] bg-[#151515] text-[#FF2020]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h4
                className="mt-3 font-display text-sm font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h4>
              <p className="mt-1 text-xs leading-snug text-[#A0A0A0]">{subtitle}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core components summary */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#333333] bg-[#151515] p-6">
          <h3
            className="font-display text-base font-semibold tracking-wider text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            HARDWARE COMPONENTS
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#E5E5E5]">
            <li className="flex items-center justify-between border-b border-[#262626] pb-2">
              <span>ESP32 Development Board</span>
              <span className="font-mono text-xs text-[#A0A0A0]">Microcontroller</span>
            </li>
            <li className="flex items-center justify-between border-b border-[#262626] pb-2">
              <span>HC-SR04 Ultrasonic Sensor</span>
              <span className="font-mono text-xs text-[#A0A0A0]">Distance Sensor</span>
            </li>
            <li className="flex items-center justify-between border-b border-[#262626] pb-2">
              <span>Wi-Fi Network (2.4 GHz)</span>
              <span className="font-mono text-xs text-[#A0A0A0]">Telemetry Link</span>
            </li>
            <li className="flex items-center justify-between pt-0.5">
              <span>ThingSpeak IoT Cloud</span>
              <span className="font-mono text-xs text-[#A0A0A0]">Cloud Storage</span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#333333] bg-[#151515] p-6">
          <h3
            className="font-display text-base font-semibold tracking-wider text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            SECURITY &amp; DATA INTEGRITY
          </h3>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#A0A0A0]">
            <li>
              <strong className="text-white">Private Read Key Protection:</strong> The ThingSpeak
              Read API key is stored only in a server-side environment variable and never shipped to
              browser JavaScript.
            </li>
            <li>
              <strong className="text-white">Read-Only Cloud Access:</strong> Only the Read API key
              is used by this dashboard; the Write API key is never stored or referenced here.
            </li>
            <li>
              <strong className="text-white">Real Measurements Only:</strong> No hardcoded sample
              values are substituted when cloud data is empty or unreachable.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
};
