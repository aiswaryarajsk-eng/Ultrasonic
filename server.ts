import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Only allow strictly numeric ThingSpeak channel IDs
const RAW_CHANNEL_ID = (process.env.THINGSPEAK_CHANNEL_ID ?? '3626930').trim();
const CHANNEL_ID = /^\d+$/.test(RAW_CHANNEL_ID) ? RAW_CHANNEL_ID : '3626930';
const FIELD_NUMBER = 1;
const REFRESH_INTERVAL_SECONDS = 20;

interface ThingSpeakRawFeed {
  created_at?: unknown;
  entry_id?: unknown;
  field1?: unknown;
}

interface ThingSpeakRawChannel {
  id?: unknown;
  name?: unknown;
  description?: unknown;
  field1?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
  last_entry_id?: unknown;
}

interface ThingSpeakRawPayload {
  channel?: ThingSpeakRawChannel;
  feeds?: ThingSpeakRawFeed[];
}

interface NormalizedReading {
  entryId: number;
  createdAt: string;
  rawValue: string | null;
  distanceCm: number | null;
  isValid: boolean;
}

const app = express();
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function getReadApiKey(): string {
  return (process.env.THINGSPEAK_READ_API_KEY ?? '').trim();
}

function parseReading(feed: ThingSpeakRawFeed): NormalizedReading | null {
  const entryId = typeof feed.entry_id === 'number' ? feed.entry_id : Number(feed.entry_id);
  const createdAt = typeof feed.created_at === 'string' ? feed.created_at : '';
  if (!Number.isFinite(entryId) || !createdAt) {
    return null;
  }

  const parsedTime = Date.parse(createdAt);
  if (Number.isNaN(parsedTime)) {
    return null;
  }

  const rawValue =
    feed.field1 === null || feed.field1 === undefined ? null : String(feed.field1).trim();

  if (rawValue === null || rawValue === '') {
    return {
      entryId,
      createdAt,
      rawValue: null,
      distanceCm: null,
      isValid: false,
    };
  }

  const numericValue = Number(rawValue);
  const isValid = Number.isFinite(numericValue) && numericValue >= 0;

  return {
    entryId,
    createdAt,
    rawValue,
    distanceCm: isValid ? Number(numericValue.toFixed(2)) : null,
    isValid,
  };
}

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true });
});

app.get('/api/config', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    channelId: CHANNEL_ID,
    fieldNumber: FIELD_NUMBER,
    unit: 'cm',
    refreshIntervalSeconds: REFRESH_INTERVAL_SECONDS,
    keyConfigured: Boolean(getReadApiKey()),
  });
});

app.get('/api/distance', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  const requestedResults = Number(req.query.results);
  const results = Number.isFinite(requestedResults)
    ? Math.min(Math.max(Math.trunc(requestedResults), 1), 100)
    : 20;

  const retrievedAt = new Date().toISOString();
  const readApiKey = getReadApiKey();

  if (!readApiKey) {
    res.status(503).json({
      ok: false,
      configured: false,
      status: 'CONFIG_REQUIRED',
      channelId: CHANNEL_ID,
      fieldNumber: FIELD_NUMBER,
      unit: 'cm',
      retrievedAt,
      message:
        'ThingSpeak Read API key is not configured on the server. Add THINGSPEAK_READ_API_KEY in Vercel Project Settings -> Environment Variables (or AI Studio Settings -> Secrets) and redeploy.',
    });
    return;
  }

  const upstreamUrl = new URL(
    `https://api.thingspeak.com/channels/${encodeURIComponent(CHANNEL_ID)}/fields/${FIELD_NUMBER}.json`
  );
  upstreamUrl.searchParams.set('api_key', readApiKey);
  upstreamUrl.searchParams.set('results', String(results));

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!upstreamResponse.ok) {
      res.status(502).json({
        ok: false,
        configured: true,
        status: 'CONNECTION_ERROR',
        channelId: CHANNEL_ID,
        fieldNumber: FIELD_NUMBER,
        unit: 'cm',
        retrievedAt,
        upstreamStatus: upstreamResponse.status,
        message:
          upstreamResponse.status === 400 || upstreamResponse.status === 404
            ? 'ThingSpeak rejected the request. Verify THINGSPEAK_CHANNEL_ID and that THINGSPEAK_READ_API_KEY is a valid Read API key for this channel.'
            : `ThingSpeak returned HTTP ${upstreamResponse.status}.`,
      });
      return;
    }

    const rawText = await upstreamResponse.text();
    if (rawText.trim() === '-1') {
      res.status(502).json({
        ok: false,
        configured: true,
        status: 'CONNECTION_ERROR',
        channelId: CHANNEL_ID,
        fieldNumber: FIELD_NUMBER,
        unit: 'cm',
        retrievedAt,
        message:
          'ThingSpeak denied access to this channel. Confirm THINGSPEAK_READ_API_KEY matches the channel Read API key.',
      });
      return;
    }

    let payload: ThingSpeakRawPayload;
    try {
      payload = JSON.parse(rawText) as ThingSpeakRawPayload;
    } catch {
      res.status(502).json({
        ok: false,
        configured: true,
        status: 'CONNECTION_ERROR',
        channelId: CHANNEL_ID,
        fieldNumber: FIELD_NUMBER,
        unit: 'cm',
        retrievedAt,
        message: 'ThingSpeak returned an unexpected non-JSON response.',
      });
      return;
    }

    const deduped = new Map<number, NormalizedReading>();
    const rawFeeds = Array.isArray(payload.feeds) ? payload.feeds : [];
    for (const feed of rawFeeds) {
      const parsed = parseReading(feed);
      if (parsed) {
        deduped.set(parsed.entryId, parsed);
      }
    }

    const readings = Array.from(deduped.values()).sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
    );

    const ch = payload.channel ?? {};
    res.json({
      ok: true,
      configured: true,
      status: readings.some((r) => r.isValid) ? 'DATA_AVAILABLE' : 'WAITING_FOR_DATA',
      retrievedAt,
      channel: {
        id: typeof ch.id === 'number' ? ch.id : Number(CHANNEL_ID),
        name: typeof ch.name === 'string' && ch.name.trim() ? ch.name.trim() : 'HC-SR04 Distance',
        fieldLabel:
          typeof ch.field1 === 'string' && ch.field1.trim() ? ch.field1.trim() : 'Distance',
        createdAt: typeof ch.created_at === 'string' ? ch.created_at : null,
        updatedAt: typeof ch.updated_at === 'string' ? ch.updated_at : null,
        lastEntryId: typeof ch.last_entry_id === 'number' ? ch.last_entry_id : null,
        fieldNumber: FIELD_NUMBER,
        unit: 'cm',
      },
      readings,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    res.status(504).json({
      ok: false,
      configured: true,
      status: 'CONNECTION_ERROR',
      channelId: CHANNEL_ID,
      fieldNumber: FIELD_NUMBER,
      unit: 'cm',
      retrievedAt,
      message: isTimeout
        ? 'Timed out while contacting ThingSpeak Cloud. Retrying automatically.'
        : 'Unable to reach ThingSpeak Cloud from the server.',
    });
  }
});

async function startServer() {
  if (IS_PRODUCTION) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(500).send('Production build not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Smart Distance Monitoring Server running on http://0.0.0.0:${PORT} (channel ${CHANNEL_ID}, key ${
        getReadApiKey() ? 'configured' : 'missing'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
