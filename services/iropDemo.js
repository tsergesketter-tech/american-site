/**
 * IROP demo trip (made-up data). The RCS deep link opens /rebook?trip=KXPQ7M&option=NONSTOP.
 * GET /api/rebook/trip returns this; POST /api/rebook/confirm sends the "You're on…" card back into the RCS thread.
 * The simulator app uses the same two endpoints (see docs/rebook-deeplink-contract.md).
 */
const directSendRcs = require('./directSendRcs');

const TRIP = {
  recordLocator: 'KXPQ7M',
  passenger: { firstName: 'Maya', lastName: 'Torres', tier: 'Gold', awardMiles: 42600, loyaltyPoints: 71500 },
  disruption: {
    reason: 'Winter weather in Chicago',
    count: 2,
    summary: 'AA 2245 is delayed again, now 8:50 AM. It lands at DFW at 11:35 AM, so the 10:45 AM connection is missed.',
  },
  waiver: {
    id: 'W-1204',
    event: 'Winter weather, Chicago (ORD/MDW), Dec 17-19',
    terms: 'Change to any flight to the same destination through Dec 21 with no change fee or fare difference. Paid seats that cannot be honored are refunded.',
  },
  paidSeat: { seat: '8C', cabin: 'Main Cabin Extra', flight: 'AA 2318', amount: 39 },
  upgrade: { flight: 'AA 2245', seat: '3A', cabin: 'First', amount: 265, purchased: 'Dec 16' },
  hotel: { name: 'The Lady Bird Lake House', area: 'Downtown Austin', checkIn: 'Dec 18', checkOut: 'Dec 20', confirmation: 'HX7Q2L' },
  original: [
    { flight: 'AA 2245', from: 'ORD', to: 'DFW', depart: '7:05 AM', arrive: '9:50 AM' },
    { flight: 'AA 2318', from: 'DFW', to: 'AUS', depart: '10:45 AM', arrive: '11:55 AM' },
  ],
  options: [
    {
      id: 'NONSTOP', title: 'Nonstop', arrive: '1:05 PM', fareDifference: 0,
      legs: [{ flight: 'AA 1820', from: 'ORD', to: 'AUS', depart: '10:15 AM', arrive: '1:05 PM', gate: 'K4' }],
      seat: '2A', cabin: 'First', seatOutcome: 'Your First upgrade moves to the nonstop (2A). Your $39 Main Cabin Extra seat on AA 2318 is refunded.',
      seatRefund: 39, confirm: { newFlight: 'AA 1820', departTime: '10:15 AM', gate: 'K4', seat: '2A', calStart: '2026-12-18T16:15:00Z', calEnd: '2026-12-18T19:05:00Z' },
    },
    {
      id: 'HELD', title: 'Held for you', arrive: '1:35 PM', fareDifference: 0,
      legs: [
        { flight: 'AA 2245', from: 'ORD', to: 'DFW', depart: '8:50 AM', arrive: '11:35 AM', gate: 'H10' },
        { flight: 'AA 1457', from: 'DFW', to: 'AUS', depart: '12:30 PM', arrive: '1:35 PM', gate: 'D18' },
      ],
      seat: '12C', cabin: 'Main Cabin Extra', seatOutcome: 'You keep First (3A) on AA 2245, and your Main Cabin Extra seat carries over (12C)',
      seatRefund: 0, confirm: { newFlight: 'AA 1457', departTime: '12:30 PM', gate: 'D18', seat: '12C', calStart: '2026-12-18T18:30:00Z', calEnd: '2026-12-18T19:35:00Z' },
    },
    {
      id: 'LATER', title: 'Later connection', arrive: '3:20 PM', fareDifference: 0,
      legs: [
        { flight: 'AA 2245', from: 'ORD', to: 'DFW', depart: '8:50 AM', arrive: '11:35 AM', gate: 'H10' },
        { flight: 'AA 3109', from: 'DFW', to: 'AUS', depart: '2:15 PM', arrive: '3:20 PM', gate: 'C21' },
      ],
      seat: '9C', cabin: 'Main Cabin Extra', seatOutcome: 'You keep First (3A) on AA 2245, and your Main Cabin Extra seat carries over (9C)',
      seatRefund: 0, confirm: { newFlight: 'AA 3109', departTime: '2:15 PM', gate: 'C21', seat: '9C', calStart: '2026-12-18T20:15:00Z', calEnd: '2026-12-18T21:20:00Z' },
    },
  ],
};

// REBOOK_CONFIRMED card, two photo variants. calStart/calEnd (UTC, Dec 18, Central time) fill its Add to calendar button.
const CONFIRMED_DEFS = ['539Ho000000XZFN', '539Ho000000XZFS'];

const fail = (status, message) => Object.assign(new Error(message), { status });

function trip(option) {
  const proposed = TRIP.options.some((o) => o.id === option) ? option : 'NONSTOP';
  return { ...TRIP, options: TRIP.options.map(({ confirm, ...o }) => o), proposedOptionId: proposed };
}

async function confirm({ trip: locator, optionId } = {}) {
  if (locator && locator !== TRIP.recordLocator) throw fail(404, `Unknown trip ${locator}.`);
  const option = TRIP.options.find((o) => o.id === optionId);
  if (!option) throw fail(400, `optionId must be one of ${TRIP.options.map((o) => o.id).join(', ')}.`);
  const to = process.env.DEMO_RCS_TO;
  const individualId = process.env.DEMO_RCS_INDIVIDUAL;
  if (!to || !individualId) throw fail(503, 'Set DEMO_RCS_TO and DEMO_RCS_INDIVIDUAL to send the confirmation.');

  const result = await directSendRcs.send({
    sendDefinitionId: CONFIRMED_DEFS[Math.floor(Math.random() * CONFIRMED_DEFS.length)],
    to,
    individualId,
    attributes: { $content: { firstName: TRIP.passenger.firstName, ...option.confirm } },
  }, process.env.DIRECT_SEND_KEY);

  return {
    status: 'CONFIRMED',
    recordLocator: TRIP.recordLocator,
    optionId: option.id,
    legs: option.legs,
    seat: option.seat,
    cabin: option.cabin,
    seatRefund: option.seatRefund,
    fareDifference: 0,
    waiverId: TRIP.waiver.id,
    messageSent: result.response?.status === 'SUCCESS',
  };
}

module.exports = { trip, confirm };
