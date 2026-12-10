// Scripted "road to Platinum" journey for the concierge chat. These turns always render locally
// with rich UI, even when free-text questions go to the Agentforce Agent API (hybrid routing).
//
//   value    "What's the value in Platinum?"            personalized value + the gap, in trip context
//   offers   "...offers that don't require a new flight" ranked offers built from browse signals
//   checkout member picked an option                    in-chat checkout card
//   paid     checkout completed                         receipt + Platinum moment

import { UPGRADE_OFFER, HOTEL_LP_PER_DOLLAR, HOTEL_NIGHTS, AUSTIN_STAYS, OFFLINE_SIGNALS, CARD_OFFER, fmt } from '../data';

const PLATINUM = 75000;
const chip = (label, intent) => ({ label, intent });

export const VALUE_PROMPT = 'What’s the value in Platinum?';
export const OFFERS_PROMPT = 'What are some recommended offers for me to get there that don’t require me to buy a new flight?';
export const PLATINUM_PROMPT = 'How do I hit Platinum on this trip?';
// Intents that always render locally. "platinum" is the trip-card question; it lands on the offers turn.
// "keep" and "email" hand the conversation to email: the agent offers the card, then follows up in the inbox.
export const SCRIPTED = { value: 'value', offers: 'offers', platinum: 'offers', keep: 'keep', email: 'email' };
export const EMAIL_SUBJECT = 'Maya, the card we talked about: 80,000 bonus miles, and your path to keeping Platinum';

export const detectJourney = (text) => {
  const q = text.toLowerCase();
  if (/(value|worth).*(platinum)|platinum.*(worth|value)/.test(q)) return 'value';
  if (/(offer|option|way|recommend).*(without|don.?t|not).*(flight|fly)|no new flight|without (buying|booking) (a|another) flight/.test(q)) return 'offers';
  if (/recommend.*offer|offers? (for me|to get there)/.test(q)) return 'offers';
  if (/(hit|reach|get to|make) platinum|show me how/.test(q)) return 'offers';
  if (/(e-?mail|send).*(me|detail|info|it|that)|yes.*e-?mail/.test(q)) return 'email';
  if (/(keep|requalif|hold on to).*(platinum|status)|next year|credit card|which card|citi/.test(q)) return 'keep';
  return null;
};

// Presenter-only numbers (?presenter). Customers never see margin.
const MARGIN = { upgrade: 228, hotel: 64, mce: 35 };

const hotelFor = (ctx) => {
  const stay = ctx.viewedStay || AUSTIN_STAYS[0];
  const total = stay.nightly * HOTEL_NIGHTS;
  return { stay, total, lp: total * HOTEL_LP_PER_DOLLAR, fromSignal: Boolean(ctx.viewedStay), dates: 'Dec 4 – Dec 6' };
};

export const lineItems = (ctx) => {
  const seg = ctx.segments.find((s) => s.id === UPGRADE_OFFER.segmentId);
  const h = hotelFor(ctx);
  return {
    upgrade: {
      key: 'upgrade', icon: 'seat',
      title: `First on ${seg.flight}, ORD to DFW`,
      detail: `Fri, Dec 4, 7:05 AM. Seat ${seg.seat} to ${UPGRADE_OFFER.seat}`,
      price: UPGRADE_OFFER.price, lp: UPGRADE_OFFER.lp, margin: MARGIN.upgrade,
    },
    hotel: {
      key: 'hotel', icon: 'bed', stay: h.stay,
      title: `${h.stay.name}, ${HOTEL_NIGHTS} nights`,
      detail: `${h.stay.area}, ${h.dates}`,
      price: h.total, lp: h.lp, margin: MARGIN.hotel, fromSignal: h.fromSignal,
    },
    mce: {
      key: 'mce', icon: 'seat',
      title: 'Main Cabin Extra on AA 1931, DFW to AUS',
      detail: 'Seat 8C, up to 6 more inches of legroom',
      price: 39, lp: 39 * 7, margin: MARGIN.mce,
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
      note: li.hotel.fromSignal ? 'The hotel you saved, plus the seat' : 'Seat plus a hotel near your arrival',
      recommended: true,
    }),
    opt('upgrade', [li.upgrade], { title: 'First upgrade only', note: `${ctx.segments[0].firstSeatsLeft} First seats left on AA 2307` }),
    opt('hotel', [li.hotel], { title: `${li.hotel.stay.name} only`, note: `${HOTEL_LP_PER_DOLLAR} Loyalty Points per $1 with AAdvantage Hotels℠` }),
  ];
};

