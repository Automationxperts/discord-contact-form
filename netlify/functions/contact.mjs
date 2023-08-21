const DEFAULT_ALLOWED_ORIGINS = [
  'https://automationxperts.github.io',
  'http://localhost:8888',
  'http://127.0.0.1:8888',
  'http://localhost:8765',
  'http://127.0.0.1:8765'
];

const MAX_BODY_BYTES = 16 * 1024;
const rateBuckets = new Map();

function getHeader(headers, name) {
  if (!headers || typeof headers !== 'object') {
    return '';
  }

  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) {
      return String(value || '');
    }
  }

  return '';
}

function getAllowedOrigins() {
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]);
}

function isOriginAllowed(origin, host) {
  if (!origin) {
    return true;
  }

  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (host && parsed.host === host) {
    return true;
  }

  return getAllowedOrigins().has(parsed.origin);
}

function corsHeaders(origin) {
  if (!origin) {
    return {};
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function jsonResponse(statusCode, body, origin, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin),
      ...extraHeaders
    },
    body: JSON.stringify(body)
  };
}

function clip(value, maxLength = 1024) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) {
    return 'Unknown';
  }
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function isRateLimited(ip) {
  const configuredLimit = Number.parseInt(process.env.RATE_LIMIT_PER_MINUTE || '10', 10);
  if (!Number.isFinite(configuredLimit) || configuredLimit <= 0) {
    return false;
  }

  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (rateBuckets.get(ip) || []).filter((timestamp) => timestamp > windowStart);

  if (recent.length >= configuredLimit) {
    rateBuckets.set(ip, recent);
    return true;
  }

  recent.push(now);
  rateBuckets.set(ip, recent);

  if (rateBuckets.size > 1000) {
    for (const [key, timestamps] of rateBuckets) {
      if (!timestamps.some((timestamp) => timestamp > windowStart)) {
        rateBuckets.delete(key);
      }
    }
  }

  return false;
}

function getWebhookUrl() {
  const value = (process.env.DISCORD_WEBHOOK_URL || '').trim();
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

function getConfiguredSubjects() {
  const raw = (process.env.CONTACT_SUBJECTS || '').trim();
  if (!raw) {
    return null;
  }

  const subjects = (raw.includes('|') ? raw.split('|') : raw.split(','))
    .map((subject) => subject.trim())
    .filter((subject) => subject && subject.length <= 80);

  return subjects.length > 0 ? subjects : null;
}

function parseBody(event) {
  if (!event.body) {
    return {};
  }

  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;

  if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
    const error = new Error('Request body is too large.');
    error.statusCode = 413;
    throw error;
  }

  return JSON.parse(raw);
}

function validatePayload(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const mobile = typeof body.mobile === 'string' ? body.mobile.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const configuredSubjects = getConfiguredSubjects();
  const invalid = [];

  if (!name || name.length > 100) {
    invalid.push('name');
  }
  if (!/^[789][0-9]{9}$/.test(mobile)) {
    invalid.push('mobile');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    invalid.push('email');
  }
  if (!subject || subject.length > 80 || (configuredSubjects && !configuredSubjects.includes(subject))) {
    invalid.push('subject');
  }
  if (!message || message.length > 1000) {
    invalid.push('message');
  }
  if (body.consent !== true) {
    invalid.push('consent');
  }

  return { name, mobile, email, subject, message, invalid };
}

export const handler = async (event) => {
  const headers = event.headers || {};
  const origin = getHeader(headers, 'origin');
  const host = getHeader(headers, 'host');

  if (!isOriginAllowed(origin, host)) {
    return jsonResponse(403, { error: 'origin_not_allowed' }, '');
  }

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        ...corsHeaders(origin),
        'Cache-Control': 'no-store'
      },
      body: ''
    };
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'method_not_allowed' }, origin, { Allow: 'POST, OPTIONS' });
  }

  const clientIp = clip(
    getHeader(headers, 'x-nf-client-connection-ip')
      || getHeader(headers, 'x-forwarded-for').split(',')[0]
      || 'Unknown',
    100
  );

  if (isRateLimited(clientIp)) {
    return jsonResponse(429, { error: 'rate_limited' }, origin, { 'Retry-After': '60' });
  }

  let body;
  try {
    body = parseBody(event);
  } catch (error) {
    return jsonResponse(error.statusCode || 400, { error: 'invalid_request' }, origin);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse(400, { error: 'invalid_request' }, origin);
  }

  // A bot that fills the hidden field gets a normal-looking success response,
  // but nothing is forwarded to Discord.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return jsonResponse(200, { ok: true }, origin);
  }

  const { name, mobile, email, subject, message, invalid } = validatePayload(body);
  if (invalid.length > 0) {
    return jsonResponse(400, { error: 'invalid_fields', fields: invalid }, origin);
  }

  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    console.error('DISCORD_WEBHOOK_URL is missing or invalid.');
    return jsonResponse(500, { error: 'not_configured' }, origin);
  }

  const userAgent = clip(body.userAgent);
  const webhookBody = {
    content: 'Form information',
    // Never let visitor-supplied text trigger @everyone/@here or role mentions.
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: 'Form information',
        fields: [
          { name: 'Name', value: clip(name, 256) },
          { name: 'Mobile Number', value: clip(mobile, 32) },
          { name: 'Email', value: clip(email, 254) },
          { name: 'Subject', value: clip(subject, 80) },
          { name: 'Message', value: clip(message, 1000) },
          { name: 'IP Address', value: clientIp },
          { name: 'User Agent', value: userAgent },
          { name: 'Language', value: clip(body.language, 64) },
          { name: 'Browser', value: clip(body.browser, 128) },
          { name: 'Operating System', value: clip(body.operatingSystem, 128) },
          { name: 'GPU', value: clip(body.gpu, 512) },
          { name: 'Date and Time', value: new Date().toISOString() },
          { name: 'Screen Resolution', value: clip(body.screenResolution, 64) },
          { name: 'Device Model', value: clip(body.deviceModel, 256) },
          { name: 'Cookie ID', value: clip(body.cookieId, 128) }
        ]
      }
    ]
  };

  try {
    const discordResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(webhookBody)
    });

    if (!discordResponse.ok) {
      console.error('Discord webhook rejected the message:', discordResponse.status);
      return jsonResponse(502, { error: 'delivery_failed' }, origin);
    }
  } catch (error) {
    console.error('Discord webhook request failed:', error);
    return jsonResponse(502, { error: 'delivery_failed' }, origin);
  }

  return jsonResponse(200, { ok: true }, origin);
};
