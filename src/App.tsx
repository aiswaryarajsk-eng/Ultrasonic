import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Menu,
  Pause,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  ChannelInfo,
  CloudConnectionState,
  DataAvailabilityState,
  DistanceApiResponse,
  NavSection,
  SensorReading,
} from './types/sensor';
import {
  computeStats,
  formatISTDateTime,
  formatRelativeAge,
  getRadarScaleMax,
  mergeReadings,
} from './utils/formatters';
import { UltrasonicGauge } from './components/UltrasonicGauge';
import { AnalyticsCards } from './components/AnalyticsCards';
import { DistanceChart } from './components/DistanceChart';
import { UltrasonicRadar } from './components/UltrasonicRadar';
import { HistoryTable } from './components/HistoryTable';
import { AnalyticsView } from './components/AnalyticsView';
import { SensorInfoView } from './components/SensorInfoView';
import { AboutView } from './components/AboutView';

const REFRESH_INTERVAL_SECONDS = 20;

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'live', label: 'Live Monitoring' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'history', label: 'Data History' },
  { id: 'sensor', label: 'Sensor Information' },
  { id: 'about', label: 'About Project' },
];

const UltrasonicLogoMark: React.FC = () => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className="h-8 w-8 shrink-0"
  >
    <rect
      x="1.5"
      y="1.5"
      width="33"
      height="33"
      rx="8"
      fill="#151515"
      stroke="#FF2020"
      strokeWidth="1.5"
    />
    <circle cx="13" cy="18" r="4" stroke="#FFFFFF" strokeWidth="1.6" />
    <circle cx="13" cy="18" r="1.4" fill="#FF2020" />
    <path
      d="M20.5 13.5C22.8 15.8 22.8 20.2 20.5 22.5"
      stroke="#FF2020"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M24.5 10C28.8 14.3 28.8 21.7 24.5 26"
      stroke="#FF2020"
      strokeOpacity="0.6"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [channel, setChannel] = useState<ChannelInfo | null>(null);
  const [channelId, setChannelId] = useState<string>('3626930');
  const [keyConfigured, setKeyConfigured] = useState<boolean>(true);

  const [cloudStatus, setCloudStatus] = useState<CloudConnectionState>('CONNECTION ERROR');
  const [dataStatus, setDataStatus] = useState<DataAvailabilityState>('WAITING FOR DATA');
  const [lastApiRetrieval, setLastApiRetrieval] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConfigRequired, setIsConfigRequired] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState<boolean>(false);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [countdown, setCountdown] = useState<number>(REFRESH_INTERVAL_SECONDS);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const isFetchingRef = useRef(false);

  const fetchSensorData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch('/api/distance?results=20', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.toLowerCase().includes('application/json')) {
        setCloudStatus('CONNECTION ERROR');
        setDataStatus('WAITING FOR DATA');
        setIsConfigRequired(false);
        setErrorMessage(
          response.status === 404
            ? 'The /api/distance endpoint was not found (HTTP 404). Make sure the api/ serverless functions and vercel.json are deployed and redeploy your project.'
            : 'The /api/distance endpoint returned an HTML page instead of JSON. Ensure Vercel deploys the api/ serverless functions alongside dist/.'
        );
        return;
      }

      const payload = (await response.json()) as Partial<DistanceApiResponse>;

      if (payload && payload.ok === true && payload.channel && Array.isArray(payload.readings)) {
        setChannel(payload.channel);
        setChannelId(String(payload.channel.id));
        setKeyConfigured(true);
        setIsConfigRequired(false);
        setErrorMessage(null);
        setCloudStatus('CONNECTED');
        setDataStatus(
          payload.status === 'DATA_AVAILABLE' ? 'DATA AVAILABLE' : 'WAITING FOR DATA'
        );
        setLastApiRetrieval(payload.retrievedAt ?? new Date().toISOString());
        setReadings((prev) => mergeReadings(prev, payload.readings ?? [], 20));
      } else {
        const errPayload = payload as {
          channelId?: string;
          configured?: boolean;
          status?: string;
          message?: string;
        };
        setChannelId(errPayload?.channelId || '3626930');
        setKeyConfigured(Boolean(errPayload?.configured));
        setIsConfigRequired(errPayload?.status === 'CONFIG_REQUIRED');
        setCloudStatus('CONNECTION ERROR');
        setDataStatus('WAITING FOR DATA');
        setErrorMessage(
          errPayload?.message ||
            `Backend API returned an error (HTTP ${response.status}). Check THINGSPEAK_READ_API_KEY and redeploy.`
        );
      }
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      setCloudStatus('CONNECTION ERROR');
      setDataStatus('WAITING FOR DATA');
      setIsConfigRequired(false);
      setErrorMessage(
        isTimeout
          ? 'Request to /api/distance timed out. Retrying automatically.'
          : 'Unable to reach the /api/distance backend endpoint. Verify the server or Vercel serverless function is deployed and running.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
      setHasLoadedOnce(true);
      setCountdown(REFRESH_INTERVAL_SECONDS);
      isFetchingRef.current = false;
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    void fetchSensorData();
  }, [fetchSensorData]);

  // Live IST clock + auto-refresh 20s countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      if (autoRefresh) {
        setCountdown((prev) => {
          if (prev <= 1) {
            void fetchSensorData();
            return REFRESH_INTERVAL_SECONDS;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [autoRefresh, fetchSensorData]);

  const stats = useMemo(() => computeStats(readings), [readings]);
  const radarScaleMax = useMemo(() => getRadarScaleMax(stats), [stats]);

  const handleSelectNav = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleManualRefresh = () => {
    setCountdown(REFRESH_INTERVAL_SECONDS);
    void fetchSensorData();
  };

  const hasLiveData = dataStatus === 'DATA AVAILABLE' && stats.latestValid !== null;

  return (
    <div className="min-h-screen bg-[#080808] text-white industrial-grid">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-[#333333] bg-[#080808]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:gap-8">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="flex min-w-0 shrink-0 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2020] rounded-md"
          >
            <UltrasonicLogoMark />
            <span
              className="font-display whitespace-nowrap text-sm font-bold tracking-[0.08em] text-white sm:text-base"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SMART DISTANCE MONITORING SYSTEM
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-5 xl:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`relative whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:text-[#FF2020] ${
                    active ? 'text-[#FF2020]' : 'text-[#A0A0A0] hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#FF2020] shadow-[0_0_8px_#FF2020]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Action Zone */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isLoading}
              className="glow-red-button inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-[#FF2020] bg-[#FF2020] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#D91919] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {isLoading ? 'Syncing…' : 'Refresh Now'}
              </span>
              <span className="sm:hidden">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#333333] bg-[#151515] text-white transition-colors hover:border-[#FF2020] xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Tablet/Mobile collapsible nav drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="border-t border-[#333333] bg-[#111111] px-4 py-3 xl:hidden"
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {NAV_ITEMS.map((item) => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#FF2020] bg-[#FF2020]/15 text-[#FF2020]'
                        : 'border-[#2A2A2A] bg-[#151515] text-[#D4D4D4] hover:border-[#444444] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Workspace Status Ribbon */}
      <div className="border-b border-[#242424] bg-[#0D0D0D]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 text-xs sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#A0A0A0]">
            <span className="font-medium text-white">ESP32 Based IoT Monitoring</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Channel {channelId}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  cloudStatus === 'CONNECTED'
                    ? 'bg-[#FF2020] shadow-[0_0_8px_#FF2020]'
                    : 'bg-[#666666]'
                }`}
              />
              <span className={cloudStatus === 'CONNECTED' ? 'text-white' : 'text-[#FF2020]'}>
                {cloudStatus}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#D4D4D4]">{dataStatus}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono tabular-nums text-[#D4D4D4]">
              {formatISTDateTime(new Date(nowMs).toISOString())}
            </span>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-[#333333] bg-[#151515] px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#D4D4D4] transition-colors hover:border-[#FF2020] hover:text-white"
            >
              {autoRefresh ? (
                <>
                  <Pause className="h-3 w-3 text-[#FF2020]" aria-hidden="true" />
                  <span>Auto {countdown}s</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 text-[#FF2020]" aria-hidden="true" />
                  <span>Paused</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Error / Server Configuration Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex flex-col gap-3 rounded-xl border border-[#FF2020]/70 bg-[#1A0909] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#FF2020]"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-sm font-semibold tracking-wider text-white">
                  {isConfigRequired
                    ? 'SERVER SECRET REQUIRED: THINGSPEAK_READ_API_KEY'
                    : 'THINGSPEAK CONNECTION ERROR'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#E5E5E5]">
                  {errorMessage}
                </p>
                {isConfigRequired && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#A0A0A0]">
                    On Vercel: open Project Settings → Environment Variables. On AI Studio: open
                    Settings → Secrets. Add <span className="text-white">THINGSPEAK_READ_API_KEY</span>{' '}
                    (and optional <span className="text-white">THINGSPEAK_CHANNEL_ID</span>), redeploy,
                    then click Refresh Now. No sample or mock data is displayed.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleManualRefresh}
              className="whitespace-nowrap shrink-0 rounded-lg border border-[#FF2020] bg-[#202020] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#FF2020]"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Active Page View */}
        {activeNav === 'dashboard' && (
          <div className="space-y-6">
            {/* Hero Monitoring Stage */}
            <section className="rounded-xl border border-[#333333] bg-[#151515] p-6 sm:p-8">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF2020]">
                    Live Cloud Telemetry
                  </p>
                  <h1
                    className="mt-2 font-display text-3xl font-bold leading-tight tracking-wide text-white sm:text-4xl"
                    style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                  >
                    Real-Time Ultrasonic Distance Monitor
                  </h1>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A0A0A0]">
                    Live Field 1 distance measurements streamed from an ESP32 and HC-SR04 sensor
                    to ThingSpeak Cloud and retrieved through a secure backend proxy every 20 seconds.
                  </p>

                  {/* Quick real metadata rows */}
                  <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#262626] pt-5 text-xs">
                    <div>
                      <div className="text-[#A0A0A0]">Last API Retrieval</div>
                      <div className="mt-1 font-mono tabular-nums text-white">
                        {lastApiRetrieval
                          ? formatISTDateTime(lastApiRetrieval).replace(' IST', '')
                          : !hasLoadedOnce
                          ? 'Syncing…'
                          : 'Not available'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#A0A0A0]">Latest Reading Age</div>
                      <div className="mt-1 font-mono tabular-nums text-white">
                        {stats.latestValid
                          ? formatRelativeAge(stats.latestValid.createdAt, nowMs)
                          : 'Waiting for data'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#A0A0A0]">Retrieved Entries</div>
                      <div className="mt-1 font-mono tabular-nums text-white">
                        {stats.validReadings} valid / {stats.totalReadings} total
                      </div>
                    </div>
                    <div>
                      <div className="text-[#A0A0A0]">Channel Source</div>
                      <div className="mt-1 font-mono tabular-nums text-white">
                        {channel?.name ?? `ID ${channelId}`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Central Digital Display */}
                <div className="flex items-center justify-center lg:col-span-7">
                  <UltrasonicGauge
                    latestValid={stats.latestValid}
                    deltaFromPrevious={stats.deltaFromPrevious}
                    isLoading={isLoading}
                    hasError={cloudStatus === 'CONNECTION ERROR'}
                  />
                </div>
              </div>
            </section>

            {/* Four Sensor Analytics Cards */}
            <AnalyticsCards stats={stats} />

            {/* Live Graph + Radar Split */}
            <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
              <div className="xl:col-span-8">
                <DistanceChart readings={readings} heightClass="h-80 sm:h-92" />
              </div>
              <div className="xl:col-span-4">
                <UltrasonicRadar
                  distanceCm={stats.latestValid?.distanceCm ?? null}
                  scaleMaxCm={radarScaleMax}
                  isLiveData={hasLiveData}
                  size="compact"
                />
              </div>
            </div>

            {/* Recent Readings Preview Table */}
            <HistoryTable
              readings={readings}
              averageCm={stats.average}
              channelId={channelId}
              compact={true}
              onViewAll={() => handleSelectNav('history')}
            />
          </div>
        )}

        {activeNav === 'live' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <section className="flex h-full flex-col items-center justify-center rounded-xl border border-[#333333] bg-[#151515] p-6">
                  <h2
                    className="mb-2 font-display text-base font-semibold tracking-wider text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    LIVE DISTANCE READOUT
                  </h2>
                  <UltrasonicGauge
                    latestValid={stats.latestValid}
                    deltaFromPrevious={stats.deltaFromPrevious}
                    isLoading={isLoading}
                    hasError={cloudStatus === 'CONNECTION ERROR'}
                    size="compact"
                  />
                </section>
              </div>
              <div className="xl:col-span-7">
                <UltrasonicRadar
                  distanceCm={stats.latestValid?.distanceCm ?? null}
                  scaleMaxCm={radarScaleMax}
                  isLiveData={hasLiveData}
                />
              </div>
            </div>

            <AnalyticsCards stats={stats} />
            <DistanceChart readings={readings} heightClass="h-80 sm:h-96" />
          </div>
        )}

        {activeNav === 'analytics' && (
          <AnalyticsView readings={readings} stats={stats} />
        )}

        {activeNav === 'history' && (
          <HistoryTable
            readings={readings}
            averageCm={stats.average}
            channelId={channelId}
          />
        )}

        {activeNav === 'sensor' && (
          <SensorInfoView
            channelId={channelId}
            channel={channel}
            cloudStatus={cloudStatus}
            dataStatus={dataStatus}
            lastApiRetrieval={lastApiRetrieval}
            latestReading={stats.latest}
            keyConfigured={keyConfigured}
            nowMs={nowMs}
            refreshIntervalSeconds={REFRESH_INTERVAL_SECONDS}
          />
        )}

        {activeNav === 'about' && <AboutView />}
      </main>

      {/* Clean Footer */}
      <footer className="mt-10 border-t border-[#262626] bg-[#0B0B0B]">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-[#A0A0A0] sm:flex-row sm:items-center sm:px-6">
          <span>
            Smart Distance Monitoring System · ESP32 &amp; HC-SR04 Ultrasonic Sensor
          </span>
          <span className="font-mono tabular-nums">
            ThingSpeak Channel {channelId} · Field 1 (cm) · IST
          </span>
        </div>
      </footer>
    </div>
  );
}
