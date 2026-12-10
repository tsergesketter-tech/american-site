// Concierge transport. Two modes behind one interface:
//   local      – scripted engine in the browser (default, works offline for demos)
//   agentforce – POST /api/concierge on our Express server, which proxies the Agentforce Agent API
// Switch with ?agent=agentforce on the URL, or REACT_APP_CONCIERGE_MODE=agentforce at build time.

import { detectIntent, respond, confirm } from './engine';
import { detectJourney, journeyRespond, SCRIPTED } from './journey';
import { OFFLINE_SIGNALS } from '../data';

const mode = () => {
  const q = new URLSearchParams(window.location.search).get('agent');
  return q || process.env.REACT_APP_CONCIERGE_MODE || 'local';
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Context we send with every turn so the agent can ground on the page the member is looking at.
const contextPayload = (ctx) => ({
  memberNumber: ctx.member.number,
  tier: ctx.member.tier,
  loyaltyPoints: ctx.loyaltyPoints,
  awardMiles: ctx.awardMiles,
  page: window.location.pathname,
  trip: { locator: 'KXPQ7M', segments: ctx.segments.map(({ id, flight, cabin, seat }) => ({ id, flight, cabin, seat })) },
  signals: ctx.signals.map(({ type, id, label }) => ({ type, id, label })),
  offline: OFFLINE_SIGNALS.map(({ key, source, label }) => ({ key, source, label })),
});

let sessionId = null;

const remote = async (body) => {
  const res = await fetch('/api/concierge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, sessionId }),
  });
  if (!res.ok) throw new Error(`Concierge returned ${res.status}`);
  const data = await res.json();
  sessionId = data.sessionId || sessionId;
  return data.response;
};

// Hybrid routing: the demo storyline (value -> offers -> checkout) always renders locally with rich UI,
// so the money moments never depend on a live LLM. Everything else goes to Agentforce when enabled.
export const sendMessage = async (text, ctx, intentHint) => {
  // Typed questions the keyword engine reads as status or card questions also get the rich scripted turn.
  const scripted = SCRIPTED[intentHint] || detectJourney(text) || (!intentHint && SCRIPTED[detectIntent(text)]);
  if (scripted) {
    await wait(250);
    return { ...journeyRespond(scripted, ctx), source: 'scripted' };
  }
  if (mode() === 'agentforce') {
    return { ...(await remote({ type: 'message', text, context: contextPayload(ctx) })), source: 'agentforce' };
  }
  await wait(250);
  return { ...respond(intentHint || detectIntent(text), ctx), source: 'local' };
};

export const sendAction = async (action, ctx) => {
  if (mode() === 'agentforce') {
    return remote({ type: 'action', action, context: contextPayload(ctx) });
  }
  await wait(200);
  return confirm(action, ctx);
};

export const conciergeMode = mode;
