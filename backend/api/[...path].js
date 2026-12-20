const { copyFileSync, existsSync, mkdirSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/app.module.js');
const { setupApp } = require('../dist/app.setup.js');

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
    console.error(error);
    if (!res.headersSent) res.statusCode = 500;
    res.end('Internal Server Error');
  }
};
