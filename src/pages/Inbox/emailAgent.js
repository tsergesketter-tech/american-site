// Scripted email agent: the same AAdvantage Concierge from aa.com, continuing the conversation over email.
// Stands in for Agentforce on the Email channel. Each agent message carries the "behind the scenes"
// steps the presenter overlay plays while the reply is being written.
//
//   intro   follow-up the agent sends after Maya says "email me" on aa.com
//   answer  loyalty-aware answer to her question (LP math, bag fees, bonus miles)
//   offer   branded application email with the agent's note embedded and the personal Citi link

import { CARD_OFFER, CARD_PROFILE, fmt } from '../AAdvantage/data';
import { EMAIL_SUBJECT } from '../AAdvantage/agent/journey';

export const PLATINUM = 75000;
export const SUBJECT = EMAIL_SUBJECT;
export const AGENT = { name: 'AAdvantage Concierge', email: 'concierge@info.aa.com' };

export const math = (ctx) => {
  const gap = Math.max(0, PLATINUM - CARD_PROFILE.flightLp12mo);
  return {
    flightLp: CARD_PROFILE.flightLp12mo,
    gap,
    monthly: Math.round(gap / 12 / 50) * 50,
    miles: ctx.awardMiles,
    total: ctx.awardMiles + CARD_OFFER.bonusMiles,
  };
};

const reply = (label, text) => ({ label, text });

export const introMessage = (ctx) => ({
  kind: 'intro',
  from: 'agent',
  snippet: `Hi ${ctx.member.firstName}, as promised, here’s the card I mentioned while we were looking at your Austin trip.`,
  smartReplies: [
    reply('Would this help me keep Platinum?', 'Thanks for sending this. Would the card actually help me keep Platinum next year? And is it worth the $99 after the first year?'),
    reply('Is it worth the $99 fee?', 'Is the card worth the $99 annual fee after the first year, for how I travel?'),
    reply('Thanks!', 'Thanks!'),
  ],
});

export const answerMessage = (ctx) => {
  const m = math(ctx);
  return {
    kind: 'answer',
    from: 'agent',
    snippet: 'Short answer: yes, for the way you fly. Keeping Platinum: you earned about 46,800 Loyalty Points from flights…',
    paragraphs: [
      `Hi ${ctx.member.firstName},`,
      'Short answer: yes, for the way you fly.',
      `**Keeping Platinum.** You earned about ${fmt(m.flightLp)} Loyalty Points from flights over the last 12 months. Platinum takes ${fmt(PLATINUM)}, so you’d need about ${fmt(m.gap)} more. On this card, every mile you earn is also a Loyalty Point, so roughly $${fmt(m.monthly)} a month of everyday spending closes the gap. Dining, gas and American purchases earn 2 per $1, so it’s less if more of your spending lands there.`,
      `**The $99.** It’s $0 the first year. After that, your first checked bag is free on domestic American trips. You paid for a bag on ${CARD_PROFILE.paidBagTrips} Chicago–Austin round trips this year, $${CARD_PROFILE.paidBagTotal} in total, so the card covers its fee on bags alone.`,
      `**The bonus.** ${fmt(CARD_OFFER.bonusMiles)} bonus miles after ${CARD_OFFER.spendShort}. With the ${fmt(m.miles)} miles you have now, that’s ${fmt(m.total)}.`,
      'Want me to send your application link? It takes about 5 minutes, and Citi shows whether you’re pre-qualified before anything touches your credit score.',
    ],
    steps: [
      `Reply received from ${ctx.member.email}`,
      `Linked to the aa.com conversation from ${CARD_PROFILE.chatAt}`,
      `Read AAdvantage profile: Gold, ${fmt(m.flightLp)} flight Loyalty Points in 12 months`,
      `Found ${CARD_PROFILE.paidBagTrips} paid checked bags on ORD–AUS trips ($${CARD_PROFILE.paidBagTotal})`,
      'Drafted reply · brand and card-terms check passed',
      'Sent through Marketing Cloud',
    ],
    smartReplies: [
      reply('Yes, send me the link', 'Yes, please send me the link.'),
      reply('Not right now', 'Not right now, but thanks.'),
    ],
  };
};

