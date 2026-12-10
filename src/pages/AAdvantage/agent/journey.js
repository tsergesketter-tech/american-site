// Scripted "road to Platinum" journey for the concierge chat. These turns always render locally
// with rich UI, even when free-text questions go to the Agentforce Agent API (hybrid routing).
//
//   value    "What's the value in Platinum?"            personalized value + the gap, in trip context
//   offers   "...offers that don't require a new flight" ranked offers built from browse signals
//   checkout member picked an option                    in-chat checkout card
//   paid     checkout completed                         receipt + Platinum moment

import { UPGRADE_OFFER, HOTEL_LP_PER_DOLLAR, HOTEL_NIGHTS, AUSTIN_STAYS, OFFLINE_SIGNALS, TRIP, STAY_DISTANCES, CARD_OFFER, fmt } from '../data';

const PLATINUM = 75000;
const habit = (key) => OFFLINE_SIGNALS.find((o) => o.key === key);
const chip = (label, intent) => ({ label, intent });

export const VALUE_PROMPT = 'What’s the value in Platinum?';
export const OFFERS_PROMPT = 'What are some recommended offers for me to get there that don’t require me to buy a new flight?';
export const PLATINUM_PROMPT = 'How do I hit Platinum on this trip?';
// Intents that always render locally. "platinum" is the trip-card question; it lands on the offers turn.
// "keep" and "email" hand the conversation to email: the agent offers the card, then follows up in the inbox.
export const SCRIPTED = { value: 'value', offers: 'offers', platinum: 'offers', keep: 'keep', email: 'email' };
export const EMAIL_SUBJECT = 'Maya, your Citi® / AAdvantage® card offer: earn 80,000 bonus miles';

export const detectJourney = (text) => {
  const q = text.toLowerCase();
  if (/(value|worth).*(platinum)|platinum.*(worth|value)/.test(q)) return 'value';
  if (/(offer|option|way|recommend).*(without|don.?t|not).*(flight|fly)|no new flight|without (buying|booking) (a|another) flight/.test(q)) return 'offers';
  if (/recommend.*offer|offers? (for me|to get there)/.test(q)) return 'offers';
  if (/(offer|deal|option|way)s?.*(get me|get there|platinum|status)|get me there/.test(q)) return 'offers';
  if (/(hit|reach|get to|make) platinum|show me how/.test(q)) return 'offers';
  if (/(e-?mail|send).*(me|detail|info|it|that)|yes.*e-?mail/.test(q)) return 'email';
  if (/(keep|requalif|hold on to).*(platinum|status)|next year|credit card|which card|citi/.test(q)) return 'keep';
  return null;
};

// Presenter-only numbers (?presenter). Customers never see margin.
const MARGIN = { upgrade: 228, hotel: 64 };

const hotelFor = (ctx) => {
  const stay = ctx.viewedStay || AUSTIN_STAYS[0];
  const total = stay.nightly * HOTEL_NIGHTS;
  return { stay, total, lp: total * HOTEL_LP_PER_DOLLAR, fromSignal: Boolean(ctx.viewedStay), dates: 'Dec 18 – Dec 20' };
};

export const lineItems = (ctx) => {
  const seg = ctx.segments.find((s) => s.id === UPGRADE_OFFER.segmentId);
  const h = hotelFor(ctx);
  const near = h.fromSignal ? nearSaved(ctx, h.stay) : null;
  return {
    upgrade: {
      key: 'upgrade', icon: 'seat',
      title: `First on ${seg.flight}, ORD to DFW`,
      detail: `Fri, Dec 18, 7:05 AM. Seat ${seg.seat} to ${UPGRADE_OFFER.seat}`,
      price: UPGRADE_OFFER.price, lp: UPGRADE_OFFER.lp, margin: MARGIN.upgrade,
    },
    hotel: {
      key: 'hotel', icon: 'bed', stay: h.stay,
      title: `${h.stay.name}, ${HOTEL_NIGHTS} nights`,
      detail: `${h.stay.area}, ${h.dates}${near ? `. ${near.distance[0].toUpperCase()}${near.distance.slice(1)} from ${near.name}` : ''}`,
      price: h.total, lp: h.lp, margin: MARGIN.hotel, fromSignal: h.fromSignal,
    },
  };
};

const sum = (items, k) => items.reduce((n, i) => n + i[k], 0);

export const buildOffers = (ctx) => {
  const li = lineItems(ctx);
  const gap = Math.max(0, PLATINUM - ctx.loyaltyPoints);
  const opt = (id, items, extra) => {
    const lp = sum(items, 'lp');
    return { id, items, price: sum(items, 'price'), lp, margin: sum(items, 'margin'), reaches: lp >= gap, spare: lp - gap, ...extra };
  };
  return [
    opt('bundle', [li.upgrade, li.hotel], {
      title: `First upgrade + ${li.hotel.stay.name}`,
      note: li.hotel.fromSignal ? 'The hotel you saved, plus the seat' : habit('hotel_habit') ? 'You usually book a hotel on overnight trips' : 'Seat plus a hotel near your arrival',
      recommended: true,
    }),
    opt('upgrade', [li.upgrade], { title: 'First upgrade only', note: `${ctx.segments[0].firstSeatsLeft} First seats left on AA 2245` }),
    opt('hotel', [li.hotel], { title: `${li.hotel.stay.name} only`, note: `${HOTEL_LP_PER_DOLLAR} Loyalty Points per $1 with AAdvantage Hotels℠` }),
  ];
};

