import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { getLiveSpaceWeather } from './src/server/spaceWeatherService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/space-weather', async (req, res) => {
    const forceRefresh = req.query.refresh === '1';
    try {
      const payload = await getLiveSpaceWeather(forceRefresh);
      res.json(payload);
    } catch {
      res.status(503).json({ error: 'Space-weather data retrieval failed.' });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SpaceWeather Hub server listening on port ${port}`);
    getLiveSpaceWeather().catch(() => {
      // Failed feeds remain individually visible; an incoming request retries after the cache interval.
    });
  });
}

startServer();
