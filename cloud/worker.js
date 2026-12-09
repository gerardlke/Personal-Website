const allowedEvents = new Set(['visit', 'open_projects', 'open_about', 'open_resume', 'open_leadership', 'open_softball', 'open_contact', 'open_kopi', 'open_analytics', 'project_onione', 'project_veasna', 'timeline_navigate', 'resume_download', 'contact_email', 'contact_linkedin', 'contact_github']);
const json = (data, status, cors) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
async function validKey(received, expected) {
  if (!expected || !received) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([received, expected].map(value => crypto.subtle.digest('SHA-256', encoder.encode(value))));
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) return new Response('Forbidden', { status: 403 });
    const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Vary': 'Origin' };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const path = new URL(request.url).pathname;
    try {
      if (path === '/events' && request.method === 'POST') {
        if (request.headers.get('DNT') === '1') return new Response(null, { status: 204, headers: cors });
        if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Use JSON' }, 415, cors);
        if (Number(request.headers.get('Content-Length') || 0) > 1024) return json({ error: 'Too large' }, 413, cors);
        const reader = request.body?.getReader();
        if (!reader) return json({ error: 'Missing body' }, 400, cors);
        let size = 0, body = '';
        const decoder = new TextDecoder();
        while (true) {
          const chunk = await reader.read(); if (chunk.done) break;
          size += chunk.value.length;
          if (size > 1024) { await reader.cancel(); return json({ error: 'Too large' }, 413, cors); }
          body += decoder.decode(chunk.value, { stream: true });
        }
        body += decoder.decode();
        let data;
        try { data = JSON.parse(body); } catch { return json({ error: 'Invalid JSON' }, 400, cors); }
        if (!data || !allowedEvents.has(data.event)) return json({ error: 'Invalid event' }, 400, cors);
        if (env.EVENT_LIMITER) {
          const result = await env.EVENT_LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
          if (!result.success) return json({ error: 'Rate limited' }, 429, cors);
        }
        await env.DB.prepare('INSERT INTO daily_events (day, event, count) VALUES (?, ?, 1) ON CONFLICT(day, event) DO UPDATE SET count = count + 1').bind(new Date().toISOString().slice(0,10), data.event).run();
        return new Response(null, { status: 204, headers: cors });
      }
      if (path === '/stats' && request.method === 'GET') {
        const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
        if (!await validKey(token, env.ADMIN_TOKEN)) return json({ error: 'Unauthorized' }, 401, cors);
        const { results } = await env.DB.prepare("SELECT event, SUM(count) AS total FROM daily_events WHERE day >= date('now', '-90 days') GROUP BY event").all();
        const events = {}; let visits = 0;
        for (const row of results) { if (row.event === 'visit') visits = Number(row.total); else events[row.event] = Number(row.total); }
        return json({ visits, events, period: 'Last 90 days' }, 200, cors);
      }
      return json({ error: 'Not found' }, 404, cors);
    } catch { return json({ error: 'Analytics temporarily unavailable' }, 503, cors); }
  },
  async scheduled(_event, env) {
    await env.DB.prepare("DELETE FROM daily_events WHERE day < date('now', '-90 days')").run();
  }
};
