import { createServer } from 'node:http';
import { createApp } from './app.js';
import { memoryRepo, pgRepo } from './repo.js';

const { DATABASE_URL, RENDER } = process.env;
// No Render, nunca cai silenciosamente para o armazenamento em memória.
if (RENDER && !DATABASE_URL) throw new Error('DATABASE_URL não configurada.');
let repo = memoryRepo();
if (DATABASE_URL) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 5 });
  pool.on('error', (err) => console.error(JSON.stringify({ level: 'error', message: err.message })));
  repo = await pgRepo(pool);
}

const app = createApp({ repo, adminToken: process.env.ADMIN_TOKEN });

createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2000) break;
  }
  const out = await app({ method: req.method, path: req.url.split('?')[0], headers: req.headers, body });
  res.writeHead(out.status, out.headers).end(out.body);
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