const signalsUsed = (ctx) => {
  const out = [];
  const stay = ctx.signals.find((s) => s.type === 'stay_viewed');
  out.push(`You’re flying to Austin on ${TRIP.date.replace(/, \d{4}$/, '')} (${TRIP.locator})`);
  if (stay) out.push(`You saved ${stay.label} on aa.com`);
  ctx.signals.filter((s) => s.type === 'interest_saved').forEach((s) => out.push(`Saved: ${s.label}`));
  if (habit('hotel_habit')) out.push('You usually book a hotel on overnight trips');
  if (habit('upgrade_pref')) out.push('You request upgrades on most flights');
  out.push(`AA 2245 has ${ctx.segments[0].firstSeatsLeft} First seats left at this price`);
  out.push(`You’re ${fmt(Math.max(0, PLATINUM - ctx.loyaltyPoints))} Loyalty Points from Platinum with ${ctx.member.daysLeft} days left`);
  return out;
};

// ---- Personalized opener -------------------------------------------------------------
// Blends the booked trip and on-site behavior (saved hotels) with offline behavior from the
// unified profile (flight ops, contact center, email engagement) to pick what the agent leads with.
export const contextSignals = (ctx) => {
  const stay = ctx.signals.find((s) => s.type === 'stay_viewed');
  return [
    { channel: 'Account', source: 'aa.com trips', label: `Upcoming trip ${TRIP.locator}: ${TRIP.title}, ${TRIP.date.replace(/, \d{4}$/, '')}` },
    stay && { channel: 'On site', source: 'aa.com', label: `Saved ${stay.label}` },
    ...ctx.signals.filter((s) => s.type === 'interest_saved').map((s) => ({ channel: 'On site', source: 'aa.com', label: `Saved ${s.label}` })),
    ...OFFLINE_SIGNALS.map((o) => ({ channel: 'Offline', source: o.source, label: o.label })),
    { channel: 'Account', source: 'AAdvantage', label: `${fmt(Math.max(0, PLATINUM - ctx.loyaltyPoints))} Loyalty Points from Platinum, ${ctx.member.daysLeft} days left` },
  ].filter(Boolean);
};

// One connecting line between the saved hotel and the most recent saved interest, or null.
const nearSaved = (ctx, stay) => {
  if (!stay) return null;
  const hit = ctx.signals.find((s) => s.type === 'interest_saved' && STAY_DISTANCES[stay.id]?.[s.id]);
  return hit ? { name: hit.label, distance: STAY_DISTANCES[stay.id][hit.id] } : null;
};

export const openingTurn = (ctx) => {
  const gap = Math.max(0, PLATINUM - ctx.loyaltyPoints);
  const stay = ctx.viewedStay;
  const name = ctx.member.firstName;
  if (gap === 0 || ctx.segments.some((s) => s.upgraded)) {
    return {
      text: `Hi ${name}. You’re set for Platinum once Friday’s trip posts.${stay && ctx.hotelBooked !== stay.id ? ` Want me to hold ${stay.name} for Austin? It still earns Loyalty Points.` : ''}`,
      chips: [chip('What else can I add to this trip?', 'hotel'), chip('Keep Platinum next year', 'keep')],
      why: contextSignals(ctx),
      directives: {},
    };
  }
  const hotel = stay ? `${stay.name}, the hotel you saved` : 'a hotel near your arrival';
  const near = nearSaved(ctx, stay);
  const link = near ? ` It’s ${near.distance} from ${near.name}, which you also saved.` : '';
  return {
    text: `Hi ${name}. You’re headed to Austin on Friday, and you’re **${fmt(gap)} Loyalty Points from Platinum**. This trip can get you there without booking another flight.\n\nI put together a few options, like a First upgrade and ${hotel}.${link} Want to take a look?`,
    chips: [chip('Show me my options', 'offers'), chip(VALUE_PROMPT, 'value'), chip('Keep Platinum next year', 'keep')],
    why: contextSignals(ctx),
    directives: {},
  };
};

