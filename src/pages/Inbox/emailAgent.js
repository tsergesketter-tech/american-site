// Scripted email agent: the same AAdvantage Concierge from aa.com, continuing the conversation over email.
// Stands in for Agentforce on the email channel.
//
// The thread opens with an outbound marketing email (the AAdvantage card email, with a note from the
// concierge). Maya replies to it like any email, and the concierge answers in the same thread:
//
//   offer   branded marketing email, sent after Maya says "email me" on aa.com
//   answer  loyalty-aware answer to her question (LP math, bag fees, bonus miles)
//   link    personal application link, sent when she asks for it
//   decline / thanks   closing replies

import { CARD_OFFER, CARD_PROFILE, fmt } from '../AAdvantage/data';
import { EMAIL_SUBJECT } from '../AAdvantage/agent/journey';

export const PLATINUM = 75000;
export const SUBJECT = EMAIL_SUBJECT;
export const BRAND = { name: 'American Airlines AAdvantage', email: 'AAdvantage@loyalty.ms.aa.com', verified: true };
export const AGENT = { name: 'AAdvantage Concierge', email: 'concierge@loyalty.ms.aa.com', verified: true };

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

// Questions Maya can ask, offered as smart replies and as "Ask me" links inside the marketing email.
export const QUESTIONS = [
  reply('Would this help me keep Platinum?', 'Thanks for sending this. Would the card actually help me keep Platinum next year? And is it worth the $99 after the first year?'),
  reply('How would I use it?', 'How would I actually use the card day to day to get the most out of it?'),
  reply('Is it worth the $99 fee?', 'Is the card worth the $99 annual fee after the first year, for how I travel?'),
];

export const offerMessage = (ctx) => {
  const m = math(ctx);
  return {
    kind: 'offer',
    sender: BRAND,
    replyTo: AGENT.email,
    snippet: `Hi ${ctx.member.firstName}, as promised in our chat on aa.com, here’s the card offer I mentioned. I pulled a few numbers from your account…`,
    // Personal note from the concierge, above the designed email.
    intro: [
      `Hi ${ctx.member.firstName},`,
      'As promised in our chat on aa.com this morning, here’s the card offer I mentioned. I pulled a few numbers from your account so you can see what it would mean for you:',
      [
        `You’ve earned ${fmt(m.flightLp)} Loyalty Points from flights in the last 12 months. Platinum takes ${fmt(PLATINUM)}, so you’re ${fmt(m.gap)} short.`,
        `You paid $${CARD_PROFILE.paidBagTotal} in checked bag fees on ${CARD_PROFILE.paidBagTrips} Chicago–Austin round trips this year.`,
        `With the ${fmt(CARD_OFFER.bonusMiles)}-mile bonus, your balance would go from ${fmt(m.miles)} to ${fmt(m.total)} miles.`,
      ],
      'The full offer is below. Questions? Just reply to this email and I’ll answer right here.',
    ],
    smartReplies: [...QUESTIONS, reply('Thanks!', 'Thanks!')],
  };
};

export const answerMessage = (ctx) => {
  const m = math(ctx);
  return {
    kind: 'answer',
    sender: AGENT,
    snippet: `Short answer: yes, for the way you fly. Keeping Platinum: you earned about ${fmt(m.flightLp)} Loyalty Points from flights…`,
    paragraphs: [
      `Hi ${ctx.member.firstName},`,
      'Short answer: yes, for the way you fly.',
      `**Keeping Platinum.** You earned about ${fmt(m.flightLp)} Loyalty Points from flights over the last 12 months. Platinum takes ${fmt(PLATINUM)}, so you’d need about ${fmt(m.gap)} more. On this card, every mile you earn is also a Loyalty Point, so roughly $${fmt(m.monthly)} a month of everyday spending closes the gap. Dining, gas and American purchases earn 2 per $1, so it’s less if more of your spending lands there.`,
      `**The $99.** It’s $0 the first year. After that, your first checked bag is free on domestic American trips. You paid for a bag on ${CARD_PROFILE.paidBagTrips} Chicago–Austin round trips this year, $${CARD_PROFILE.paidBagTotal} in total, so the card covers its fee on bags alone.`,
      `**The bonus.** ${fmt(CARD_OFFER.bonusMiles)} bonus miles after ${CARD_OFFER.spendShort}. With the ${fmt(m.miles)} miles you have now, that’s ${fmt(m.total)}, enough for a round trip to Europe in Main Cabin with plenty left over.`,
      '**How I’d use it.** Make it your everyday card for groceries, dining and gas, and book your American flights with it, including your Austin trips. Set up autopay so you never pay interest, and check your Loyalty Points in the American app as they add up.',
      'Want me to send your personal application link? It takes about 5 minutes, and Citi shows whether you’re pre-qualified before anything touches your credit score.',
    ],
    smartReplies: [
      reply('Yes, send me the link', 'Yes, please send me the link.'),
      reply('Not right now', 'Not right now, but thanks.'),
    ],
  };
};

