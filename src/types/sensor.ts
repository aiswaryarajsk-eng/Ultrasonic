export interface SensorReading {
  entryId: number;
  createdAt: string;
  rawValue: string | null;
  distanceCm: number | null;
  isValid: boolean;
}

export interface ChannelInfo {
  id: number;
  name: string;
  fieldLabel: string;
  createdAt: string | null;
  updatedAt: string | null;
  lastEntryId: number | null;
  fieldNumber: number;
  unit: string;
}

export interface DistanceApiSuccess {
  ok: true;
  configured: true;
  status: 'DATA_AVAILABLE' | 'WAITING_FOR_DATA';
  retrievedAt: string;
  channel: ChannelInfo;
  readings: SensorReading[];
}

export interface DistanceApiError {
  ok: false;
  configured: boolean;
  status: 'CONFIG_REQUIRED' | 'CONNECTION_ERROR';
  channelId: string;
  fieldNumber: number;
  unit: string;
  retrievedAt: string;
  upstreamStatus?: number;
  message: string;
}

export type DistanceApiResponse = DistanceApiSuccess | DistanceApiError;

export interface DashboardStats {
  totalReadings: number;
  validReadings: number;
  invalidReadings: number;
  latest: SensorReading | null;
  latestValid: SensorReading | null;
  previousValid: SensorReading | null;
  min: number | null;
  max: number | null;
  average: number | null;
  variationRange: number | null;
  stdDeviation: number | null;
  deltaFromPrevious: number | null;
  median: number | null;
}

export type CloudConnectionState = 'CONNECTED' | 'CONNECTION ERROR';
export type DataAvailabilityState = 'DATA AVAILABLE' | 'WAITING FOR DATA';

export type NavSection =
  | 'dashboard'
  | 'live'
  | 'analytics'
  | 'history'
  | 'sensor'
  | 'about';
