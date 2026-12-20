export default async function handler(_req, res) {
  const out = { node: process.version, cwd: process.cwd() };
  try {
    const { NestFactory } = await import('@nestjs/core');
    const { AppModule } = await import('../dist/app.module.js');
    out.step = 'imported';
    const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
    out.step = 'created';
    const { setupApp } = await import('../dist/app.setup.js');
    setupApp(app);
    out.step = 'setup';
    await app.init();
    out.step = 'inited';
    out.ok = true;
  } catch (e) {
    out.error = String(e && e.stack || e).slice(0, 1500);
  }
  res.statusCode = 200;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(out));
}
