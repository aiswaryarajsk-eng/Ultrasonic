import type { DashboardStats, SensorReading } from '../types/sensor';

const IST_TIMEZONE = 'Asia/Kolkata';

const istDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const istTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

const istShortTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const istFullDateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

export function formatISTDate(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return istDateFormatter.format(date);
}

export function formatISTTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return istTimeFormatter.format(date).toUpperCase();
}

export function formatISTShortTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return istShortTimeFormatter.format(date);
}

export function formatISTDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return `${istFullDateTimeFormatter.format(date).toUpperCase()} IST`;
}

export function formatDistance(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '--.--';
  }
  return value.toFixed(2);
}

export function formatRelativeAge(isoString: string | null | undefined, nowMs: number): string {
  if (!isoString) return 'No data timestamp';
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) return 'Invalid timestamp';

  const diffSeconds = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    const remSec = diffSeconds % 60;
    return `${diffMinutes}m ${remSec}s ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    const remMin = diffMinutes % 60;
    return `${diffHours}h ${remMin}m ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ${diffHours % 24}h ago`;
}

export function computeStats(readings: SensorReading[]): DashboardStats {
  const validList = readings.filter(
    (r): r is SensorReading & { distanceCm: number } => r.isValid && r.distanceCm !== null
  );
  const values = validList.map((r) => r.distanceCm);

  const latest = readings.length > 0 ? readings[readings.length - 1] : null;
  const latestValid = validList.length > 0 ? validList[validList.length - 1] : null;
  const previousValid = validList.length > 1 ? validList[validList.length - 2] : null;

  if (values.length === 0) {
    return {
      totalReadings: readings.length,
      validReadings: 0,
      invalidReadings: readings.length,
      latest,
      latestValid: null,
      previousValid: null,
      min: null,
      max: null,
      average: null,
      variationRange: null,
      stdDeviation: null,
      deltaFromPrevious: null,
      median: null,
    };
  }

  let min = values[0];
  let max = values[0];
  let sum = 0;

  for (const val of values) {
    if (val < min) min = val;
    if (val > max) max = val;
    sum += val;
  }

  const average = sum / values.length;
  const variance =
    values.reduce((acc, val) => acc + Math.pow(val - average, 2), 0) / values.length;
  const stdDeviation = Math.sqrt(variance);

  const sortedValues = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sortedValues.length / 2);
  const median =
    sortedValues.length % 2 === 0
      ? (sortedValues[mid - 1] + sortedValues[mid]) / 2
      : sortedValues[mid];

  const deltaFromPrevious =
    latestValid && previousValid ? latestValid.distanceCm - previousValid.distanceCm : null;

  return {
    totalReadings: readings.length,
    validReadings: validList.length,
    invalidReadings: readings.length - validList.length,
    latest,
    latestValid,
    previousValid,
    min,
    max,
    average,
    variationRange: max - min,
    stdDeviation,
    deltaFromPrevious,
    median,
  };
}

export function mergeReadings(
  existing: SensorReading[],
  incoming: SensorReading[],
  maxKeep = 20
): SensorReading[] {
  const byId = new Map<number, SensorReading>();
  for (const item of existing) {
    byId.set(item.entryId, item);
  }
  for (const item of incoming) {
    byId.set(item.entryId, item);
  }
  const sorted = Array.from(byId.values()).sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
  );
  return sorted.length > maxKeep ? sorted.slice(sorted.length - maxKeep) : sorted;
}

export function getRadarScaleMax(stats: DashboardStats): number {
  const maxVal = stats.max ?? stats.latestValid?.distanceCm ?? 0;
  if (maxVal <= 20) return 25;
  if (maxVal <= 40) return 50;
  if (maxVal <= 85) return 100;
  if (maxVal <= 170) return 200;
  if (maxVal <= 340) return 400;
  return Math.ceil(maxVal / 100) * 100;
}

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function downloadReadingsCsv(readings: SensorReading[], channelId: string): void {
  const headers = ['Entry ID', 'Date (IST)', 'Time (IST)', 'ISO Timestamp (UTC)', 'Distance (cm)', 'Status'];
  const rows = [...readings]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((r) => [
      String(r.entryId),
      formatISTDate(r.createdAt),
      formatISTTime(r.createdAt),
      r.createdAt,
      r.isValid && r.distanceCm !== null ? r.distanceCm.toFixed(2) : '',
      r.isValid ? 'VALID' : 'MISSING',
    ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  link.href = url;
  link.download = `thingspeak-channel-${channelId}-distance-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
