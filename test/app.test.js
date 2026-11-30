import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, validate, todayInBrazil } from '../src/app.js';
import { memoryRepo, pgRepo } from '../src/repo.js';

const make = (opts = {}) => createApp({ repo: memoryRepo(), adminToken: 'token-de-teste', log: () => {}, ...opts });
const get = (path, headers = {}) => ({ method: 'GET', path, headers });
const post = (fields) => ({ method: 'POST', path: '/appointments', headers: {}, body: new URLSearchParams(fields).toString() });
const valid = { name: 'Pessoa Teste', service: 'Serviço Teste', date: '2999-01-15' };
const auth = { authorization: 'Bearer token-de-teste' };

test('health responde 200', async () => {
  assert.equal((await make()(get('/health'))).status, 200);
});

test('página inicial tem formulário e cabeçalhos de segurança', async () => {
  const res = await make()(get('/'));
  assert.match(res.body, /<form/);
  assert.equal(res.headers['x-frame-options'], 'DENY');
});

test('cria agendamento e lista com token', async () => {
  const app = make();
  assert.equal((await app(post(valid))).status, 201);
  const list = JSON.parse((await app(get('/appointments', auth))).body);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'Pessoa Teste');
});

test('lista exige token correto', async () => {
  assert.equal((await make()(get('/appointments'))).status, 401);
  assert.equal((await make()(get('/appointments', { authorization: 'Bearer errado' }))).status, 401);
});

test('lista fica fechada sem token configurado', async () => {
  const res = await make({ adminToken: '' })(get('/appointments', { authorization: 'Bearer ' }));
  assert.equal(res.status, 401);
});

test('rejeita dados inválidos', async () => {
  assert.equal((await make()(post({ ...valid, name: 'a' }))).status, 422);
});

test('valida datas inexistentes e passadas', () => {
  assert.ok(validate({ ...valid, date: '2999-02-30' }).errors.length);
  assert.ok(validate({ ...valid, date: '2999-13-01' }).errors.length);
  assert.ok(validate({ ...valid, date: '2000-01-01' }, '2026-11-29').errors.length);
  assert.equal(validate({ ...valid, date: '2026-11-29' }, '2026-11-29').errors.length, 0);
});

test('rejeita corpo grande', async () => {
  assert.equal((await make()(post({ ...valid, name: 'a'.repeat(3000) }))).status, 413);
});

test('rota desconhecida retorna 404', async () => {
  assert.equal((await make()(get('/nada'))).status, 404);
});

test('falha no banco retorna 500 sem expor detalhes', async () => {
  const app = make({ repo: { save: async () => { throw new Error('segredo'); } } });
  const res = await app(post(valid));
  assert.equal(res.status, 500);
  assert.doesNotMatch(res.body, /segredo/);
});

test('logs não incluem dados pessoais', async () => {
  const logs = [];
  await make({ log: (e) => logs.push(e) })(post(valid));
  assert.doesNotMatch(JSON.stringify(logs), /Pessoa Teste/);
});

test('data de hoje segue o fuso de São Paulo', () => {
  assert.equal(todayInBrazil(new Date('2026-11-30T01:00:00Z')), '2026-11-29');
});

test('repositório PostgreSQL usa parâmetros e converte campos (cliente simulado)', async () => {
  const calls = [];
  const db = { query: async (sql, params) => {
    calls.push({ sql, params });
    return { rows: [{ id: '1', name: 'A', created_at: new Date('2026-11-29T00:00:00Z') }] };
  } };
  const repo = await pgRepo(db);
  const hostile = "x'); DROP TABLE appointments;--";
  await repo.save({ id: '1', ...valid, name: hostile, createdAt: '2026-11-29T00:00:00Z' });
  assert.doesNotMatch(calls[1].sql, /DROP/);
  assert.equal(calls[1].params[1], hostile);
  assert.deepEqual(await repo.list(), [{ id: '1', name: 'A', createdAt: '2026-11-29T00:00:00.000Z' }]);
});