export const offerMessage = (ctx) => ({
  kind: 'offer',
  from: 'agent',
  sender: { name: 'American Airlines AAdvantage', email: 'loyalty@loyalty.ms.aa.com' },
  snippet: `${ctx.member.firstName}, here’s your link. Earn ${fmt(CARD_OFFER.bonusMiles)} AAdvantage® bonus miles…`,
  note: [
    `${ctx.member.firstName}, here’s your link. I added the numbers we talked about below so everything is in one place: the bonus, your balance after it, and what it takes to keep Platinum in 2027.`,
    'If anything comes up while you apply, just reply here.',
  ],
  steps: [
    'Intent: send application link',
    'Checked eligibility: no Citi® / AAdvantage® card in the last 48 months',
    'Created personal Citi application link',
    'Built email from AAdvantage card template, with concierge note',
    'Sent through Marketing Cloud',
  ],
  smartReplies: [reply('Thank you!', 'Thank you!'), reply('Applying now', 'Applying now, thanks for the help.')],
});

const declineMessage = (ctx) => ({
  kind: 'decline',
  from: 'agent',
  snippet: 'No problem at all. The offer is good through Feb 28…',
  paragraphs: [
    `No problem at all, ${ctx.member.firstName}. The offer is good through ${CARD_OFFER.offerEnds}, so there’s time.`,
    'If you change your mind, reply “send the link” and I’ll take care of it. Have a great trip to Austin on Friday.',
  ],
  steps: [`Reply received from ${ctx.member.email}`, 'Intent: not now · no follow-up scheduled', 'Sent through Marketing Cloud'],
  smartReplies: [reply('Actually, send the link', 'Actually, go ahead and send the link.')],
});

const thanksMessage = (ctx) => ({
  kind: 'thanks',
  from: 'agent',
  snippet: 'You’re welcome. Enjoy Austin…',
  paragraphs: [`You’re welcome, ${ctx.member.firstName}. Enjoy Austin, and I’ll see you on Friday’s trip.`],
  steps: [`Reply received from ${ctx.member.email}`, 'Intent: thanks · conversation closed', 'Sent through Marketing Cloud'],
  smartReplies: [],
});

// Pick the agent's next message from Maya's reply and where the thread is.
export const nextAgentMessage = (text, thread, ctx) => {
  const q = text.toLowerCase();
  const sentOffer = thread.some((t) => t.kind === 'offer');
  const answered = thread.some((t) => t.kind === 'answer');
  if (!sentOffer && /(send|yes|link|apply|go ahead|sure)/.test(q) && !/(not|no)\b.*(now|thanks)/.test(q) && answered) return offerMessage(ctx);
  if (/(not right now|no thanks|not now|maybe later)/.test(q)) return declineMessage(ctx);
  if (!answered && !/^thanks!?$/.test(q.trim())) return answerMessage(ctx);
  if (!sentOffer && /(send|link|apply)/.test(q)) return offerMessage(ctx);
  return thanksMessage(ctx);
};

// Thread entries persist only { kind }; the message is rebuilt from live member state.
const BUILDERS = { intro: introMessage, answer: answerMessage, offer: offerMessage, decline: declineMessage, thanks: thanksMessage };
export const messageFor = (kind, ctx) => BUILDERS[kind]?.(ctx);

// Steps the overlay plays while the first follow-up is assembled after the aa.com chat.
export const arrivalSteps = (ctx) => [
  `aa.com chat at ${CARD_PROFILE.chatAt}: ${ctx.member.firstName} asked for card details by email`,
  `Unified profile: Gold · ${fmt(ctx.awardMiles)} miles · no AAdvantage® card on file`,
  'Drafted follow-up from the conversation and AAdvantage profile',
  'Brand and card-terms check passed',
  'Sent through Marketing Cloud',
];

// Timing for the presenter overlay; matches the step list length.
export const STEP_MS = 850;