export const journeyRespond = (intent, ctx) => {
  const gap = Math.max(0, PLATINUM - ctx.loyaltyPoints);
  const upgraded = ctx.segments.some((s) => s.upgraded);
  const seg = ctx.segments[0];

  if (intent === 'value') {
    return {
      steps: ['Looking at your last 12 months of travel', `Checking the upgrade list on ${seg.flight}`],
      text: gap > 0
        ? `For the way you fly, quite a bit. You’re on the Chicago to Austin route often, and you usually ask for an upgrade. As Platinum, upgrades start clearing 72 hours before departure instead of 24, so you’d usually be near the top of the list.\n\nHere’s roughly what it’s worth over a year of your travel:`
        : 'Here’s roughly what Platinum is worth over a year of your travel:',
      offers: [{ id: 'value-platinum', kind: 'value' }],
      textAfter: gap > 0
        ? `You’re **${fmt(gap)} Loyalty Points** away, with ${ctx.member.daysLeft} days left in your qualification year. You can close that on the trip you already have.`
        : 'You’re already on track for Platinum once your trip posts.',
      chips: gap > 0 && !upgraded
        ? [chip(OFFERS_PROMPT, 'offers'), chip('Compare Platinum and Gold', 'benefits')]
        : [chip('Keep Platinum next year', 'keep')],
      directives: { highlight: 'status' },
    };
  }

  if (intent === 'offers') {
    if (upgraded || gap === 0) {
      return {
        steps: ['Checking your projected Loyalty Points'],
        text: `You’re already there. With what you’ve booked, you’ll have ${fmt(ctx.loyaltyPoints)} Loyalty Points once your trip posts.`,
        offers: [], chips: [chip('Keep Platinum next year', 'keep')], directives: { highlight: 'status' },
      };
    }
    const opts = buildOffers(ctx);
    const h = lineItems(ctx).hotel;
    return {
      steps: ['Looking at your Dec 18 trip', h.fromSignal ? `Checking ${h.stay.name} for Dec 18 – Dec 20` : 'Checking hotels near your Austin arrival', `Pricing First on ${seg.flight}`],
      text: h.fromSignal
        ? `Here are three, all on the trip you already booked. I started with ${h.stay.name}, the hotel you saved on the homepage, since you’ll need somewhere to stay in Austin anyway.`
        : 'Here are three, all on the trip you already booked. You usually book a hotel when you stay over, so I included one near your Austin arrival.',
      offers: [{ id: 'paths', kind: 'paths', options: opts, why: signalsUsed(ctx) }],
      textAfter: `The bundle gets you there with ${fmt(opts[0].spare)} to spare, so a schedule change won’t leave you short. Either one on its own also works.`,
      chips: [chip('Can I use miles for the upgrade?', 'miles')],
      directives: { projection: { upgrade: opts[0].items[0].lp, hotel: opts[0].items[1].lp }, highlight: 'ORD-DFW', paths: true },
    };
  }
  if (intent === 'keep') {
    const onTrack = upgraded || gap === 0;
    return {
      steps: ['Checking cards on file: no AAdvantage® card', 'Matching card offers to how you fly'],
      text: `${onTrack ? 'Good timing. ' : ''}Loyalty Points reset to zero on March 1. On an AAdvantage® card, every mile you earn also counts as a Loyalty Point, so dinners, gas and groceries keep working toward Platinum between trips.\n\nFor the way you fly, I’d start with this one:`,
      offers: [{ ...CARD_OFFER, kind: 'card', personalized: true }],
      textAfter: 'I can email it to you with your own numbers worked out, so you can look it over later. Reply with any questions and I’ll answer there.',
      chips: [chip('What does Platinum get me?', 'benefits')],
      directives: { highlight: 'card-offer' },
    };
  }

  if (intent === 'email') {
    return {
      steps: ['Writing up the card with your numbers', `Sending to ${ctx.member.email}`],
      text: 'Sent. Reply to that email any time and I’ll pick up right where we left off.',
      offers: [{ id: 'email-sent', kind: 'emailSent', to: ctx.member.email, subject: EMAIL_SUBJECT }],
      chips: [],
      effects: ['cardEmail'],
      directives: {},
    };
  }
  return null;
};

export const checkoutTurn = (option, baseLp) => ({
  steps: [],
  text: 'Here’s your checkout. Your saved card is ready, and nothing is charged until you pay.',
  offers: [{ id: `checkout-${option.id}`, kind: 'checkout', option, baseLp }],
  chips: [],
  directives: {},
});

export const paidTurn = ({ option, items, lpAfter }) => {
  const hasUp = items.some((i) => i.key === 'upgrade');
  const hasHotel = items.some((i) => i.key === 'hotel');
  const hotel = items.find((i) => i.key === 'hotel');
  const parts = [hasUp && `seat ${UPGRADE_OFFER.seat} in First on Friday`, hasHotel && `two nights at ${hotel.stay.name}`].filter(Boolean);
  return {
    steps: [],
    text: `You’re set, Maya: ${parts.join(', and ')}.${lpAfter >= PLATINUM ? ' Once AA 2245 posts, you’ll be AAdvantage Platinum®.' : ''}`,
    offers: [{ id: `receipt-${option.id}`, kind: 'receipt', items, lpAfter }],
    chips: [chip('What does Platinum get me?', 'benefits'), chip('Keep Platinum next year', 'keep')],
    directives: { projection: null, highlight: 'status', celebrate: lpAfter >= PLATINUM },
  };
};
