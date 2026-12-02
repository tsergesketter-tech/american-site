// Local scripted engine that stands in for the Agentforce agent.
// It returns the same response shape the Agentforce adapter produces:
//   { steps: string[], text: string, offers: Offer[], chips: Chip[], directives: Directive }
// Directives tell the host page what to change (projected LP, highlighted segment, etc.).

import { TIERS, UPGRADE_OFFER, HOTEL_LP_PER_DOLLAR, HOTEL_NIGHTS, AUSTIN_STAYS, fmt, nextTier } from '../data';

const chip = (label, intent) => ({ label, intent });

export const detectIntent = (text) => {
  const q = text.toLowerCase();
  if (/(miles instead|use miles|pay with miles|with my miles)/.test(q)) return 'miles';
  if (/(benefit|what do i get|what does platinum|perks)/.test(q)) return 'benefits';
  if (/(keep|next year|card|citi|requalif)/.test(q)) return 'keep';
  if (/(hotel|stay|austin)/.test(q) && !/platinum/.test(q)) return 'hotel';
  if (/(platinum|status|loyalty point|lp|qualif|tier|gap|short)/.test(q)) return 'platinum';
  if (/(upgrade|first class|first)/.test(q)) return 'platinum';
  return 'fallback';
};

const upgradeOffer = (ctx, payWith = 'cash') => {
  const seg = ctx.segments.find((s) => s.id === UPGRADE_OFFER.segmentId);
  return {
    id: 'upgrade-ord-dfw',
    kind: 'upgrade',
    segment: seg,
    seat: UPGRADE_OFFER.seat,
    price: UPGRADE_OFFER.price,
    miles: UPGRADE_OFFER.miles,
    payWith,
    lp: payWith === 'cash' ? UPGRADE_OFFER.lp : 0,
    seatsLeft: seg.firstSeatsLeft,
  };
};

const hotelOffer = (ctx) => {
  const stay = ctx.viewedStay || AUSTIN_STAYS[0];
  const total = stay.nightly * HOTEL_NIGHTS;
  return {
    id: `hotel-${stay.id}`,
    kind: 'hotel',
    stay,
    nights: HOTEL_NIGHTS,
    dates: 'Dec 4 – Dec 6',
    total,
    lp: total * HOTEL_LP_PER_DOLLAR,
    fromSignal: Boolean(ctx.viewedStay),
  };
};

const cardOffer = () => ({
  id: 'citi-executive',
  kind: 'card',
  product: 'Citi® / AAdvantage® Executive World Legend Mastercard®',
  bonusMiles: 80000,
  spend: '$8,000 in the first 3 months',
  lpBonus: 10000,
  perks: ['Admirals Club® membership', '1 Loyalty Point for every $1 you spend', 'First checked bag free'],
  annualFee: '$595 annual fee',
});

