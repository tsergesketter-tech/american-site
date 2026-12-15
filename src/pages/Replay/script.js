// Contingency replay of the full demo, beat for beat. Every line of copy here matches the live
// surfaces: the site and inbox frames are screenshots of the real pages, and the RCS thread uses
// the live CMS card content and Amy's v17 replies (rcs-agent American.agent).

const S = (n) => `/rp/shots/${n}.jpg`;
const C = (n) => `/rp/cards/${n}.jpg`;

/* ---------------- RCS rich cards (live CMS content, values filled in) ---------------- */

export const CARDS = {
  irop: {
    image: C('american-plane'),
    title: 'Your flight is delayed again',
    body: 'Maya, winter weather in Chicago has delayed AA 2245 again, now to 8:50 AM, so you’d miss your connection to Austin. Travel waiver W-1204 covers your trip, so changing flights costs nothing. I’ve held AA 1457 at 12:30 PM, and your bag will move with you.',
    buttons: [{ label: 'Keep the held flight' }, { label: 'See other options' }],
    chips: ['Am I owed anything?'],
  },
  rebook: {
    image: C('american-plane'),
    title: 'Review your new flight',
    body: 'Maya, I’ve lined up AA 1820, the 10:15 AM nonstop that lands at 1:05 PM. There’s no fare difference under the travel waiver. Take a look before I make the change.',
    buttons: [{ label: 'Review your options', type: 'url' }, { label: 'Keep the held flight' }],
  },
  confirmed: {
    image: C('rebooked-a-777-takeoff'),
    title: 'You’re on AA 1820',
    body: 'Done, Maya. You’re on AA 1820, departing 10:15 AM from gate K4, seat 2A. Your bag has been re-tagged and your updated boarding pass is in the app.',
    buttons: [{ label: 'View trip', type: 'url' }, { label: 'Add to calendar', type: 'cal' }, { label: 'Track my bag', type: 'url' }],
    chips: ['Lounge near my gate'],
  },
  lounge: {
    image: C('recovery-a-admirals-club'),
    title: 'Wait it out at the Admirals Club',
    body: 'Maya, the Admirals Club across from gate H6 in Terminal 3 is a 4-minute walk from H10, with quiet seats, coffee and Wi-Fi. A day pass is $59 in the app, and I’ll text you when boarding starts.',
    buttons: [{ label: 'Directions', type: 'map' }, { label: 'Somewhere to eat' }],
    chips: ['Text me at boarding'],
  },
  food: {
    image: C('wait-food-tortas'),
    title: 'Grab a torta at Tortas Frontera',
    body: 'Maya, Rick Bayless’s Tortas Frontera is in Terminal 3 on the K concourse, about 5 minutes from H10. Hot tortas and good coffee, and I’ll text you when boarding starts.',
    buttons: [{ label: 'Directions', type: 'map' }, { label: 'Lounge instead' }],
    chips: ['Text me at boarding'],
  },
  goodwill: {
    image: C('flex-plane'),
    title: '5,000 miles for the trouble',
    body: 'As a Gold member with two delays on this trip, you qualify for 5,000 AAdvantage miles. They’re award miles to spend, so they don’t count toward Platinum, but this trip still earns your Loyalty Points.',
    buttons: [{ label: 'Accept miles' }, { label: 'No thanks' }],
    chips: ['What can I use them for?'],
  },
  added: {
    image: C('flex-plane'),
    title: '5,000 miles added',
    body: 'Thanks for bearing with us, Maya. Your balance is now 47,600 award miles. Award miles never count toward status.',
    buttons: [{ label: 'See your miles', type: 'url' }],
  },
};

/* ---------------- The RCS thread, in order ---------------- */
// from: 'aa' (American / Amy) or 'me' (Maya). Maya's lines are typed (typed: true) or a tap on a
// card button or chip (tap: true, which iOS sends as a message with the button label).

