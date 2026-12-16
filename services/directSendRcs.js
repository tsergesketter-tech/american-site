/**
 * Marketing Cloud Direct Send RCS proxy.
 *
 *   POST /api/rcs/send            -> POST {DIRECT_SEND_BASE}/messaging/rcs/v1?sendDefinitionId=539...
 *        body { sendDefinitionId, to, individualId, attributes, messageId }
 *   POST /api/rcs/send-definition -> POST {SF_MY_DOMAIN}/services/data/v68.0/connect/e360/rcs/sendDefinition
 *
 * The browser never sees credentials. Token = client credentials on an External Client App
 * whose scopes include sfap_api (Direct Send) and api (send definitions).
 *
 * Env vars:
 *   SF_MY_DOMAIN, SF_CLIENT_ID, SF_CLIENT_SECRET   (DIRECT_SEND_MY_DOMAIN / _CLIENT_ID / _SECRET override them)
 *   DIRECT_SEND_BASE         default https://api.salesforce.com/automation/actions360
 *   DIRECT_SEND_DEFINITION   optional default 539... id shown in the UI
 *   DIRECT_SEND_KEY          optional shared secret; when set, requests need header x-demo-key
 *
 * Every send is a real message. There is no preview operation.
 */

const DEFAULT_BASE = 'https://api.salesforce.com/automation/actions360';
const API_VERSION = 'v68.0';

let token = null; // { value, expires }

const clientId = () => process.env.DIRECT_SEND_CLIENT_ID || process.env.SF_CLIENT_ID;
const clientSecret = () => process.env.DIRECT_SEND_CLIENT_SECRET || process.env.SF_CLIENT_SECRET;
// Direct Send can target a different org than the web concierge (which keeps SF_MY_DOMAIN).
const myDomain = () => process.env.DIRECT_SEND_MY_DOMAIN || process.env.SF_MY_DOMAIN;
const base = () => (process.env.DIRECT_SEND_BASE || DEFAULT_BASE).replace(/\/$/, '');
const configured = () => Boolean(myDomain() && clientId() && clientSecret());

const fail = (status, message) => Object.assign(new Error(message), { status });

async function getToken() {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${myDomain()}/services/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId(),
      client_secret: clientSecret(),
    }),
  });
  if (!res.ok) throw fail(502, `Token request failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  token = { value: data.access_token, expires: Date.now() + 25 * 60 * 1000 };
  return token.value;
}

function guard(demoKey, { demoRecipient = false } = {}) {
  // Sends to the preset demo phone need no key; any other number (or creating definitions) does.
  if (!demoRecipient && process.env.DIRECT_SEND_KEY && demoKey !== process.env.DIRECT_SEND_KEY) throw fail(401, 'Missing or wrong demo key.');
  if (!configured()) throw fail(503, 'Direct Send is not configured. Set DIRECT_SEND_MY_DOMAIN (or SF_MY_DOMAIN), DIRECT_SEND_CLIENT_ID and DIRECT_SEND_CLIENT_SECRET (app needs the sfap_api scope).');
}

async function call(url, body) {
  const started = Date.now();
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.status === 401) token = null; // fetch a fresh token next time
  const text = await res.text();
  let response;
  try { response = JSON.parse(text); } catch { response = text; }
  return { url, status: res.status, ms: Date.now() - started, response };
}

function config() {
  return {
    configured: configured(),
    base: base(),
    defaultDefinition: process.env.DIRECT_SEND_DEFINITION || '',
    keyRequired: Boolean(process.env.DIRECT_SEND_KEY),
    // The demo phone is preset on the server, so the console can leave phone and Individual ID blank.
    defaultRecipient: process.env.DEMO_RCS_TO && process.env.DEMO_RCS_INDIVIDUAL ? `…${process.env.DEMO_RCS_TO.slice(-4)}` : '',
  };
}

async function send({ sendDefinitionId, to, individualId, attributes, messageId } = {}, demoKey) {
  const demoRecipient = !to && !individualId && Boolean(process.env.DEMO_RCS_TO && process.env.DEMO_RCS_INDIVIDUAL);
  guard(demoKey, { demoRecipient });
  if (demoRecipient) { to = process.env.DEMO_RCS_TO; individualId = process.env.DEMO_RCS_INDIVIDUAL; }
  if (!/^539[a-zA-Z0-9]{12,15}$/.test(sendDefinitionId || '')) throw fail(400, 'sendDefinitionId must be a 539... id.');
  if (!/^\+[1-9]\d{7,14}$/.test(to || '')) throw fail(400, 'to must be an E.164 phone number, such as +14155550100.');
  if (!individualId) throw fail(400, 'individualId is required (Individual__dlm/{id}).');

  const body = { to, individualId, attributes: attributes && typeof attributes === 'object' ? attributes : {} };
  // The RCS renderer HTML-escapes straight quotes (the phone shows &#39;), so send typographic ones.
  const c = body.attributes.$content;
  if (c && typeof c === 'object') {
    body.attributes.$content = Object.fromEntries(Object.entries(c).map(([k, v]) =>
      [k, typeof v === 'string' ? v.replace(/'/g, '’').replace(/"/g, '”') : v]));
  }
  if (messageId) body.messageId = messageId;
  const url = `${base()}/messaging/rcs/v1?sendDefinitionId=${encodeURIComponent(sendDefinitionId)}`;
  return { ...(await call(url, body)), sent: body };
}

async function createDefinition(def = {}, demoKey) {
  guard(demoKey);
  for (const k of ['name', 'senderId', 'communicationSubscription']) {
    if (!def[k]) throw fail(400, `${k} is required.`);
  }
  const body = Object.fromEntries(Object.entries(def).filter(([, v]) => v !== '' && v != null));
  const url = `${myDomain()}/services/data/${API_VERSION}/connect/e360/rcs/sendDefinition`;
  return { ...(await call(url, body)), sent: body };
}

module.exports = { send, createDefinition, config, configured, getToken, call, base, myDomain, API_VERSION };
