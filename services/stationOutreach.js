/**
 * Demo-station outreach: type a phone number, pick a scenario, and Amy texts first over SMS.
 *
 *   GET  /api/station/config  -> { scenarios, pinRequired, number }
 *   POST /api/station/send    -> body { phone, firstName, scenario, consent }, header x-station-pin
 *
 * Each send:
 *   1. Normalizes the phone to E.164 (10-digit numbers are treated as US) and honors a prior STOP.
 *   2. Runs the on-demand flow AA_Station_SMS_Outreach over REST (actions/custom/flow/...).
 *      The flow's Create Consent step opts the phone in to "Trip Updates" SMS through the consent
 *      service (CRM consent records and MessagingEndUsers don't count for marketing sends), then
 *      the matching Send SMS step texts the scenario message.
 * Replies go to the SMS channel, where Amy (agent American) answers.
 *
 * Env vars: the Direct Send ones in directSendRcs.js, plus
 *   STATION_PIN   optional; when set, sends need header x-station-pin
 * Limits (in memory, per dyno): 3 sends per phone and 40 overall per 10 minutes.
 */

const ds = require('./directSendRcs');

const SMS_NUMBER = '+18269266077';
const FLOW = 'AA_Station_SMS_Outreach';           // On-demand flow: Create Consent -> Send SMS
const SMS_CHANNEL_ID = '0Mji80000006ufRCAQ';       // MessagingChannel for +1 826-926-6077

const SCENARIOS = {
  DELAY: { label: 'Flight delay', blurb: 'Weather delay, a held seat, and options to rebook' },
  OFFER: { label: 'AAdvantage offer', blurb: 'Promotional: winter award sale' },
  CHECKIN: { label: 'Check-in reminder', blurb: 'Day-before reminder with check-in' },
};

const WINDOW_MS = 10 * 60 * 1000;
const hits = { all: [], byPhone: new Map() };

const fail = (status, message) => Object.assign(new Error(message), { status });

function rateLimit(phone) {
  const now = Date.now();
  hits.all = hits.all.filter((t) => now - t < WINDOW_MS);
  const mine = (hits.byPhone.get(phone) || []).filter((t) => now - t < WINDOW_MS);
  if (mine.length >= 3) throw fail(429, 'That number has had 3 texts in the last 10 minutes. Try again shortly.');
  if (hits.all.length >= 40) throw fail(429, 'The station is sending a lot right now. Try again in a few minutes.');
  mine.push(now); hits.byPhone.set(phone, mine); hits.all.push(now);
}

function toE164(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (/^\+[1-9]\d{7,14}$/.test(digits)) return digits;
  const d = digits.replace(/\D/g, '');
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith('1')) return `+${d}`;
  throw fail(400, 'Enter a mobile number, such as (415) 555-0100.');
}

async function rest(method, path, body) {
  const res = await fetch(`${ds.myDomain()}/services/data/${ds.API_VERSION}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${await ds.getToken()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw fail(502, `Salesforce ${method} ${path.split('?')[0]} failed: ${res.status} ${JSON.stringify(data).slice(0, 300)}`);
  return data;
}

const soql = async (q) => (await rest('GET', `query?q=${encodeURIComponent(q)}`)).records;

// Respect STOP: if the guest opted out on the SMS channel, they have to text START themselves.
async function assertNotOptedOut(phone) {
  const [meu] = await soql(`SELECT MessagingConsentStatus FROM MessagingEndUser WHERE MessagingChannelId = '${SMS_CHANNEL_ID}' AND MessagingPlatformKey = '${phone}' LIMIT 1`);
  if (meu && meu.MessagingConsentStatus === 'OptedOut') {
    throw fail(409, 'This number replied STOP earlier. Text START to (826) 926-6077 to opt back in.');
  }
}

function config() {
  return {
    configured: ds.configured(),
    number: SMS_NUMBER,
    pinRequired: Boolean(process.env.STATION_PIN),
    scenarios: Object.entries(SCENARIOS).map(([id, s]) => ({ id, label: s.label, blurb: s.blurb })),
  };
}

async function send({ phone, firstName, scenario, consent } = {}, pin) {
  if (process.env.STATION_PIN && pin !== process.env.STATION_PIN) throw fail(401, 'Wrong station PIN.');
  if (!ds.configured()) throw fail(503, 'Direct Send is not configured on this server.');
  const key = String(scenario || '').toUpperCase();
  const s = SCENARIOS[key] && { id: key, ...SCENARIOS[key] };
  if (!s) throw fail(400, `scenario must be one of ${Object.keys(SCENARIOS).join(', ')}.`);
  if (consent !== true) throw fail(400, 'The guest needs to agree to receive texts first.');
  const to = toE164(phone);
  const name = String(firstName || '').replace(/[^\p{L}\p{M} '.-]/gu, '').trim().slice(0, 30);
  rateLimit(to);

  const started = Date.now();
  await assertNotOptedOut(to);
  // On-demand flow: Create Consent (Trip Updates SMS opt-in, via the consent service), then Send SMS.
  const [result] = await rest('POST', `actions/custom/flow/${FLOW}`, {
    inputs: [{ TelephoneNumber: to, phone: to, firstName: name || 'there', scenario: s.id }],
  });
  const ok = Boolean(result && result.isSuccess);
  return { ok, status: ok ? 200 : 502, ms: Date.now() - started, to: `…${to.slice(-4)}`, scenario: s.label, errors: ok ? undefined : result && result.errors };
}

module.exports = { send, config, SCENARIOS };