export const THREAD = [
  { id: 'irop', from: 'aa', card: 'irop' },
  { id: 'q1', from: 'me', typed: true, text: 'If I change flights, do I have to pay the difference? And what happens to the seat I paid for?' },
  { id: 'a1', from: 'aa', text: 'No fare difference. Travel waiver W-1204 covers you for the Chicago weather. On the held 12:30 you keep First on AA 2245 and your Main Cabin Extra seat carries over (12C). The 10:15 nonstop skips the connection: your First upgrade moves with you (2A), and I’d refund the $39 seat you no longer need. I’ve sent the nonstop so you can take a look.' },
  { id: 'rebook', from: 'aa', card: 'rebook' },
  { id: 'confirmed', from: 'aa', card: 'confirmed' },
  { id: 'q2', from: 'me', typed: true, text: 'Ugh, I’ve got a while before this flight. Where’s a good spot to wait?' },
  { id: 'a2', from: 'aa', text: 'You’ve got time before boarding. Here’s my pick near your gate.' },
  { id: 'lounge', from: 'aa', card: 'lounge' },
  { id: 't3', from: 'me', tap: true, text: 'Somewhere to eat' },
  { id: 'a3', from: 'aa', text: 'Good call. Tap Directions and your map will walk you there.' },
  { id: 'food', from: 'aa', card: 'food' },
  { id: 'q4', from: 'me', typed: true, text: 'That’s two delays this morning. Is there anything else you can do?' },
  { id: 'a4', from: 'aa', text: 'I’m sorry, two delays in one morning is a lot.' },
  { id: 'goodwill', from: 'aa', card: 'goodwill' },
  { id: 't5', from: 'me', tap: true, text: 'Accept miles' },
  { id: 'added', from: 'aa', card: 'added' },
  { id: 'a5', from: 'aa', text: 'Done. Safe travels to Austin ✈️' },
  { id: 'q6', from: 'me', typed: true, text: 'Am I still going to make Platinum?' },
  { id: 'a6', from: 'aa', text: 'You are. Your First upgrade and The Lady Bird Lake House add 8,390 Loyalty Points once the trip posts, taking you to about 79,890, so you’ll be Platinum once AA 2245 posts. The 5,000 goodwill miles are yours to spend; award miles don’t count toward status.' },
];

/* ---------------- Acts ---------------- */

export const ACTS = [
  { n: 1, label: 'aa.com', sub: 'The trip email and the concierge' },
  { n: 2, label: 'Inbox', sub: 'The conversation continues by email' },
  { n: 3, label: 'RCS', sub: 'Amy fixes the trip' },
  { n: 4, label: 'Behind the curtain', sub: 'How it works' },
];

/* ---------------- Beats ---------------- */
// view: 'title' | 'desktop' | 'ops' | 'phone' | 'stack'
// phone beats: scene 'lock' | 'thread' | 'app'; upto = last visible THREAD id; app = app screenshot;
// press = a button tapped on the way into this beat ({ item, label } in the thread, or { app: [x, y] }).

const d = (act, id, shot, title, notes = {}, extra = {}) => ({ act, id, view: 'desktop', shot: S(shot), title, ...notes, ...extra });

