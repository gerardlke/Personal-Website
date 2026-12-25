/** An authored 24-hour orbit in screen space, using the visitor's local clock. */
export function leadershipSun(date = new Date()) {
  const hours = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600 + date.getMilliseconds() / 3600000;
  const angle = (hours - 12) * Math.PI / 12;
  return { x: Math.sin(angle), y: Math.cos(angle), angle };
}
