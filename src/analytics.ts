export type Activity = { visits: number; events: Record<string, number> };
export const analyticsEndpoint = (import.meta.env.VITE_ANALYTICS_ENDPOINT || '').replace(/\/$/, '');
const key = 'gerard-desk-preview-v1';
export function previewActivity(): Activity {
  try { const data = JSON.parse(localStorage.getItem(key) || '{}'); return { visits: Number(data.visits) || 0, events: data.events || {} }; }
  catch { return { visits: 0, events: {} }; }
}
export function track(event: string) {
  if (navigator.doNotTrack === '1') return;
  if (analyticsEndpoint) {
    void fetch(`${analyticsEndpoint}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event }), keepalive: true, credentials: 'omit' }).catch(() => {});
    return;
  }
  try {
    const data = previewActivity();
    if (event === 'visit') data.visits += 1;
    else data.events[event] = (data.events[event] || 0) + 1;
    localStorage.setItem(key, JSON.stringify(data));
  } catch { /* Storage may be disabled; exploration still works. */ }
}
let visited = false;
export function trackVisit() { if (!visited) { visited = true; track('visit'); } }