export const BEATS = [
  {
    act: 0, id: 'cover', view: 'title', title: 'Maya’s trip to Austin',
    kicker: 'American Airlines × Salesforce',
    lines: ['One member, one trip, three channels.', 'Each one knows what happened in the one before.'],
    say: 'Meet Maya Torres. Every December her college friends meet up for Friendsmas, an early Christmas before everyone heads home. This year it’s Austin. One member, one trip, and three channels that each know what happened in the one before.',
  },

  /* ---- Act 1: the trip email, then aa.com ---- */
  d(1, 'inbox-know', '01-inbox', 'Wednesday morning, Maya’s inbox', {
    do: 'Open “Maya, things to know before Austin.”',
    say: 'Maya’s flying to Austin on Friday for Friendsmas: dinner on South Congress, the Trail of Lights Saturday. That’s Priya’s plan right there. Two days out, American sends the pre-trip email.',
  }, { bg: '#f6f8fc' }),
  d(1, 'know-email', '02-know-email', 'Things to know before Austin', {
    say: 'Check-in, the ID rules, bags. Personal, but expected.',
  }, { bg: '#f6f8fc' }),
  d(1, 'know-checklist', '03-know-checklist', 'Her Austin checklist', {
    do: 'Click “Find a stay in Austin.”',
    say: 'One thing she hasn’t sorted out is where she’s staying. The email noticed.',
  }, { bg: '#f6f8fc' }),
  d(1, 'site-lodging', '04-site-lodging', 'aa.com picks up the thread', {
    say: 'aa.com picks up where the email left off: “Looking for lodging, Maya?”, with stays for her exact dates. No search.',
  }),
  d(1, 'site-saved', '05-site-saved', 'She saves a hotel', {
    do: 'Click the heart on The Lady Bird Lake House.',
    say: 'She saves a hotel she likes. Hold on to that.',
  }),
  d(1, 'aadv', '06-aadv-top', 'AAdvantage', {
    do: 'Go to AAdvantage and scroll to the trip card.',
    say: 'She’s Gold, 3,500 Loyalty Points from Platinum, and flying to Austin on Friday.',
  }),
  d(1, 'popup', '08-aadv-popup', 'The concierge notices', {
    do: 'Click Show me my options.',
    say: 'She didn’t ask. The concierge noticed her status gap, her trip, and the hotel she saved two minutes ago.',
  }),
  d(1, 'thinking', '09-chat-thinking', 'Building her options', {
    say: 'It’s working from her trip, her status and what she just did on the site.',
  }),
  d(1, 'options', '10-chat-options', 'Options for this trip', {
    say: 'The bundle: First on AA 2245 plus The Lady Bird Lake House. $733, and 8,390 Loyalty Points. That gets her to Platinum.',
  }),
  d(1, 'options-2', '11-chat-options-2', 'Options for this trip', {
    do: 'Open “Why I’m suggesting this.”',
    say: 'Or either one on its own.',
  }),
  d(1, 'why', '12-chat-why', 'Why I’m suggesting this', {
    do: 'Click Choose on the bundle.',
    say: 'Real-time behavior plus what we already know about her, unified in Data 360.',
  }),
  d(1, 'checkout', '13-chat-checkout', 'Checkout, in the chat', {
    do: 'Click Pay $733.00.',
    say: 'Checkout happens right in the conversation. Saved card, nothing charged until she pays.',
  }),
  d(1, 'paid', '14-chat-paid', 'You’re set, Maya', {
    do: 'Click Keep Platinum next year.',
    say: 'Once AA 2245 posts, she’s AAdvantage Platinum.',
  }),
  d(1, 'citi', '15-chat-citi', 'Keep Platinum next year', {
    do: 'Click Email me this offer.',
    say: 'Most people don’t apply for a credit card in the middle of booking. So it offers to send it, with her numbers worked out.',
  }),
  d(1, 'sending', '16-chat-sending', 'Email me this offer', {
    say: 'It writes up the card with her numbers.',
  }),
  d(1, 'sent', '17-chat-sent', 'Sent', {
    do: 'Open the inbox.',
    say: 'Sent. And when she replies, it picks up right where they left off.',
  }),

  /* ---- Act 2: inbox ---- */
  d(2, 'inbox-offer', '18-inbox-offer', 'The offer lands', {
    do: 'Click the card offer email.',
    say: 'Same concierge, now in her inbox.',
  }, { bg: '#f6f8fc' }),
  d(2, 'offer-open', '19-offer-open', 'Her numbers, not a blast', {
    say: 'A note from the concierge above the designed email: 46,800 Loyalty Points from flights, 28,200 short. $210 in bag fees. It isn’t a blast. It’s her math.',
  }, { bg: '#f6f8fc' }),
  d(2, 'offer-email', '20-offer-email', 'The offer', {
    say: '80,000 bonus miles, $0 intro annual fee.',
  }, { bg: '#f6f8fc' }),
  d(2, 'offer-replies', '21-offer-replies', 'She replies like it’s any email', {
    do: 'Click “Would this help me keep Platinum?”',
  }, { bg: '#f6f8fc' }),
  d(2, 'reply-draft', '22-reply-draft', 'She replies like it’s any email', {
    do: 'Click Send.',
  }, { bg: '#f6f8fc' }),
  d(2, 'reply-sent', '23-reply-sent', 'Message sent', {
    say: 'She replies like it’s any email. Agentforce reads it, knows who she is, and answers in the thread.',
  }, { bg: '#f6f8fc' }),
  d(2, 'answer-arrived', '24-answer-arrived', 'The concierge answers', {
    do: 'Click the new reply.',
  }, { bg: '#f6f8fc' }),
  d(2, 'answer-open', '25-answer-open', 'Short answer: yes', {
    say: 'Short answer: yes, for the way she flies. Keeping Platinum, the $99, the bonus, how she’d use it. All from her account.',
  }, { bg: '#f6f8fc' }),
  d(2, 'answer-end', '26-answer-end', 'Short answer: yes', {
    do: 'Click Yes, send me the link, then Send.',
  }, { bg: '#f6f8fc' }),
  d(2, 'link-arrived', '27-link-arrived', 'Here you go, Maya', {
    do: 'Click the new reply.',
  }, { bg: '#f6f8fc' }),
  d(2, 'link-open', '28-link-open', 'Her personal application link', {
    say: 'A personal application link with the 80,000-mile offer applied. Once she’s approved, Loyalty Points count toward Platinum from her first purchase.',
  }, { bg: '#f6f8fc' }),

  /* ---- Act 3: RCS ---- */
  {
    act: 3, id: 'friday', view: 'title', title: 'Friday, 6:40 AM',
    kicker: 'Chicago O’Hare · heavy snow',
    lines: ['Weather delays AA 2245 again.', 'Maya hasn’t opened the app. American texts her first.'],
    say: 'Fast forward to Friday, 6:40 in the morning. Maya’s at O’Hare, the one weekend a year with her friends is today, and Chicago weather has other plans.',
  },
  {
    act: 3, id: 'ops', view: 'ops', title: 'Customer Operations',
    do: 'Click Delay AA 2245 to 8:50 AM.',
    say: 'Operations posts the delay. Watch what the platform does with it.',
  },
  {
    act: 3, id: 'ops-run', view: 'ops', run: true, title: 'Customer Operations',
    say: 'Delay posted, connections checked, her context from Data 360, the waiver applied, and the text goes out before she asks.',
  },
  {
    act: 3, id: 'lock', view: 'phone', scene: 'lock', title: 'Maya’s phone', time: '6:40',
    caption: ['Fri, Dec 18 · 6:40 AM', 'American texts her first'],
    say: 'No app, no hold music. A text from American.',
  },
  {
    act: 3, id: 'irop', view: 'phone', scene: 'thread', upto: 'irop', title: 'The delay card', time: '6:40',
    caption: ['RCS Business Messaging', 'The delay, the waiver, a held flight'],
    say: 'She hasn’t asked anything yet. We already held her a flight.',
  },
  {
    act: 3, id: 'q1', view: 'phone', scene: 'thread', upto: 'q1', title: 'Maya asks', time: '6:41',
    caption: ['Maya asks in her own words', 'Amy is American’s Agentforce agent'],
    do: 'Type: If I change flights, do I have to pay the difference? And what happens to the seat I paid for?',
  },
  {
    act: 3, id: 'a1', view: 'phone', scene: 'thread', upto: 'rebook', title: 'Amy answers', time: '6:41',
    caption: ['Amy knows what she bought', 'The First upgrade moves with her'],
    say: 'She bought that upgrade on aa.com on Wednesday. Amy knows, and it comes with her.',
  },
  {
    act: 3, id: 'app-rebook', view: 'phone', scene: 'app', app: S('app-rebook'), upto: 'rebook',
    press: { item: 'rebook', label: 'Review your options' }, title: 'Into the American app', time: '6:42',
    caption: ['One tap into the app', 'Trip KXPQ7M, waiver applied'],
    do: 'Tap Review your options.',
    say: 'One tap and she’s in the app, on her trip, with the waiver already applied.',
  },
  {
    act: 3, id: 'app-options', view: 'phone', scene: 'app', app: S('app-rebook-options'), upto: 'rebook', title: 'Choose a new flight', time: '6:42',
    caption: ['The nonstop, preselected', '$0 fare difference'],
    say: 'The nonstop is preselected. Her First seat moves to 2A and the $39 seat she no longer needs is refunded.',
  },
  {
    act: 3, id: 'app-rebooked', view: 'phone', scene: 'app', app: S('app-rebooked'), upto: 'rebook',
    press: { app: [0.5, 0.94] }, title: 'You’re rebooked', time: '6:42',
    caption: ['Rebooked on AA 1820', 'Gate K4 · seat 2A · First'],
    do: 'Tap Confirm change.',
    say: 'Done. And the confirmation goes back to Messages.',
  },
  {
    act: 3, id: 'confirmed', view: 'phone', scene: 'thread', upto: 'confirmed', title: 'Back in Messages', time: '6:43',
    caption: ['The thread stays in sync', 'Boarding pass updated'],
    say: 'Back in the thread: she’s on AA 1820, gate K4, seat 2A, and her bag is re-tagged.',
  },
  {
    act: 3, id: 'app-trip', view: 'phone', scene: 'app', app: S('app-trip'), upto: 'confirmed',
    press: { item: 'confirmed', label: 'View trip' }, title: 'Trip details', time: '6:43',
    caption: ['Same trip, every surface', 'The app already knows'],
    do: 'Tap View trip.',
  },
  {
    act: 3, id: 'q2', view: 'phone', scene: 'thread', upto: 'lounge', title: 'Make the wait better', time: '6:44',
    caption: ['Make the wait better', 'Admirals Club, 4 minutes from H10'],
    do: 'Type: Ugh, I’ve got a while before this flight. Where’s a good spot to wait?',
  },
  {
    act: 3, id: 't3', view: 'phone', scene: 'thread', upto: 'food', title: 'Somewhere to eat', time: '6:45',
    caption: ['Or somewhere to eat', 'Tortas Frontera, Terminal 3'],
    do: 'Tap Somewhere to eat.',
  },
  {
    act: 3, id: 'q4', view: 'phone', scene: 'thread', upto: 'goodwill', title: 'Two delays', time: '6:46',
    caption: ['Goodwill, by policy', 'Gold · two delays · GW-GOLD-2X'],
    do: 'Type: That’s two delays this morning. Is there anything else you can do?',
    say: 'That’s a goodwill rule, by tier. Platinum would get 7,500. Amy applies the policy; she doesn’t make it up.',
  },
  {
    act: 3, id: 't5', view: 'phone', scene: 'thread', upto: 'a5', title: 'Accept miles', time: '6:46',
    caption: ['5,000 miles added', '42,600 → 47,600'],
    do: 'Tap Accept miles.',
  },
  {
    act: 3, id: 'app-miles', view: 'phone', scene: 'app', app: S('app-miles'), upto: 'a5',
    press: { item: 'added', label: 'See your miles' }, title: 'Miles', time: '6:47',
    caption: ['Already in her account', 'Goodwill · GW-GOLD-2X · +5,000'],
    do: 'Tap See your miles.',
  },
  {
    act: 3, id: 'q6', view: 'phone', scene: 'thread', upto: 'a6', title: 'Am I still going to make Platinum?', time: '6:47',
    caption: ['Back to Wednesday', 'About 79,890 Loyalty Points'],
    do: 'Type: Am I still going to make Platinum?',
    say: 'And it ties back to Wednesday: the upgrade and hotel she bought on aa.com get her to Platinum once this trip posts.',
  },

  /* ---- Act 4 ---- */
  {
    act: 4, id: 'stack', view: 'stack', title: 'Behind the curtain',
    say: 'One profile in Data 360. One agent, written once, reasoning over the policy. And the same messaging API that sent the delay alert carries every card Amy sends.',
  },
  {
    act: 4, id: 'close', view: 'title', title: 'Maya’s on the 10:15 nonstop.',
    kicker: 'Austin, 1:05 PM',
    lines: ['First, seat 2A. 5,000 miles for the trouble.', 'And Platinum once AA 2245 posts.'],
    say: 'She never called. She never waited in a line. She lands at 1:05, hours before dinner on South Congress. Every channel knew what happened in the one before.',
  },
];

export const actStart = (n) => BEATS.findIndex((b) => b.act === n);
