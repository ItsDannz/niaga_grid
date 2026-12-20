const { copyFileSync, existsSync, mkdirSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');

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

module.exports = async function handler(req, res) {
  try {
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
    res.end(JSON.stringify({ error: String(error?.message ?? error), node: process.version }));
  }
};