const signalsUsed = (ctx) => {
  const out = [];
  const route = ctx.signals.find((s) => s.type === 'route_searched');
  const stay = ctx.signals.find((s) => s.type === 'stay_viewed');
  if (stay) out.push(`You saved ${stay.label} on the homepage`);
  if (route) out.push(`You searched ${route.label}`);
  out.push(`AA 2307 has ${ctx.segments[0].firstSeatsLeft} First seats left at this price`);
  out.push(`You’re ${fmt(Math.max(0, PLATINUM - ctx.loyaltyPoints))} Loyalty Points from Platinum with ${ctx.member.daysLeft} days left`);
  return out;
};

// ---- Personalized opener -------------------------------------------------------------
// Blends on-site behavior (this browser: searches, saved hotels) with offline behavior from the
// unified profile (flight ops, contact center, email engagement) to pick what the agent leads with.
export const contextSignals = (ctx) => {
  const route = ctx.signals.find((s) => s.type === 'route_searched');
  const stay = ctx.signals.find((s) => s.type === 'stay_viewed');
  return [
    stay && { channel: 'On site', source: 'aa.com homepage', label: `Saved ${stay.label}` },
    route && { channel: 'On site', source: 'aa.com booking', label: `Searched ${route.label}` },
    ...OFFLINE_SIGNALS.map((o) => ({ channel: 'Offline', source: o.source, label: o.label })),
    { channel: 'Account', source: 'AAdvantage', label: `${fmt(Math.max(0, PLATINUM - ctx.loyaltyPoints))} Loyalty Points from Platinum, ${ctx.member.daysLeft} days left` },
  ].filter(Boolean);
};

export const openingTurn = (ctx) => {
  const gap = Math.max(0, PLATINUM - ctx.loyaltyPoints);
  const seg = ctx.segments[0];
  const stay = ctx.viewedStay;
  const missed = OFFLINE_SIGNALS.find((o) => o.key === 'missed_upgrade');
  const called = OFFLINE_SIGNALS.find((o) => o.key === 'called_upgrade');
  if (gap === 0 || ctx.segments.some((s) => s.upgraded)) {
    return {
      text: `Hi ${ctx.member.firstName}. You’re set for Platinum once Friday’s trip posts.${stay && ctx.hotelBooked !== stay.id ? ` Want me to hold ${stay.name} for Austin? It still earns Loyalty Points.` : ''}`,
      chips: [chip('What else can I add to this trip?', 'hotel'), chip('Keep Platinum next year', 'keep')],
      why: contextSignals(ctx),
      directives: {},
    };
  }
  const lead = missed
    ? `Hi ${ctx.member.firstName}. Your upgrade didn’t clear on the flight home from Austin on Nov 18${called ? ', and I know you asked about Friday’s odds' : ''}. You’re #${seg.upgradeList} on the list for ${seg.flight} this time.`
    : `Hi ${ctx.member.firstName}. You’re #${seg.upgradeList} on the upgrade list for ${seg.flight} on Friday.`;
  return {
    text: `${lead}\n\nYou’re only **${fmt(gap)} Loyalty Points from Platinum**, where upgrades clear 72 hours out instead of 24. Friday’s trip can get you there${stay ? `, and ${stay.name}, the hotel you saved, counts toward it` : ''}.`,
    chips: [chip(VALUE_PROMPT, 'value'), chip(OFFERS_PROMPT, 'offers'), chip('Keep Platinum next year', 'keep')],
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
        ? `For the way you fly, quite a bit. You’ve flown Chicago to Austin twice this month and your upgrade cleared on neither. On Friday you’re number ${seg.upgradeList} on the list for ${seg.flight}. As Platinum, upgrades start clearing 72 hours before departure instead of 24, so you’d usually be near the top of that list.\n\nHere’s roughly what it’s worth over a year of your travel:`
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
      steps: ['Looking at your Dec 4 trip', h.fromSignal ? `Checking ${h.stay.name} for Dec 4 – Dec 6` : 'Checking hotels near your Austin arrival', `Pricing First on ${seg.flight}`],
      text: h.fromSignal
        ? `Yes. Here are three, all on the trip you already booked. I started with ${h.stay.name}, the hotel you saved on the homepage, since you’ll need somewhere to stay in Austin anyway.`
        : 'Yes. Here are three, all on the trip you already booked.',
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
      textAfter: 'Want me to email you the details so you can look them over later? Reply with any questions and I’ll answer there.',
      chips: [chip('Yes, email me the details', 'email'), chip('What does Platinum get me?', 'benefits')],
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
    text: `You’re set, Maya: ${parts.join(', and ')}.${lpAfter >= PLATINUM ? ' Once AA 2307 posts, you’ll be AAdvantage Platinum®.' : ''}`,
    offers: [{ id: `receipt-${option.id}`, kind: 'receipt', items, lpAfter }],
    chips: [chip('What does Platinum get me?', 'benefits'), chip('Keep Platinum next year', 'keep')],
    directives: { projection: null, highlight: 'status', celebrate: lpAfter >= PLATINUM },
  };
};
