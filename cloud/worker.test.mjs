import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';
const origin = 'https://gerardlke.github.io';
const req = (path, options = {}) => new Request(`https://analytics.example${path}`, { ...options, headers: { Origin: origin, ...options.headers } });
function env() {
  const calls = [];
  return { calls, ALLOWED_ORIGIN: origin, ADMIN_TOKEN: 'test-owner-key', EVENT_LIMITER: { limit: async () => ({ success: true }) }, DB: { prepare(sql) { return { bind(...args) { calls.push({ sql, args }); return this; }, async run() {}, async all() { return { results: [{ event: 'visit', total: 3 }, { event: 'open_projects', total: 2 }] }; } }; } } };
}
test('valid events use bound values; invalid origins, payloads and oversized bodies rejected', async () => {
  const e = env();
  assert.equal((await worker.fetch(req('/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"event":"open_projects"}' }), e)).status, 204);
  assert.equal(e.calls[0].args[1], 'open_projects');
  assert.equal((await worker.fetch(req('/events', { method: 'POST', headers: { Origin: 'https://wrong.example' } }), e)).status, 403);
  for (const body of ['bad json', '{"event":"unknown"}', 'null']) assert.equal((await worker.fetch(req('/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }), e)).status, 400);
  assert.equal((await worker.fetch(req('/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'a'.repeat(1100) }), e)).status, 413);
});
test('stats require owner key and only expose aggregate data', async () => {
  const e = env();
  assert.equal((await worker.fetch(req('/stats'), e)).status, 401);
  assert.equal((await worker.fetch(req('/stats', { headers: { Authorization: 'Bearer wrong' } }), e)).status, 401);
  const response = await worker.fetch(req('/stats', { headers: { Authorization: 'Bearer test-owner-key' } }), e);
  assert.deepEqual(await response.json(), { visits: 3, events: { open_projects: 2 }, period: 'Last 90 days' });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});
test('rate limiting and DNT prevent recording', async () => {
  const e = env(); e.EVENT_LIMITER.limit = async () => ({ success: false });
  const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"event":"visit"}' };
  assert.equal((await worker.fetch(req('/events', options), e)).status, 429);
  assert.equal((await worker.fetch(req('/events', { ...options, headers: { ...options.headers, DNT: '1' } }), e)).status, 204);
  assert.equal(e.calls.length, 0);
});