export const linkMessage = (ctx) => ({
  kind: 'link',
  sender: AGENT,
  snippet: `Here you go, ${ctx.member.firstName}. This link is just for you and has the ${fmt(CARD_OFFER.bonusMiles)}-mile offer applied…`,
  paragraphs: [
    `Here you go, ${ctx.member.firstName}.`,
    `This link is just for you and has the ${fmt(CARD_OFFER.bonusMiles)}-mile offer applied.`,
  ],
  after: [
    'Once you’re approved, the card links to your AAdvantage® account automatically, so Loyalty Points start counting toward Platinum from your first purchase.',
    'Safe travels to Austin on Friday.',
  ],
  smartReplies: [reply('Thank you!', 'Thank you!'), reply('Applying now', 'Applying now, thanks for the help.')],
});

const declineMessage = (ctx) => ({
  kind: 'decline',
  sender: AGENT,
  snippet: `No problem at all, ${ctx.member.firstName}. The offer is good through ${CARD_OFFER.offerEnds}…`,
  paragraphs: [
    `No problem at all, ${ctx.member.firstName}. The offer is good through ${CARD_OFFER.offerEnds}, so there’s time.`,
    'If you change your mind, reply “send the link” and I’ll take care of it. Have a great trip to Austin on Friday.',
  ],
  smartReplies: [reply('Actually, send the link', 'Actually, go ahead and send the link.')],
});

const thanksMessage = (ctx, stage) => ({
  kind: stage === 'early' ? 'thanksEarly' : 'thanks',
  sender: AGENT,
  snippet: `You’re welcome, ${ctx.member.firstName}…`,
  paragraphs:
    stage === 'early'
      ? [
          `You’re welcome, ${ctx.member.firstName}.`,
          'If it helps, I can run the numbers on your account, like whether the card would help you keep Platinum next year. Just reply here.',
        ]
      : [
          `You’re welcome, ${ctx.member.firstName}. If anything comes up while you apply, reply here and I’ll pick it up.`,
          'Enjoy Austin.',
        ],
  smartReplies: stage === 'early' ? QUESTIONS.slice(0, 1) : [],
});

// Thread entries persist only { kind }; the message is rebuilt from live member state.
export const messageFor = (kind, ctx) =>
  ({
    offer: offerMessage,
    answer: answerMessage,
    link: linkMessage,
    decline: declineMessage,
    thanks: (c) => thanksMessage(c, 'late'),
    thanksEarly: (c) => thanksMessage(c, 'early'),
  }[kind]?.(ctx));

// Pick the concierge's next message from Maya's reply and where the thread is.
export const nextAgentKind = (text, thread) => {
  const q = text.toLowerCase().trim();
  const has = (k) => thread.some((t) => t.kind === k);
  const isThanks = /^(thanks|thank you|thx|ty)[!. ]*$/.test(q);
  if (/(not right now|no thanks|not now|maybe later)/.test(q)) return 'decline';
  if (!has('link') && /(send|link|apply|go ahead|sure|yes)/.test(q) && has('answer')) return 'link';
  if (!has('answer') && !isThanks) return 'answer';
  if (!has('link') && /(send|link|apply)/.test(q)) return 'link';
  return has('answer') ? 'thanks' : 'thanksEarly';
};

// How long the concierge takes to answer, in ms. Long enough to feel like email, short enough to demo.
export const REPLY_MS = { answer: 11000, link: 8000, decline: 6500, thanks: 6500, thanksEarly: 6500 };
