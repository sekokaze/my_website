import { createHash, randomBytes } from 'node:crypto';
const digest = (value) => createHash('sha256').update(value).digest('hex');
const name = '__Secure-ny27';
const domain = 'brainyxia.com';
const hosts = [domain, 'www.' + domain];
async function serve(request, write) {
  const url = new URL(request.url);
  const headers = { 'Cache-Control': 'private, no-store' };
  const reply = (body, status = 200) => Response.json(body, { status, headers });
  const v2 = url.searchParams.get('v') === '2';
  if (write && !v2) return reply('closed');
  const g = Number(url.searchParams.get('game'));
  if (!url.searchParams.has('game') || ![0, 1, 2].includes(g)) return reply('invalid', 400);
  let owner = request.headers.get('cookie')?.match(/(?:^|;\s*)__Secure-ny27=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!owner) {
    if (write) return reply('cookies', 403);
    owner = randomBytes(32).toString('hex');
    headers['Set-Cookie'] =
      name +
      '=' +
      owner +
      '; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict' +
      (hosts.includes(url.hostname) ? '; Domain=' + domain : '');
  }
  try {
    const body = { g };
    if (write) {
      if (
        !hosts.includes(url.hostname) ||
        request.headers.get('origin') !== 'https://' + url.hostname ||
        request.headers.get('content-type') !== 'application/json'
      )
        return reply('invalid', 403);
      const raw = await request.text();
      if (raw.length > 512) return reply('invalid', 400);
      const { nick, points, hp, explore, seconds, kills, win, consent } = JSON.parse(raw);
      if (
        consent !== true ||
        typeof nick !== 'string' ||
        typeof win !== 'boolean' ||
        !Number.isSafeInteger(points) ||
        (g !== 2 && !Number.isSafeInteger(kills)) ||
        (g === 0 && !Number.isSafeInteger(seconds)) ||
        (g === 1 && !Number.isSafeInteger(hp)) ||
        (g === 2 && (!Array.isArray(explore) || explore.length !== 4 || !explore.every(Number.isSafeInteger)))
      )
        return reply('invalid', 400);
      const ip =
        request.headers.get('x-real-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0] ||
        'unknown';
      body.entry = {
        owner,
        source: digest(ip),
        nick,
        points,
        hp,
        explore,
        seconds,
        kills,
        win,
        public: true,
      };
    }
    const endpoint = process.env.SUPABASE_URL;
    if (endpoint !== 'https://rezqqvbuhiyzulicjstd.supabase.co') return reply('offline', 503);
    const res = await fetch(endpoint + '/rest/v1/rpc/' + (v2 ? 'ny27_v2_board' : 'ny27_board'), {
      method: 'POST',
      cache: 'no-store',
      headers: { apikey: process.env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return reply('offline', 503);
    return reply(await res.json());
  } catch {
    return reply('offline', 503);
  }
}
export function GET(request) {
  return serve(request, false);
}
export function POST(request) {
  return serve(request, true);
}
