/**
 * Demo-station outreach: type a phone number, pick a scenario, and Amy texts first over SMS.
 *
 *   GET  /api/station/config  -> { scenarios, pinRequired, number }
 *   POST /api/station/send    -> body { phone, firstName, scenario, consent }, header x-station-pin
 *
 * Each send:
 *   1. Normalizes the phone to E.164 (10-digit numbers are treated as US).
 *   2. Records SMS opt-in for "Trip Updates" (Individual + ContactPointPhone + CommSubscriptionConsent),
 *      because the SMS sender uses explicit opt-in. Reuses existing records for the same phone.
 *   3. Calls Direct Send SMS ({DIRECT_SEND_BASE}/messaging/sms/v1?sendDefinitionId=539...).
 * Replies go to the SMS channel, where Amy (agent American) answers.
 *
 * Env vars: the Direct Send ones in directSendRcs.js, plus
 *   STATION_PIN   optional; when set, sends need header x-station-pin
 * Limits (in memory, per dyno): 3 sends per phone and 40 overall per 10 minutes.
 */

const ds = require('./directSendRcs');

const SMS_NUMBER = '+18269266077';
const SUBSCRIPTION_CHANNEL = '0eBi800000029iLEAQ'; // Trip Updates SMS
const SMS_CHANNEL_TYPE = '0eFDm000000oMVKMA2';     // EngagementChannelType SMS
const SMS_CHANNEL_ID = '0Mji80000006ufRCAQ';       // MessagingChannel for +1 826-926-6077

const SCENARIOS = {
  DELAY: { label: 'Flight delay', sendDefinitionId: '539i8000001To45', blurb: 'Weather delay, a held seat, and options to rebook' },
  OFFER: { label: 'AAdvantage offer', sendDefinitionId: '539i8000001To5h', blurb: 'Promotional: winter award sale' },
  CHECKIN: { label: 'Check-in reminder', sendDefinitionId: '539i8000001To7J', blurb: 'Day-before reminder with check-in' },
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
const create = async (sobject, fields) => (await rest('POST', `sobjects/${sobject}`, fields)).id;

// Returns the Individual id for this phone, creating Individual, ContactPointPhone and SMS opt-in as needed.
async function ensureOptIn(phone, firstName) {
  let [cpp] = await soql(`SELECT Id, ParentId FROM ContactPointPhone WHERE TelephoneNumber = '${phone}' ORDER BY CreatedDate LIMIT 1`);
  if (!cpp) {
    const individualId = await create('Individual', { FirstName: firstName || null, LastName: 'Station Guest' });
    const id = await create('ContactPointPhone', { ParentId: individualId, TelephoneNumber: phone, IsSmsCapable: true });
    cpp = { Id: id, ParentId: individualId };
  }
  const consents = await soql(`SELECT Id, PrivacyConsentStatus FROM CommSubscriptionConsent WHERE ContactPointId = '${cpp.Id}' AND CommSubscriptionChannelTypeId = '${SUBSCRIPTION_CHANNEL}'`);
  if (!consents.some((c) => c.PrivacyConsentStatus === 'OptIn')) {
    const now = new Date();
    await create('CommSubscriptionConsent', {
      Name: `${firstName || 'Station Guest'} Trip Updates SMS`.slice(0, 80),
      ConsentGiverId: cpp.ParentId,
      ContactPointId: cpp.Id,
      CommSubscriptionChannelTypeId: SUBSCRIPTION_CHANNEL,
      EngagementChannelTypeId: SMS_CHANNEL_TYPE,
      PrivacyConsentStatus: 'OptIn',
      EffectiveFromDate: now.toISOString().slice(0, 10),
      ConsentCapturedDateTime: now.toISOString(),
      ConsentCapturedSource: 'Demo station',
    });
  }
  await ensureEndUser(phone);
  return cpp.ParentId;
}

// Direct Send SMS only delivers to numbers that already have a MessagingEndUser on the sender
// (normally created when the guest texts in first), so create an opted-in one up front.
async function ensureEndUser(phone) {
  const [meu] = await soql(`SELECT Id, MessagingConsentStatus FROM MessagingEndUser WHERE MessagingChannelId = '${SMS_CHANNEL_ID}' AND MessagingPlatformKey = '${phone}' LIMIT 1`);
  if (!meu) {
    await create('MessagingEndUser', {
      Name: phone, MessagingChannelId: SMS_CHANNEL_ID, MessageType: 'Text', MessagingPlatformKey: phone,
      IsoCountryCode: phone.startsWith('+1') ? 'US' : null, MessagingConsentStatus: 'ExplicitlyOptedIn',
    });
  } else if (meu.MessagingConsentStatus === 'OptedOut') {
    // Respect STOP: the guest has to text START to (826) 926-6077 themselves.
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
  const s = SCENARIOS[String(scenario || '').toUpperCase()];
  if (!s) throw fail(400, `scenario must be one of ${Object.keys(SCENARIOS).join(', ')}.`);
  if (consent !== true) throw fail(400, 'The guest needs to agree to receive texts first.');
  const to = toE164(phone);
  const name = String(firstName || '').replace(/[^\p{L}\p{M} '.-]/gu, '').trim().slice(0, 30);
  rateLimit(to);

  const started = Date.now();
  // The demo phone keeps its Data Cloud identity; everyone else gets an Individual from the opt-in records.
  const individual = to === process.env.DEMO_RCS_TO && process.env.DEMO_RCS_INDIVIDUAL
    ? (await ensureOptIn(to, name), process.env.DEMO_RCS_INDIVIDUAL)
    : `Individual__dlm/${await ensureOptIn(to, name)}`;
  const url = `${ds.base()}/messaging/sms/v1?sendDefinitionId=${s.sendDefinitionId}`;
  const result = await ds.call(url, { to, individualId: individual, attributes: { $content: { firstName: name || 'there' } } });
  const ok = result.status >= 200 && result.status < 300;
  return { ok, status: result.status, ms: Date.now() - started, to: `…${to.slice(-4)}`, scenario: s.label, response: result.response };
}

module.exports = { send, config, SCENARIOS };
