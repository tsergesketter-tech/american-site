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
  awardMiles: 42600,
  milesExpire: 'Dec 16, 2028',
  loyaltyPoints: 71500,
  qualificationEnds: 'Feb 28, 2027',
  daysLeft: 74,
  email: 'maya.torres@example.com',
  phone: '(312) 555-0147',
  hasExecutiveCard: false,
};

export const TRIP = {
  locator: 'KXPQ7M',
  title: 'Chicago to Austin',
  date: 'Fri, Dec 18, 2026',
  countdown: 'Departs in 2 days',
  segments: [
    {
      id: 'ORD-DFW',
      flight: 'AA 2245',
      from: 'ORD', fromCity: 'Chicago',
      to: 'DFW', toCity: 'Dallas/Fort Worth',
      depart: '7:05 AM', arrive: '9:50 AM',
      duration: '2h 45m',
      aircraft: 'Boeing 737 MAX 8',
      cabin: 'Main Cabin', seat: '14C',
      upgradeList: 6, firstSeatsLeft: 2,
    },
    {
      id: 'DFW-AUS',
      flight: 'AA 2318',
      from: 'DFW', fromCity: 'Dallas/Fort Worth',
      to: 'AUS', toCity: 'Austin',
      depart: '10:45 AM', arrive: '11:55 AM',
      duration: '1h 10m',
      aircraft: 'Airbus A321',
      cabin: 'Main Cabin Extra', seat: '8C', // paid $39 on Dec 15 (matches the RCS/app trip)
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

// Home trip module: things to do and food for the Austin weekend. Generic, factual descriptions only.
const u = (id) => `https://images.unsplash.com/photo-${id}?w=900&h=600&fit=crop`;
export const AUSTIN_THINGS = [
  { id: 'barton-springs', name: 'Barton Springs Pool', detail: 'Spring-fed pool in Zilker Park, about 10 minutes from downtown.', link: 'Get directions', image: u('1576013551627-0cc20b96c2a7') },
  { id: 'south-congress', name: 'South Congress shops', detail: 'Boutiques, vintage stores and murals just south of the river.', link: 'Explore the area', image: u('1441986300917-64674bd600d8') },
  { id: 'red-river', name: 'Live music on Red River', detail: 'Small venues with bands most nights in the Red River Cultural District.', link: 'See what’s on', image: u('1470229722913-7c0e2dbbafd3') },
];
export const AUSTIN_FOOD = [
  { id: 'east-side-bbq', name: 'Barbecue on the East Side', detail: 'Brisket and ribs, smoked low and slow. Go early on weekends.', link: 'Find barbecue', image: u('1529193591184-b1d58069ecdd') },
  { id: 'soco-texmex', name: 'Tex-Mex on South Congress', detail: 'Enchiladas, queso and margaritas a short walk from the shops.', link: 'Find Tex-Mex', image: u('1565299585323-38d6b0865b47') },
  { id: 'lake-tacos', name: 'Breakfast tacos near Lady Bird Lake', detail: 'Grab a few to go before a walk on the lakeside trail.', link: 'Find breakfast tacos', image: u('1551504734-5ee1c4a1479b') },
];

// Rough travel time from each stay to each saved interest. Deliberately vague, for one connecting line in the concierge.
export const STAY_DISTANCES = {
  'san-jacinto': { 'barton-springs': 'about 10 minutes', 'south-congress': 'a short walk', 'red-river': 'about 10 minutes', 'east-side-bbq': 'about 15 minutes', 'soco-texmex': 'a short walk', 'lake-tacos': 'about 5 minutes' },
  'lady-bird': { 'barton-springs': 'about 10 minutes', 'south-congress': 'about 10 minutes', 'red-river': 'about 5 minutes', 'east-side-bbq': 'about 10 minutes', 'soco-texmex': 'about 10 minutes', 'lake-tacos': 'a short walk' },
  'east-sixth': { 'barton-springs': 'about 15 minutes', 'south-congress': 'about 15 minutes', 'red-river': 'about 5 minutes', 'east-side-bbq': 'a short walk', 'soco-texmex': 'about 15 minutes', 'lake-tacos': 'about 10 minutes' },
};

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
  { key: 'frequent_route', source: 'Flight history', label: 'Flies Chicago to Austin often, 5 trips this year' },
  { key: 'hotel_habit', source: 'AAdvantage Hotels', label: 'Usually books a hotel on overnight trips' },
  { key: 'upgrade_pref', source: 'Flight history', label: 'Requests upgrades on most flights' },
  { key: 'email_open', source: 'Marketing Cloud email', label: 'Opened “Your path to Platinum” this month' },
];

// Co-brand card the concierge recommends, chosen for Maya's profile: short domestic trips, paid bags,
// no AAdvantage card on file. Terms mirror the live Citi application page (Platinum Select, ID 3001).
export const CARD_OFFER = {
  id: 'citi-platinum-select',
  short: 'Platinum Select®',
  product: 'Citi® / AAdvantage® Platinum Select® World Elite Mastercard®',
  bonusMiles: 80000,
  spend: '$3,500 in purchases within the first 4 months',
  spendShort: '$3,500 in 4 months',
  annualFee: '$0 intro annual fee for the first year, then $99',
  offerEnds: 'Feb 28, 2027',
  applyUrl: 'https://online.citi.com/US/nga/cards/application?app=UNSOL&ID=3001&HKOP=21f361b90829fa0bd72e843d78887406a9f4aa73d484468f1a7339b9046f027f&AC=5GAp&partner=AA&cmp=bac_acquire_2501_AADV_CC_AA',
  perks: [
    'First checked bag free on domestic American itineraries',
    '2X miles at restaurants, gas stations and on eligible American purchases',
    '1 Loyalty Point for every eligible mile you earn',
  ],
};

// Loyalty facts the email agent grounds on (unified profile). Fictional.
export const CARD_PROFILE = {
  flightLp12mo: 46800,       // Loyalty Points from flights, last 12 months
  paidBagTrips: 3,           // round trips with a paid first checked bag
  paidBagTotal: 210,         // $35 each way
  chatAt: '9:14 AM',         // when the aa.com conversation happened
};

export const HOTEL_LP_PER_DOLLAR = 10;
export const HOTEL_NIGHTS = 2;

export const fmt = (n) => n.toLocaleString('en-US');

export const nextTier = (lp) => TIERS.find((t) => t.lp > lp) || null;
export const currentTier = (lp) => [...TIERS].reverse().find((t) => t.lp <= lp) || null;
