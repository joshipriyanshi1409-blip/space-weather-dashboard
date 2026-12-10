import type { IncomingMessage, ServerResponse } from 'http';
import { getLiveSpaceWeather } from '../src/server/spaceWeatherService.ts';

/** Vercel Serverless Function handler for GET /api/space-weather. */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  const url = new URL(req.url ?? '/', 'http://localhost');
  const forceRefresh = url.searchParams.get('refresh') === '1';

  try {
    const payload = await getLiveSpaceWeather(forceRefresh);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Cache-Control',
      forceRefresh ? 'no-store' : 's-maxage=60, stale-while-revalidate=120',
    );
    res.end(JSON.stringify(payload));
  } catch {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Space-weather data retrieval failed.' }));
  }
}
