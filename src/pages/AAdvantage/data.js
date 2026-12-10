// Demo-only member, trip and offer data. All values are fictional.

export const TIERS = [
  { key: 'gold', name: 'AAdvantage Gold®', lp: 40000 },
  { key: 'platinum', name: 'AAdvantage Platinum®', lp: 75000 },
  { key: 'platinumPro', name: 'AAdvantage Platinum Pro®', lp: 125000 },
  { key: 'exec', name: 'AAdvantage Executive Platinum®', lp: 200000 },
];

export const MAYA = {
  firstName: 'Maya',
  lastName: 'Torres',
  number: '7HK4L92',
  memberSince: 'Jun 14, 2014',
  millionMiler: '612,480',
  tier: 'AAdvantage Gold®',
  tierKey: 'gold',
  awardMiles: 48210,
  milesExpire: 'Dec 2, 2028',
  loyaltyPoints: 71500,
  qualificationEnds: 'Feb 28, 2027',
  daysLeft: 88,
  email: 'maya.torres@example.com',
  phone: '(312) 555-0147',
  hasExecutiveCard: false,
};

export const TRIP = {
  locator: 'KXPQ7M',
  title: 'Chicago to Austin',
  date: 'Fri, Dec 4, 2026',
  countdown: 'Departs in 2 days',
  segments: [
    {
      id: 'ORD-DFW',
      flight: 'AA 2307',
      from: 'ORD', fromCity: 'Chicago',
      to: 'DFW', toCity: 'Dallas/Fort Worth',
      depart: '7:05 AM', arrive: '9:40 AM',
      duration: '2h 35m',
      aircraft: 'Boeing 737 MAX 8',
      cabin: 'Main Cabin', seat: '14C',
      upgradeList: 6, firstSeatsLeft: 2,
    },
    {
      id: 'DFW-AUS',
      flight: 'AA 1931',
      from: 'DFW', fromCity: 'Dallas/Fort Worth',
      to: 'AUS', toCity: 'Austin',
      depart: '11:15 AM', arrive: '12:20 PM',
      duration: '1h 05m',
      aircraft: 'Airbus A321',
      cabin: 'Main Cabin', seat: '9F',
      upgradeList: 2, firstSeatsLeft: 5,
    },
  ],
};

// Austin stays shown on the homepage. Saving one becomes a signal the account agent reuses.
export const AUSTIN_STAYS = [
  {
    id: 'san-jacinto',
    name: 'Hotel San Jacinto',
    area: 'South Congress',
    nightly: 199,
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=900&h=600&fit=crop',
  },
  {
    id: 'lady-bird',
    name: 'The Lady Bird Lake House',
    area: 'Downtown',
    nightly: 234,
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=900&h=600&fit=crop',
  },
  {
    id: 'east-sixth',
    name: 'East Sixth Social',
    area: 'East Austin',
    nightly: 176,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900&h=600&fit=crop',
  },
];

export const AUSTIN_IMAGE = 'https://images.unsplash.com/photo-1531218150217-54595bc2b934?w=1200&h=700&fit=crop';

export const ACTIVITY = [
  { date: 'Nov 18, 2026', posted: 'Posted Nov 19, 2026', desc: 'AUS-ORD', kind: 'Flights', miles: 3010, lp: 3010 },
  { date: 'Nov 15, 2026', posted: 'Posted Nov 15, 2026', desc: 'ORD-AUS', kind: 'Flights', miles: 2870, lp: 2870 },
  { date: 'Nov 02, 2026', posted: 'Posted Nov 09, 2026', desc: 'AAdvantage Hotels℠ · Nashville', kind: 'Hotels', miles: 2240, lp: 2240 },
  { date: 'Oct 27, 2026', posted: 'Posted Oct 28, 2026', desc: 'ORD-LGA', kind: 'Flights', miles: 1960, lp: 1960 },
];

export const PROMOTIONS = [
  {
    id: 'gift',
    tag: { label: 'Expires soon', tone: 'warn' },
    title: 'Give the gift of travel: Save up to 50% on miles',
    body: 'For a limited time, buy or gift up to 500,000 bonus miles through Dec. 2, 11:59 p.m. CT.',
    cta: 'Buy miles',
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=900&h=600&fit=crop',
  },
  {
    id: 'upgrade-2x',
    tag: { label: 'New', tone: 'new' },
    title: 'Earn 2X Loyalty Points on purchased upgrades',
    body: 'Gold members earn double Loyalty Points on paid upgrades for flights through Dec. 31.',
    cta: 'View your trips',
    image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=900&h=600&fit=crop',
  },
  {
    id: 'hotels',
    tag: { label: 'New', tone: 'new' },
    title: 'Up to 10 miles and Loyalty Points per $1 on hotels',
    body: 'Book with AAdvantage Hotels℠ and earn on more than 700,000 properties worldwide.',
    cta: 'Find hotels',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=900&h=600&fit=crop',
  },
];

// Offer pricing used by the agent. LP math: Gold earns 7 LP per $1, doubled by the Dec. upgrade promo.
export const UPGRADE_OFFER = {
  segmentId: 'ORD-DFW',
  price: 265,
  miles: 26000,
  lp: 3710,
  seat: '3A',
};

// Offline behavior from the unified customer profile (Data Cloud in production): channels the website
// never sees. The concierge blends these with on-site signals to choose its opening message.
export const OFFLINE_SIGNALS = [
  { key: 'missed_upgrade', source: 'Flight operations', label: 'Upgrade didn’t clear on AUS to ORD, Nov 18 (was #4 on the list)' },
  { key: 'called_upgrade', source: 'Contact center', label: 'Called reservations Nov 28 about upgrade odds for Friday' },
  { key: 'email_open', source: 'Marketing Cloud email', label: 'Opened “Your path to Platinum” on Dec 1, didn’t click' },
  { key: 'hotel_habit', source: 'AAdvantage Hotels', label: 'Booked a hotel on her last two overnight trips' },
];

export const HOTEL_LP_PER_DOLLAR = 10;
export const HOTEL_NIGHTS = 2;

export const fmt = (n) => n.toLocaleString('en-US');

export const nextTier = (lp) => TIERS.find((t) => t.lp > lp) || null;
export const currentTier = (lp) => [...TIERS].reverse().find((t) => t.lp <= lp) || null;
