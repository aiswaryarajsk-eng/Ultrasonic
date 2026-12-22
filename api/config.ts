import type { IncomingMessage, ServerResponse } from 'node:http';

const RAW_CHANNEL_ID = (process.env.THINGSPEAK_CHANNEL_ID ?? '3626930').trim();
const CHANNEL_ID = /^\d+$/.test(RAW_CHANNEL_ID) ? RAW_CHANNEL_ID : '3626930';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method && req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, message: 'Method not allowed. Use GET.' }));
    return;
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      channelId: CHANNEL_ID,
      fieldNumber: 1,
      unit: 'cm',
      refreshIntervalSeconds: 20,
      keyConfigured: Boolean((process.env.THINGSPEAK_READ_API_KEY ?? '').trim()),
    })
  );
}