export const respond = (intent, ctx) => {
  const lp = ctx.loyaltyPoints;
  const target = nextTier(lp) || TIERS[TIERS.length - 1];
  const gap = Math.max(0, target.lp - lp);
  const upgraded = ctx.segments.some((s) => s.upgraded);

  switch (intent) {
    case 'platinum': {
      if (upgraded) {
        return {
          steps: ['Checked your projected Loyalty Points'],
          text: `You’re already on track. Your First upgrade puts you at ${fmt(lp)} Loyalty Points once AA 2307 posts, which clears Platinum with ${fmt(lp - 75000)} to spare.`,
          offers: [],
          chips: [chip('What does Platinum get me?', 'benefits'), chip('Keep Platinum next year', 'keep')],
          directives: { projection: null, highlight: 'status' },
        };
      }
      const up = upgradeOffer(ctx);
      const hotel = hotelOffer(ctx);
      return {
        steps: [
          `Checked trip KXPQ7M: ORD → DFW → AUS on Dec 4`,
          `Found ${fmt(gap)} Loyalty Points between you and Platinum`,
          `Priced First on AA 2307: ${up.seatsLeft} seats left`,
        ],
        text: `You need ${fmt(gap)} more Loyalty Points by ${ctx.member.qualificationEnds}. This trip can close the gap two ways.`,
        offers: [up, hotel],
        chips: [chip('Use miles instead', 'miles'), chip('What does Platinum get me?', 'benefits')],
        directives: { projection: { upgrade: up.lp, hotel: hotel.lp }, highlight: 'ORD-DFW', paths: true },
      };
    }

    case 'miles': {
      if (upgraded) return respond('platinum', ctx);
      const up = upgradeOffer(ctx, 'miles');
      return {
        steps: [`Checked your balance: ${fmt(ctx.awardMiles)} miles`],
        text: `You can pay ${fmt(up.miles)} miles for the same seat. Upgrades paid with miles don’t earn Loyalty Points, so this one won’t move you toward Platinum. Paying cash earns ${fmt(UPGRADE_OFFER.lp)}.`,
        offers: [up],
        chips: [chip('Show the cash option', 'platinum'), chip('What does Platinum get me?', 'benefits')],
        directives: { projection: { upgrade: 0 }, highlight: 'ORD-DFW', paths: true },
      };
    }

    case 'benefits':
      return {
        steps: [],
        text: 'Compared with Gold, Platinum gives you:',
        offers: [{
          id: 'benefits-platinum',
          kind: 'benefits',
          tier: 'AAdvantage Platinum®',
          rows: [
            ['Bonus miles on flights', '60%', '40%'],
            ['Boarding', 'Group 3', 'Group 4'],
            ['Upgrade window', '72 hours', '24 hours'],
            ['oneworld® status', 'Sapphire', 'Ruby'],
            ['Lounge access on international trips', 'Yes', 'No'],
          ],
        }],
        chips: upgraded
          ? [chip('Keep Platinum next year', 'keep')]
          : [chip('How do I hit Platinum on this trip?', 'platinum')],
        directives: { highlight: 'status' },
      };

    case 'keep': {
      const card = cardOffer();
      return {
        steps: ['Checked your cards on file: no AAdvantage® card', 'Checked offers you qualify for'],
        text: `Loyalty Points reset to zero on March 1. Every dollar spent on an AAdvantage® card earns 1 Loyalty Point, so everyday spending counts toward next year. You don’t have one yet, so you qualify for the welcome bonus.`,
        offers: [card],
        chips: [chip('What does Platinum get me?', 'benefits')],
        directives: { highlight: 'card-offer' },
      };
    }

    case 'hotel': {
      const hotel = hotelOffer(ctx);
      return {
        steps: ['Checked your Austin arrival: Dec 4, 12:20 PM'],
        text: hotel.fromSignal
          ? `${hotel.stay.name} is the one you looked at earlier. Booking 2 nights through AAdvantage Hotels℠ earns ${fmt(hotel.lp)} Loyalty Points.`
          : `Booking 2 nights in Austin through AAdvantage Hotels℠ earns ${fmt(hotel.lp)} Loyalty Points.`,
        offers: [hotel],
        chips: [chip('How do I hit Platinum on this trip?', 'platinum')],
        directives: { projection: { hotel: hotel.lp }, paths: true },
      };
    }

    default:
      return {
        steps: [],
        text: 'I can help with your Dec 4 trip, your status and your offers.',
        offers: [],
        chips: [
          chip('How do I hit Platinum on this trip?', 'platinum'),
          chip('Show Austin hotels', 'hotel'),
          chip('Keep Platinum next year', 'keep'),
        ],
        directives: {},
      };
  }
};

// Responses to completed actions (the member accepted an offer card).
export const confirm = (action, ctx) => {
  if (action === 'upgrade') {
    return {
      steps: [],
      text: `Done. You’re in seat ${UPGRADE_OFFER.seat} in First on AA 2307. ${fmt(UPGRADE_OFFER.lp)} Loyalty Points will post after you fly, which puts you at ${fmt(ctx.loyaltyPoints)}. That’s Platinum.`,
      offers: [],
      chips: [chip('What does Platinum get me?', 'benefits'), chip('Keep Platinum next year', 'keep')],
      directives: { projection: null, highlight: 'status', celebrate: true },
    };
  }
  if (action === 'hotel') {
    return {
      steps: [],
      text: `Booked. The Loyalty Points post after checkout on Dec 6. You’re now at ${fmt(ctx.loyaltyPoints)} projected.`,
      offers: [],
      chips: [chip('How do I hit Platinum on this trip?', 'platinum')],
      directives: { projection: null, highlight: 'status', celebrate: ctx.loyaltyPoints >= 75000 },
    };
  }
  return respond('fallback', ctx);
};
