// Standalone Vercel Node.js function. No credentials or message content are logged.
import { createHash } from 'node:crypto';
import { isIP } from 'node:net';

const ADDRESS = 'contact@animalsneworleans.com';
const SENDER_NAME = 'ANIMALS New Orleans';
const ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const MAX_BODY_BYTES = 24000;
const WINDOW_MS = 10 * 60 * 1000;
const CLIENT_LIMIT = 5;
const GLOBAL_WINDOW_MS = 60 * 1000;
const GLOBAL_LIMIT = 30;
const MAX_BUCKETS = 2000;
const EMAIL_RE = /^[^\s@<>,;:"\\]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const invalidText = /[\x00-\x1f\x7f]/;
const fail = 'Your message could not be sent. Please email contact@animalsneworleans.com directly.';
const limited = 'Too many attempts. Please try again in a few minutes or email contact@animalsneworleans.com directly.';

function reply(status, payload, extra = {}) {
  return Response.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra }
  });
}

function ipBucket(request) {
  // Vercel overwrites its forwarded client-IP header. Unknown clients share a bucket.
  const value = (request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return isIP(value) ? createHash('sha256').update(value).digest('hex') : 'unknown';
}

async function readBody(request) {
  const declared = request.headers.get('content-length');
  if (declared && Number(declared) > MAX_BODY_BYTES) throw new RangeError('body too large');
  if (!request.body) throw new TypeError('missing body');
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RangeError('body too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks, length).toString('utf8'));
}

export function createContactHandler({ getEnv = () => process.env, fetcher = (...args) => fetch(...args), now = () => Date.now() } = {}) {
  // Basic best-effort abuse protection on each warm function instance. Not a shared
  // global limiter across instances or regions. No paid storage/service dependency.
  const buckets = new Map();
  let globalWindow = { start: 0, count: 0 };
  function rateAllowed(request) {
    const time = now();
    if (time - globalWindow.start >= GLOBAL_WINDOW_MS) globalWindow = { start: time, count: 0 };
    if (globalWindow.count >= GLOBAL_LIMIT) return false;
    globalWindow.count += 1;
    for (const [key, bucket] of buckets) if (time - bucket.start >= WINDOW_MS) buckets.delete(key);
    const key = ipBucket(request);
    let bucket = buckets.get(key);
    if (!bucket) {
      if (buckets.size >= MAX_BUCKETS) return false;
      bucket = { start: time, count: 0 };
      buckets.set(key, bucket);
    }
    if (bucket.count >= CLIENT_LIMIT) return false;
    bucket.count += 1;
    return true;
  }
  return async function handleContact(request) {
    if (request.method !== 'POST') return reply(405, { ok: false, error: 'Method not allowed.' }, { Allow: 'POST' });
    const origin = request.headers.get('origin');
    if (origin && !['https://www.animalsneworleans.com', 'https://animalsneworleans.com'].includes(origin)) {
      return reply(403, { ok: false, error: 'Use the contact form on animalsneworleans.com.' });
    }
    if (request.headers.get('sec-fetch-site') === 'cross-site') return reply(403, { ok: false, error: 'Use the contact form on animalsneworleans.com.' });
    if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return reply(415, { ok: false, error: 'Invalid submission format.' });
    if (!rateAllowed(request)) return reply(429, { ok: false, error: limited }, { 'Retry-After': '600' });
    let data;
    try { data = await readBody(request); }
    catch (e) {
      return reply(e instanceof RangeError ? 413 : 400, { ok: false, error: 'Invalid or oversized submission.' });
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400, { ok: false, error: 'Invalid submission.' });
    const honey = data.website ?? '';
    if (typeof honey !== 'string' || honey.trim()) return reply(400, { ok: false, error: fail });
    const { name, email, message } = data;
    if ([name, email, message].some(x => typeof x !== 'string')) return reply(400, { ok: false, error: 'Please enter your name, email address and message.' });
    const person = name.trim(), senderEmail = email.trim(), body = message.trim();
    if (!person || person.length > 100 || invalidText.test(person) ||
        senderEmail.length > 254 || !EMAIL_RE.test(senderEmail) || invalidText.test(senderEmail) ||
        !body || body.length > 5000 || /\x00/.test(body)) {
      return reply(400, { ok: false, error: 'Please check your name, email address and message (up to 5,000 characters).' });
    }
    const apiKey = getEnv().BREVO_API_KEY;
    if (!apiKey) return reply(503, { ok: false, error: fail });
    const payload = {
      sender: { name: SENDER_NAME, email: ADDRESS },
      to: [{ email: ADDRESS }],
      replyTo: { name: person, email: senderEmail },
      subject: 'New message from ANIMALS website — ' + person,
      textContent: 'Name: ' + person + '\nEmail: ' + senderEmail + '\n\n' + body
    };
    try {
      const response = await fetcher(ENDPOINT, {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) {
        console.error('ANIMALS contact provider rejected submission; HTTP', response.status);
        return reply(502, { ok: false, error: fail });
      }
      const result = await response.json();
      if (!result || typeof result.messageId !== 'string' || !result.messageId.trim()) {
        console.error('ANIMALS contact provider did not return a message identifier.');
        return reply(502, { ok: false, error: fail });
      }
      return reply(200, { ok: true, message: 'Message sent — thank you.' });
    } catch {
      console.error('ANIMALS contact provider request failed.');
      return reply(502, { ok: false, error: fail });
    }
  };
}
const handler = createContactHandler();
export default { fetch: handler };
