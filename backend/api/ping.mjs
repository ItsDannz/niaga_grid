import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
export default async function handler(_req, res) {
  const here = dirname(fileURLToPath(import.meta.url));
  const out = { ok: true, node: process.version, cwd: process.cwd(), here, files: readdirSync(here), parent: readdirSync(join(here, '..')) };
  out.pkg = existsSync(join(here, '..', 'package.json'));
  out.dist = existsSync(join(here, '..', 'dist'));
  try {
    const m = await import('../dist/app.module.js');
    out.importOk = Object.keys(m);
  } catch (e) {
    out.importError = String(e && e.stack || e).slice(0, 1200);
  }
  res.statusCode = 200;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(out));
}
