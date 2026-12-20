import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

let appPromise;

function prepareUploads() {
  const configured = process.env.UPLOAD_DIR?.trim() || 'uploads';
  const directory = configured.startsWith('/') ? configured : resolve(process.cwd(), configured);
  mkdirSync(directory, { recursive: true });

  const seedDir = join(process.cwd(), 'prisma', 'seed-assets');
  if (!existsSync(seedDir)) return;
  for (const file of readdirSync(seedDir)) {
    if (file === 'CREDITS.json') continue;
    const destination = join(directory, file);
    if (!existsSync(destination)) {
      copyFileSync(join(seedDir, file), destination);
    }
  }
}

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      prepareUploads();
      const { NestFactory } = await import('@nestjs/core');
      const { AppModule } = await import('../dist/app.module.js');
      const { setupApp } = await import('../dist/app.setup.js');
      const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
      setupApp(app);
      await app.init();
      return app;
    })();
  }
  return appPromise;
}

export default async function handler(req, res) {
  if (req.headers['x-diag'] === '1') {
    res.statusCode = 200;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ url: req.url, method: req.method, headers: { forwarded: req.headers['x-forwarded-uri'], original: req.headers['x-vercel-original-path'], rewrite: req.headers['x-rewrite-url'], host: req.headers.host } }));
    return;
  }
  try {
    if (req.url && req.url.includes('...path=')) {
      const [pathname, query = ''] = req.url.split('?');
      const params = query.split('&').filter((part) => part && !part.startsWith('...path='));
      req.url = params.length ? `${pathname}?${params.join('&')}` : pathname;
    }
    const app = await getApp();
    const instance = app.getHttpAdapter().getInstance();
    return instance(req, res);
  } catch (error) {
    appPromise = null;
    console.error(error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
    }
    res.end(JSON.stringify({ statusCode: 500, message: 'Internal Server Error' }));
  }
}
