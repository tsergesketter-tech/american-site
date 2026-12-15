// Scripted Amy for the phone simulator. Same copy as the live agent (see Replay/script.js), matched
// on keywords instead of an LLM, so the demo runs with no backend at all.

import { THREAD } from '../Replay/script';

const line = (id) => THREAD.find((t) => t.id === id).text;

export const FACTS = [
  'AAdvantage launched in 1981 as the first major airline loyalty program. You’re a member of the one that started it all.',
  'The Admirals Club opened at New York’s LaGuardia in 1939. It was the world’s first airport lounge.',
  'In 1987 American took one olive off every First Class salad and saved about $40,000 a year.',
  'American flies the world’s largest airline fleet, with nearly 1,000 mainline aircraft.',
  'SABRE, which American built with IBM in the early 1960s, was the first computerized airline reservation system.',
  'American’s headquarters, Skyview, sits right next to DFW, its biggest hub.',
];

export const initialCtx = () => ({ rebooked: false, goodwill: false, milesAdded: false, fact: 0, trip: NONSTOP });

// The flight Maya is on after rebooking. The app tells the simulator which option she confirmed.
export const NONSTOP = { flight: 'AA 1820', depart: '10:15 AM', gate: 'K4', arrive: '1:05 PM', seat: '2A', cabin: 'First', stops: 0 };
export const tripFrom = (r) => ({ ...NONSTOP, ...Object.fromEntries(Object.entries(r || {}).filter(([, v]) => v !== '' && v != null)) });
const desc = (f) => (f.stops ? `the ${f.depart.replace(':00', '').replace(/ [AP]M/, '')} out of Dallas` : `the ${f.depart.replace(/ [AP]M/, '')} nonstop`);
const boardAt = (f) => {
  const m = /(\d+):(\d+) ([AP])M/.exec(f.depart);
  if (!m) return '';
  let mins = ((+m[1] % 12) + (m[3] === 'P' ? 12 : 0)) * 60 + +m[2] - 40;
  const h = Math.floor(mins / 60); mins %= 60;
  return `${((h + 11) % 12) + 1}:${String(mins).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

const norm = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const has = (t, ...words) => words.some((w) => (w instanceof RegExp ? w.test(t) : t.includes(w)));

const HELP_CHIPS = ['Where’s a good spot to wait?', 'Am I going to make Platinum?', 'American Airlines fun fact'];

/**
 * Amy's reply to one message. Returns { msgs, ctx } where msgs is a list of
 * { text, chips? } or { card } and ctx is the updated conversation state.
 */
export function respond(input, ctx) {
  const t = norm(input);
  const c = { ...ctx };
  const say = (msgs) => ({ msgs, ctx: c });
  const f = c.trip || NONSTOP;

  if (/^(stop|unsubscribe|quit|cancel)$/.test(t)) {
    return say([{ text: 'You’re unsubscribed from American Airlines texts. Reply START to resubscribe.' }]);
  }
  if (/^start$/.test(t)) {
    return say([{ text: 'Welcome back, Maya. You’re resubscribed to American Airlines texts.' }]);
  }

  if (has(t, 'fun fact', 'fun facts', 'trivia', 'another fact', 'tell me something', 'random fact')) {
    const fact = FACTS[c.fact % FACTS.length];
    c.fact += 1;
    return say([{ text: `Fun fact: ${fact}`, chips: ['Another fun fact'] }]);
  }

  if (has(t, 'platinum', /(?<!flight )status/, 'loyalty point', 'tier', 'requalif')) {
    return say([{ text: line('a6') }]);
  }

  if (has(t, 'accept miles') || (c.goodwill && !c.milesAdded && /^(yes|yes please|sure|ok|okay|accept|i'll take them|take them)$/.test(t))) {
    if (c.milesAdded) return say([{ text: 'They’re already in your account, Maya. Your balance is 47,600 award miles.' }]);
    c.milesAdded = true;
    return say([{ card: 'added' }, { text: line('a5') }]);
  }
  if (has(t, 'no thanks', 'no thank you') && c.goodwill && !c.milesAdded) {
    return say([{ text: 'No problem. The offer stays open until you land if you change your mind.', chips: ['Accept miles'] }]);
  }
  if (has(t, 'use them', 'use the miles', 'what can i use', 'redeem', 'spend', 'what are miles')) {
    return say([{ text: 'Flights, upgrades, Admirals Club day passes, even hotels and rental cars. 47,600 miles covers a round-trip Main Cabin award on many domestic routes, so next year’s Friendsmas flight could be on us.' }]);
  }

  if (has(t, 'two delays', 'anything else', 'compensat', 'owed', 'make it up', 'make up for', 'voucher', 'credit', /\bsorry\b/, 'frustrat', 'annoy', 'ridiculous', 'this sucks')) {
    if (c.goodwill) {
      return say([{ text: c.milesAdded
        ? 'The 5,000 goodwill miles are already in your account, and your waiver means this change cost you nothing.'
        : 'The 5,000 goodwill miles are still yours if you want them.', chips: c.milesAdded ? undefined : ['Accept miles'] }]);
    }
    c.goodwill = true;
    return say([{ text: line('a4') }, { card: 'goodwill' }]);
  }

  if (has(t, 'keep the held', 'keep held', 'held flight', '1457', '12 30')) {
    if (c.rebooked) return say([{ text: f.flight === 'AA 1457' ? 'You’re already on it: AA 1457 at 12:30 PM from gate D18, seat 12C.' : `You’ve already moved to ${f.flight}, ${desc(f)}. Want me to switch you back to the held 12:30?` }]);
    return say([
      { text: 'You’re set on AA 1457 at 12:30 PM through Dallas/Fort Worth, seat 12C, and your bag moves with you. If you’d rather skip the connection, the 10:15 nonstop still has First open.' },
      { card: 'rebook' },
    ]);
  }

  if (has(t, /\beat\b/, 'food', 'hungry', 'breakfast', 'coffee', 'torta', 'snack', 'drink')) {
    return say([{ text: line('a3') }, { card: 'food' }]);
  }
  if (has(t, 'wait', 'lounge', 'spot', 'kill time', 'admirals', 'relax', 'sit down', 'hang out', 'work from')) {
    return say([{ text: line('a2') }, { card: 'lounge' }]);
  }

  if (has(t, 'pay', 'difference', 'fare', 'seat', 'other option', 'see options', 'rebook', 'nonstop', 'earlier', 'change flight', 'change my flight', 'options', 'different flight', 'another flight', 'miss my connection')) {
    if (c.rebooked) return say([{ text: `You’re already on ${f.flight}, ${desc(f)}, in ${f.cabin} (${f.seat}). It lands in Austin at ${f.arrive}.` }]);
    return say([{ text: line('a1') }, { card: 'rebook' }]);
  }

  if (has(t, 'boarding', 'text me', 'remind')) {
    return say([{ text: c.rebooked
      ? `You got it. I’ll text you when ${f.flight} starts boarding${f.gate ? ` at gate ${f.gate}` : ''}, around ${boardAt(f)}.`
      : 'You got it. I’ll text you as soon as boarding starts.' }]);
  }
  if (has(t, 'bag', 'luggage', 'suitcase', 'checked')) {
    return say([{ text: c.rebooked
      ? `Your bag is re-tagged to ${f.flight} and will meet you on the carousel in Austin. Tap Track my bag anytime to follow it.`
      : 'Your bag moves with you whichever flight you take. Nothing to do on your end.' }]);
  }
  if (has(t, 'gate', 'what time', 'when do i', 'when does', 'depart', /\bland/, 'arrive', 'flight status', 'on time', 'my flight')) {
    return say([{ text: c.rebooked
      ? `${f.flight} departs at ${f.depart}${f.gate ? ` from gate ${f.gate}` : ''} and lands in Austin at ${f.arrive}. It’s on time.`
      : 'AA 2245 is now 8:50 AM from H10, so you’d miss AA 2318 to Austin. I’m holding AA 1457 at 12:30 PM for you, or there’s the 10:15 nonstop.' }]);
  }
  if (has(t, 'austin', 'weather', 'snow', 'friendsmas', 'dinner')) {
    return say([{ text: c.rebooked
      ? `It’s snowing here, but Austin is clear and mild this afternoon. You land at ${f.arrive}, hours before dinner on South Congress. 🎄`
      : 'Snow in Chicago, clear skies in Austin. Let’s get you there; the 10:15 nonstop lands at 1:05 PM.' }]);
  }

  if (has(t, 'who are you', 'are you a bot', 'are you human', 'are you real', 'are you ai', 'your name')) {
    return say([{ text: 'I’m Amy, American’s AI assistant, built on Agentforce. I can see your trip and your AAdvantage account, and I can bring in a person anytime you’d like.' }]);
  }
  if (has(t, 'agent', 'human', 'representative', 'real person', 'call me', 'speak to', 'talk to someone')) {
    return say([{ text: 'I can connect you with a reservations agent; the wait is about 4 minutes. Or tell me what you need and I’ll take care of it here.', chips: HELP_CHIPS }]);
  }
  if (has(t, 'thank', 'thx', 'awesome', 'perfect', 'great', 'amazing', 'appreciate', 'love it', 'you rock')) {
    return say([{ text: 'Anytime, Maya. Enjoy Friendsmas! 🎄' }]);
  }
  if (/^(hi|hey|hello|yo|hiya|good morning|morning)\b/.test(t)) {
    return say([{ text: 'Hi Maya, it’s Amy from American. I can help with your trip to Austin, a place to wait, or your AAdvantage account.', chips: HELP_CHIPS }]);
  }

  return say([{ text: 'I can help with your flight, a place to wait, your miles or your AAdvantage status. Or ask me for an American Airlines fun fact.', chips: HELP_CHIPS }]);
}
