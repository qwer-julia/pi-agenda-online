import { randomUUID, timingSafeEqual } from 'node:crypto';
import { homePage } from './page.js';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'",
  'cache-control': 'no-store'
};

const reply = (status, body, type = 'application/json', extra = {}) => ({
  status,
  headers: { ...SECURITY_HEADERS, 'content-type': `${type}; charset=utf-8`, ...extra },
  body: typeof body === 'string' ? body : JSON.stringify(body)
});

export const todayInBrazil = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);

export function validate(input, today = todayInBrazil()) {
  const name = String(input.name ?? '').trim();
  const service = String(input.service ?? '').trim();
  const date = String(input.date ?? '');
  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push('Nome deve ter de 2 a 80 caracteres.');
  if (service.length < 2 || service.length > 80) errors.push('Serviço deve ter de 2 a 80 caracteres.');
  const parsed = new Date(`${date}T00:00:00Z`);
  const real = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(parsed.getTime())
    && parsed.toISOString().startsWith(date);
  if (!real) errors.push('Data inválida.');
  else if (date < today) errors.push('A data não pode estar no passado.');
  return { errors, data: { name, service, date } };
}

function authorized(header, token) {
  if (!token) return false; // sem token configurado, a área restrita fica fechada
  const given = Buffer.from(header ?? '');
  const expected = Buffer.from(`Bearer ${token}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function createApp({ repo, adminToken, log = (e) => console.log(JSON.stringify(e)) }) {
  async function route({ method, path, headers, body }) {
    if (method === 'GET' && path === '/health') return reply(200, { status: 'ok' });
    if (method === 'GET' && path === '/') return reply(200, homePage(), 'text/html');

    if (method === 'POST' && path === '/appointments') {
      if ((body ?? '').length > 2000) return reply(413, { error: 'Requisição muito grande.' });
      const form = Object.fromEntries(new URLSearchParams(body ?? ''));
      const { errors, data } = validate(form);
      if (errors.length) return reply(422, homePage(errors.join(' ')), 'text/html');
      await repo.save({ id: randomUUID(), ...data, createdAt: new Date().toISOString() });
      return reply(201, homePage('Pedido de agendamento registrado.'), 'text/html');
    }

    if (method === 'GET' && path === '/appointments') {
      if (!authorized(headers.authorization, adminToken)) {
        return reply(401, { error: 'Não autorizado.' }, 'application/json', { 'www-authenticate': 'Bearer' });
      }
      return reply(200, await repo.list());
    }
    return reply(404, { error: 'Não encontrado.' });
  }

  return async function handle(req) {
    const start = Date.now();
    let res;
    try {
      res = await route(req);
    } catch (err) {
      log({ level: 'error', message: err.message });
      res = reply(500, { error: 'Erro interno.' });
    }
    // sem dados pessoais nos logs
    log({ level: 'info', method: req.method, path: req.path, status: res.status, ms: Date.now() - start });
    return res;
  };
}
