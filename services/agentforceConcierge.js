/**
 * Agentforce Agent API proxy for the AAdvantage Concierge.
 *
 * The browser never sees Salesforce credentials. It POSTs to /api/concierge and we:
 *   1. get a token with the client-credentials flow on the External Client App
 *   2. start (or reuse) an Agent API session, passing page context as session variables
 *   3. send the member's message and translate the agent reply into the panel's response shape
 *
 * Required env vars:
 *   SF_MY_DOMAIN       e.g. https://yourorg.my.salesforce.com
 *   SF_CLIENT_ID       External Client App consumer key (client credentials enabled)
 *   SF_CLIENT_SECRET   External Client App consumer secret
 *   SF_AGENT_ID        0Xx... id of the AAdvantage Concierge agent
 *
 * Structured replies: the agent is instructed to end its reply with a fenced ```json block
 *   { "offers": [...], "chips": [...], "directives": {...} }
 * matching the shapes in src/pages/AAdvantage/agent/engine.js. If there's no block we show the text only.
 */

const { v4: uuidv4 } = require('uuid');

const API = 'https://api.salesforce.com/einstein/ai-agent/v1';

let token = null; // { value, expires }
const sessions = new Map(); // browser session id -> { agentSessionId, seq }

const configured = () =>
  ['SF_MY_DOMAIN', 'SF_CLIENT_ID', 'SF_CLIENT_SECRET', 'SF_AGENT_ID'].every((k) => process.env[k]);

async function getToken() {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${process.env.SF_MY_DOMAIN}/services/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.SF_CLIENT_ID,
      client_secret: process.env.SF_CLIENT_SECRET,
    }),
  });
  if (!res.ok) throw new Error(`Token request failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  token = { value: data.access_token, expires: Date.now() + 25 * 60 * 1000 };
  return token.value;
}

const contextVariables = (ctx = {}) => [
  { name: '$Context.MemberNumber', type: 'Text', value: ctx.memberNumber || '' },
  { name: '$Context.LoyaltyPoints', type: 'Number', value: ctx.loyaltyPoints ?? 0 },
  { name: '$Context.PageContext', type: 'Text', value: JSON.stringify(ctx) },
];

async function startSession(ctx) {
  const res = await fetch(`${API}/agents/${process.env.SF_AGENT_ID}/sessions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      externalSessionKey: uuidv4(),
      instanceConfig: { endpoint: process.env.SF_MY_DOMAIN },
      streamingCapabilities: { chunkTypes: ['Text'] },
      bypassUser: true,
      variables: contextVariables(ctx),
    }),
  });
  if (!res.ok) throw new Error(`Start session failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.sessionId;
}

function parseReply(messages = []) {
  const raw = messages
    .filter((m) => m.type === 'Inform' || m.type === 'Text')
    .map((m) => m.message || m.text || '')
    .join('\n\n');
  // The agent ends its reply with the website block: fenced ```json, or bare JSON (Agentforce may strip fences).
  let extras = {};
  let text = raw;
  const fenced = raw.match(/```json\s*([\s\S]*?)```/);
  const bareAt = raw.search(/\n\s*\{[\s\S]*\}\s*$/);
  const block = fenced ? fenced[1] : bareAt >= 0 ? raw.slice(bareAt) : null;
  if (block) {
    try {
      extras = JSON.parse(block);
      text = fenced ? raw.replace(fenced[0], '') : raw.slice(0, bareAt);
    } catch { extras = {}; }
  }
  text = text.trim();
  return {
    steps: extras.steps || [],
    text,
    offers: extras.offers || [],
    chips: extras.chips || [],
    directives: extras.directives || {},
  };
}

async function handle({ sessionId, type, text, action, context }) {
  if (!configured()) {
    const err = new Error('Agentforce is not configured on the server. Set SF_MY_DOMAIN, SF_CLIENT_ID, SF_CLIENT_SECRET and SF_AGENT_ID.');
    err.status = 503;
    throw err;
  }

  const key = sessionId || uuidv4();
  let s = sessions.get(key);
  if (!s) {
    s = { agentSessionId: await startSession(context), seq: 0 };
    sessions.set(key, s);
  }
  s.seq += 1;

  // Accepted offers are sent as a structured text turn so the agent can run its booking action.
  const body = type === 'action'
    ? `[member accepted offer: ${action}]`
    : text;

  const res = await fetch(`${API}/sessions/${s.agentSessionId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: { sequenceId: s.seq, type: 'Text', text: body },
      variables: contextVariables(context),
    }),
  });
  if (!res.ok) throw new Error(`Agent message failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return { sessionId: key, response: parseReply(data.messages) };
}

module.exports = { handle, configured };
