import React, { useEffect, useRef, useState } from 'react';
import { useMember } from '../../context/MemberContext';
import CardOfferEmail, { LinkCard } from './CardOfferEmail';
import { SUBJECT, BRAND, AGENT, messageFor, offerMessage, nextAgentKind, REPLY_MS } from './emailAgent';

const OFFER_ARRIVAL_MS = 3000; // concierge click on aa.com → email lands, like real delivery
import * as G from './GmailIcons';
import { TRIP } from '../AAdvantage/data';
import './gmail.css';

// Gmail simulator: Maya's inbox after she asks the aa.com concierge to email her about the card.
// The thread opens with the AAdvantage marketing email; Maya replies to it and the concierge answers in
// the same thread (scripted in emailAgent.js). Pending deliveries persist in member state, so a reply
// still lands if the presenter leaves the page mid-wait.

const MAYA_PHOTO = '/people/maya.jpg';
const DAY = 'Wed, Dec 16, 2026';

const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const ago = (t) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 1) return 'now';
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  return `${h} hour${h === 1 ? '' : 's'} ago`;
};
const rich = (s) => s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p));

// The rest of Maya's inbox. Fictional senders and content.
const OTHER_ROWS = [
  { id: 'trip', from: 'American Airlines', email: 'no-reply@info.email.aa.com', subject: `Your trip confirmation (${TRIP.locator})`, snippet: `Chicago to Austin · ${TRIP.date} · AA 2245 departs ORD 7:05 AM. Check in opens 24 hours before departure.`, time: '8:02 AM', unread: true, label: 'Travel' },
  { id: 'cal', from: 'Google Calendar', email: 'calendar-notification@google.com', subject: 'Reminder: AA 2245 ORD → DFW, AA 2318 DFW → AUS', snippet: 'Fri Dec 18, 2026 7:05am – 11:55am (CST) · Maya Torres', time: '7:30 AM',
    body: ['**Flight to Austin (AA 2245 / AA 2318)**', 'Friday, December 18, 2026 · 7:05am – 11:55am (Central Time)', 'O’Hare International Airport (ORD), Terminal 3', 'Confirmation: KXPQ7M · Seats 14C and 8C', 'Reminder: 2 days before. You’re receiving this email because you set a reminder for this event in Google Calendar.'] },
  { id: 'priya', from: 'Priya Shah', email: 'priya.shah@example.com', subject: 'Re: Austin dinner Friday?', snippet: 'Yes! Let’s do 8pm on South Congress. I’ll grab a table for four, text me when you land.', time: 'Dec 15', unread: true, star: true,
    body: ['Yes! Let’s do 8pm on South Congress. I’ll grab a table for four, text me when you land.', 'Dev and Sam are in too. Sam wants tacos, I’m voting for the patio place we went to last spring, so we may have to arm wrestle.', 'So excited you’re finally coming down!', 'P'] },
  { id: 'path', from: 'American Airlines AAdvantage', email: 'AAdvantage@loyalty.ms.aa.com', subject: 'Maya, your path to Platinum', snippet: 'You’re a few thousand Loyalty Points from AAdvantage Platinum®. Here are a few ways to get there.', time: 'Dec 15',
    body: ['Hello, Maya,', 'You’re closer than you think to **AAdvantage Platinum®** status. Every flight, hotel stay, car rental and eligible card purchase earns Loyalty Points.', '• Fly American and our oneworld® partners\n• Book hotels and cars through AAdvantage Hotels™ and Cars\n• Shop through the AAdvantage eShopping℠ portal\n• Earn on everyday spending with a Citi® / AAdvantage® card', 'Track your progress any time on aa.com or in the American app.', 'American Airlines AAdvantage®'] },
  { id: 'hotel', from: 'Hotel San Jacinto', email: 'stay@hotelsanjacinto.example.com', subject: 'Your South Congress stay is almost here', snippet: 'We can’t wait to welcome you, Maya. Early check-in requests can be made by replying to this email.', time: 'Dec 15', label: 'Travel',
    body: ['Hi Maya,', 'We can’t wait to welcome you to South Congress. Your room is booked for **Fri, Dec 18 – Sun, Dec 20**.', 'Check-in is from 3:00 PM. If you’re arriving earlier, reply to this email and we’ll do our best to have your room ready. Bags can be dropped at the front desk any time.', 'The pool bar is open until 10 PM, and our team is happy to point you to the best live music on the street that night.', 'See you soon,\nThe Hotel San Jacinto team'] },
  { id: 'lib', from: 'Chicago Public Library', email: 'notices@library.example.org', subject: 'Your hold is ready for pickup', snippet: 'An item you requested is ready at the Lincoln Park branch through Dec 22.', time: 'Dec 14',
    body: ['Dear Maya Torres,', 'The following item is ready for pickup at **Lincoln Park Branch**:', '“The Overstory” by Richard Powers', 'It will be held for you through Tuesday, December 22. Bring your library card or photo ID.', 'Chicago Public Library'] },
  { id: 'kim', from: 'Kim Alvarez', email: 'kim.alvarez@example.com', subject: 'Q4 offsite deck, final', snippet: 'Attached the final version. Thanks everyone for the edits this week, see you in Austin.', time: 'Dec 14', attach: 'Q4 offsite.pdf', label: 'Work',
    body: ['Hi all,', 'Attached the final version. Thanks everyone for the edits this week, see you in Austin.', 'Agenda is on slide 3. We kick off Friday at 2 PM at the venue, so if you’re flying in that morning you’ll have time to drop bags first.', 'Kim'] },
  { id: 'ventra', from: 'Ventra', email: 'receipts@ventra.example.com', subject: 'Your Ventra receipt', snippet: 'Thanks for your purchase. Transit value added: $20.00.', time: 'Dec 13', label: 'Receipts',
    body: ['Thanks for your purchase.', '**Transit value added:** $20.00\n**Card:** Ventra card ending 4471\n**Date:** Dec 13, 2026, 8:12 AM', 'Your new balance is $26.25. Manage your account at ventrachicago.com.'] },
  { id: 'morning', from: 'The Morning Brief', email: 'hello@morningbrief.example.com', subject: 'Five things to know this week', snippet: 'Good morning. Here’s what we’re watching as the holidays approach.', time: 'Dec 13',
    body: ['Good morning. Here’s what we’re watching as the holidays approach.', '**1. Holiday travel peaks.** Airports expect one of their busiest weeks of the year. Leave extra time.', '**2. Rates hold steady.** Economists expect no change at this month’s meeting.', '**3. Snow in the forecast.** The Midwest could see its first real snowfall by the weekend.', '**4. Gift guides are here.** Our picks under $50 are below.', '**5. One good read.** Why everyone’s suddenly into long-distance walking.'] },
  { id: 'run', from: 'Lakefront Runners Club', email: 'club@lakefrontrunners.example.org', subject: 'Saturday 10K moved to 8 AM', snippet: 'Heads up, the start time moved up an hour because of the forecast.', time: 'Dec 12',
    body: ['Heads up, the start time moved up an hour because of the forecast.', 'We’ll meet at the Fullerton Ave. lakefront entrance at **7:45 AM** for an 8:00 start. Coffee after at the usual spot.', 'Layer up and see you out there!'] },
  { id: 'li', from: 'LinkedIn', email: 'messages-noreply@linkedin.com', subject: 'You appeared in 14 searches this week', snippet: 'See who’s looking at your profile and how you compare.', time: 'Dec 11',
    body: ['Maya, you appeared in 14 searches this week.', 'People from 6 companies found you through searches for titles like “Product Marketing Manager.”', 'See all searches →'] },
];
const LABEL_COLORS = { Travel: '#16a765', Receipts: '#4986e7', Work: '#f691b2' };
const LETTER_COLORS = ['#5f6368', '#1a73e8', '#188038', '#a142f4', '#e37400', '#d93025'];

const NAV = [
  { id: 'inbox', label: 'Inbox', icon: G.Inbox },
  { id: 'starred', label: 'Starred', icon: G.StarO },
  { id: 'snoozed', label: 'Snoozed', icon: G.Clock },
  { id: 'sent', label: 'Sent', icon: G.SendO },
  { id: 'drafts', label: 'Drafts', icon: G.Draft, count: 2 },
  { id: 'purchases', label: 'Purchases', icon: G.Bag },
  { id: 'more', label: 'More', icon: G.Down },
];

const Avatar = ({ who, size = 40 }) =>
  who === 'me'
    ? <img src={MAYA_PHOTO} alt="" className="gm-av" style={{ width: size, height: size }} />
    : <img src="/irop/aa-logo.png" alt="" className="gm-av is-brand" style={{ width: size, height: size }} />;

// Icon button with a Gmail-style tooltip (data-tip, styled in gmail.css).
const IconBtn = ({ label, icon: Ico, onClick, className = '', pressed }) => (
  <button type="button" className={`gm-ib ${className}`} aria-label={label} data-tip={label} onClick={onClick} aria-pressed={pressed}>
    <Ico />
  </button>
);

const Sparkle = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <defs><linearGradient id="gm-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a73e8" /><stop offset=".6" stopColor="#8e5cf7" /><stop offset="1" stopColor="#e8618c" /></linearGradient></defs>
    <path fill="url(#gm-gem)" d="M12 2c.4 4.9 5.1 9.6 10 10-4.9.4-9.6 5.1-10 10-.4-4.9-5.1-9.6-10-10 4.9-.4 9.6-5.1 10-10z" />
  </svg>
);

const Verified = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-label="Verified sender" role="img">
    <path fill="#0b57d0" d="M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12z" />
    <path fill="#fff" d="M10.09 16.72l-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48z" />
  </svg>
);

const senderOf = (entry, ctx) =>
  entry.from === 'me'
    ? { name: `${ctx.member.firstName} ${ctx.member.lastName}`, email: ctx.member.email }
    : messageFor(entry.kind, ctx).sender;

/* ---------------- message bodies ---------------- */

const Signature = () => (
  <div className="gm-sig">
    <img src="/irop/aa-logo.png" alt="" className="w-8 h-8 rounded" />
    <div>
      <p className="font-semibold text-[#00205b]">AAdvantage<sup>®</sup> Concierge</p>
      <p>American Airlines · Reply any time, I’ll pick it up here</p>
      <p className="gm-powered">Powered by Salesforce Agentforce</p>
    </div>
  </div>
);

// Gmail's "Show trimmed content" button, revealing the quoted previous message.
const Quoted = ({ prev, ctx }) => {
  const [open, setOpen] = useState(false);
  if (!prev) return null;
  const sender = senderOf(prev, ctx);
  const text = prev.from === 'me' ? prev.text : messageFor(prev.kind, ctx).snippet;
  return (
    <>
      <button type="button" className="gm-trim" aria-label={open ? 'Hide trimmed content' : 'Show trimmed content'} aria-expanded={open} onClick={() => setOpen(!open)}>
        <G.More className="w-4 h-4 rotate-90" />
      </button>
      {open && (
        <div className="gm-quote">
          <p>On {DAY} at {clock(prev.at)} {sender.name} &lt;{sender.email}&gt; wrote:</p>
          <blockquote>{text}</blockquote>
        </div>
      )}
    </>
  );
};

const ReplyBody = ({ msg, ctx, prev }) => (
  <div className="gm-body">
    {msg.paragraphs.map((p) => <p key={p}>{rich(p)}</p>)}
    {msg.kind === 'link' && <LinkCard ctx={ctx} />}
    {msg.after?.map((p) => <p key={p}>{p}</p>)}
    <Signature />
    <Quoted prev={prev} ctx={ctx} />
  </div>
);

const MeBody = ({ text, prev, ctx }) => (
  <div className="gm-body">
    {text.split('\n').map((p, i) => <p key={i}>{p}</p>)}
    <p>{ctx.member.firstName}</p>
    <Quoted prev={prev} ctx={ctx} />
  </div>
);

/* ---------------- thread view ---------------- */

const MessageHead = ({ entry, msg, open, onToggle, ctx, starred, onStar, onReply }) => {
  const me = entry.from === 'me';
  const sender = senderOf(entry, ctx);
  return (
    <div className={`gm-mh ${open ? '' : 'is-collapsed'} ${entry.unread ? 'is-unread' : ''}`} onClick={onToggle} role="button" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}
      aria-expanded={open}>
      <Avatar who={me ? 'me' : 'brand'} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="gm-mh-name">{me && !open ? 'me' : sender.name}</span>
          {!me && sender.verified && <Verified />}
          {open && <span className="gm-mh-mail">&lt;{sender.email}&gt;</span>}
          {open && entry.kind === 'offer' && (
            <a href="#unsubscribe" className="gm-unsub" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>Unsubscribe</a>
          )}
        </div>
        {open ? (
          <p className="gm-mh-to">to {me ? AGENT.name : 'me'} <G.Down className="w-4 h-4 inline -mt-0.5" /></p>
        ) : (
          <p className="gm-mh-snip">{me ? entry.text : msg.snippet}</p>
        )}
      </div>
      <div className="gm-mh-r">
        <span>{clock(entry.at)}{open ? ` (${ago(entry.at)})` : ''}</span>
        {open && (
          <span className="flex items-center" onClick={(e) => e.stopPropagation()}>
            <IconBtn label={starred ? 'Starred' : 'Not starred'} icon={starred ? G.Star : G.StarO} onClick={onStar} pressed={starred} className={starred ? 'is-star' : ''} />
            <IconBtn label="Add reaction" icon={G.Smile} />
            <IconBtn label="Reply" icon={G.Reply} onClick={onReply} />
            <IconBtn label="More" icon={G.More} />
          </span>
        )}
      </div>
    </div>
  );
};

const Composer = ({ value, onChange, onSend, onDiscard }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  return (
    <div className="gm-compose" id="gm-composer">
      <Avatar who="me" />
      <div className="gm-compose-box">
        <div className="gm-compose-to">
          <span className="gm-compose-kind"><G.Reply className="w-4 h-4" /><G.Down className="w-4 h-4" /></span>
          <span className="gm-chip-to"><img src="/irop/aa-logo.png" alt="" />{AGENT.name}</span>
        </div>
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onSend(); } }}
          rows={4}
          aria-label={`Reply to ${AGENT.name}`}
        />
        <div className="gm-compose-bar">
          <span className="gm-send">
            <button type="button" onClick={onSend} disabled={!value.trim()}>Send</button>
            <span className="gm-send-dd" aria-hidden="true"><G.Down className="w-4 h-4" /></span>
          </span>
          <span className="flex items-center ml-2">
            <IconBtn label="Formatting options" icon={G.Format} />
            <IconBtn label="Attach files" icon={G.Attach} />
            <IconBtn label="Insert link" icon={G.Link} />
            <IconBtn label="Insert emoji" icon={G.Smile} />
          </span>
          <span className="flex-1" />
          <IconBtn label="Discard draft" icon={G.Trash} onClick={onDiscard} />
        </div>
      </div>
    </div>
  );
};

const Toolbar = ({ onBack, pos, onUnread }) => (
  <div className="gm-toolbar">
    <IconBtn label="Back to Inbox" icon={G.Back} onClick={onBack} />
    <IconBtn label="Archive" icon={G.Archive} />
    <IconBtn label="Report spam" icon={G.Report} />
    <IconBtn label="Delete" icon={G.Trash} />
    <span className="gm-sep" />
    <IconBtn label="Mark as unread" icon={G.Mail} onClick={onUnread || onBack} />
    <IconBtn label="Snooze" icon={G.Clock} />
    <span className="gm-sep" />
    <IconBtn label="Move to" icon={G.Label} />
    <IconBtn label="More" icon={G.More} />
    <span className="flex-1" />
    <span className="text-xs text-[#5f6368] mr-2">{pos} of 2,184</span>
    <IconBtn label="Newer" icon={G.ChevL} />
    <IconBtn label="Older" icon={G.ChevR} />
  </div>
);

const ThreadView = ({ ctx, thread, expanded, setExpanded, draft, setDraft, onSend, waiting, onBack, onUnread, onOpenMsg }) => {
  const [stars, setStars] = useState({});
  const last = thread[thread.length - 1];
  // Gmail opens the newest message you've read; unread replies wait, collapsed and bold, until clicked.
  const latestRead = [...thread].reverse().find((t) => !t.unread);
  const isOpen = (t) => expanded[t.id] ?? t.id === latestRead?.id;
  const lastMsg = last.from !== 'me' ? messageFor(last.kind, ctx) : null;
  const smart = !waiting && draft === null && !last.unread && isOpen(last) && lastMsg?.smartReplies?.length ? lastMsg.smartReplies : [];
  const reply = () => setDraft((d) => d ?? '');
  return (
    <div>
      <Toolbar onBack={onBack} onUnread={onUnread} pos={1} />
      <div className="gm-thread">
        <div className="gm-subject">
          <h1>{SUBJECT}</h1>
          <span className="gm-label">Inbox <span aria-hidden="true">×</span></span>
          <span className="flex-1" />
          <IconBtn label="Print all" icon={G.Print} />
          <IconBtn label="In new window" icon={G.Open} />
        </div>

        {thread.map((entry, i) => {
          const msg = entry.from === 'me' ? null : messageFor(entry.kind, ctx);
          const open = isOpen(entry);
          const toggle = () => {
            if (entry.unread) {
              // Keep what's already open where it is, then open the new reply.
              setExpanded((x) => ({ ...x, ...(latestRead ? { [latestRead.id]: isOpen(latestRead) } : {}), [entry.id]: true }));
              onOpenMsg(entry.id);
            } else {
              setExpanded((x) => ({ ...x, [entry.id]: !open }));
            }
          };
          const prev = thread[i - 1];
          return (
            <article key={entry.id} id={`msg-${entry.id}`} className={`gm-msg ${open ? 'is-open' : ''} ${i > 0 ? 'is-new' : ''}`}>
              <MessageHead entry={entry} msg={msg} open={open} onToggle={toggle} ctx={ctx}
                starred={!!stars[entry.id]} onStar={() => setStars((x) => ({ ...x, [entry.id]: !x[entry.id] }))} onReply={reply} />
              {open && (
                <div className="gm-msg-body">
                  {entry.from === 'me' && <MeBody text={entry.text} prev={prev} ctx={ctx} />}
                  {entry.kind === 'offer' && (
                    <div className="gm-html"><CardOfferEmail ctx={ctx} intro={msg.intro} onReply={reply} /></div>
                  )}
                  {msg?.paragraphs && <ReplyBody msg={msg} ctx={ctx} prev={prev} />}
                </div>
              )}
            </article>
          );
        })}

        {draft !== null ? (
          <Composer value={draft} onChange={setDraft} onSend={onSend} onDiscard={() => setDraft(null)} />
        ) : (
          <div className="gm-replies">
            {smart.length > 0 && (
              <div className="gm-smart" aria-label="Suggested replies">
                {smart.map((s) => (
                  <button key={s.label} type="button" onClick={() => setDraft(s.text)}><Sparkle /> {s.label}</button>
                ))}
              </div>
            )}
            <div className="flex gap-3">
              <button type="button" className="gm-rf" onClick={reply}><G.Reply className="w-5 h-5" /> Reply</button>
              <button type="button" className="gm-rf"><G.Forward className="w-5 h-5" /> Forward</button>
              <button type="button" className="gm-rf is-icon" aria-label="Add reaction" data-tip="Add reaction"><G.Smile className="w-5 h-5" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Branded itinerary email for the Austin trip, built from the same trip data as aa.com.
const TripEmail = () => (
  <div className="gm-trip">
    <div className="gm-trip-head">
      <img src="/logos/logo-american-short-header.png" alt="American Airlines" />
      <span>Confirmation code <b>{TRIP.locator}</b></span>
    </div>
    <div className="gm-trip-hero">
      <p className="gm-trip-k">Your trip is confirmed</p>
      <p className="gm-trip-t">{TRIP.title}</p>
      <p className="gm-trip-d">{TRIP.date} · {TRIP.countdown}</p>
    </div>
    {TRIP.segments.map((seg) => (
      <div key={seg.id} className="gm-trip-seg">
        <div className="gm-trip-fl"><b>{seg.flight}</b><span>{seg.aircraft}</span></div>
        <div className="gm-trip-route">
          <div><b>{seg.from}</b><span>{seg.depart}</span><small>{seg.fromCity}</small></div>
          <div className="gm-trip-line"><span>{seg.duration}</span></div>
          <div className="text-right"><b>{seg.to}</b><span>{seg.arrive}</span><small>{seg.toCity}</small></div>
        </div>
        <div className="gm-trip-meta"><span>Passenger <b>Maya Torres</b></span><span>{seg.cabin}</span><span>Seat <b>{seg.seat}</b></span></div>
      </div>
    ))}
    <div className="gm-trip-foot">
      <p>Check in opens 24 hours before departure on aa.com or in the American app. Your first checked bag fee applies to this Main Cabin ticket.</p>
      <span className="gm-trip-btn">Manage trip</span>
    </div>
  </div>
);

// Read-only view for the rest of the inbox.
const SimpleView = ({ row, onBack }) => (
  <div>
    <Toolbar onBack={onBack} pos={OTHER_ROWS.indexOf(row) + 2} />
    <div className="gm-thread">
      <div className="gm-subject">
        <h1>{row.subject}</h1>
        <span className="gm-label">Inbox <span aria-hidden="true">×</span></span>
      </div>
      <article className="gm-msg is-open">
        <div className="gm-mh">
          <span className="gm-av is-letter" style={{ width: 40, height: 40, background: LETTER_COLORS[OTHER_ROWS.indexOf(row) % LETTER_COLORS.length] }}>{row.from[0]}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5"><span className="gm-mh-name">{row.from}</span><span className="gm-mh-mail">&lt;{row.email}&gt;</span></div>
            <p className="gm-mh-to">to me <G.Down className="w-4 h-4 inline -mt-0.5" /></p>
          </div>
          <div className="gm-mh-r"><span>{row.time}</span></div>
        </div>
        <div className="gm-msg-body">
          {row.id === 'trip' ? <TripEmail /> : (
            <div className="gm-body">
              {(row.body || [row.snippet]).map((p) => <p key={p}>{p.split('\n').map((l, i) => <React.Fragment key={i}>{i > 0 && <br />}{rich(l)}</React.Fragment>)}</p>)}
            </div>
          )}
        </div>
      </article>
    </div>
  </div>
);

/* ---------------- inbox list ---------------- */

const Row = ({ from, count, subject, snippet, time, unread, star, attach, label, fresh, onOpen }) => (
  <div className={`gm-row ${unread ? 'is-unread' : ''} ${fresh ? 'is-fresh' : ''}`} onClick={onOpen} role="button" tabIndex={0}
    onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}>
    <span className="gm-row-ic"><G.Checkbox className="w-[18px] h-[18px]" /></span>
    <span className={`gm-row-ic ${star ? 'is-star' : ''}`}><G.StarO className="w-[18px] h-[18px]" /></span>
    <span className="gm-row-from">{from}{count > 1 && <span className="gm-row-count">{count}</span>}</span>
    <span className="gm-row-main">
      {label && <span className="gm-row-label" style={{ background: `${LABEL_COLORS[label]}33` }}>{label}</span>}
      <span className="gm-row-subj">{subject}</span>
      <span className="gm-row-snip"> - {snippet}</span>
      {attach && <span className="gm-row-att"><G.Attach className="w-3.5 h-3.5" /> {attach}</span>}
    </span>
    <span className="gm-row-time">{time}</span>
    <span className="gm-row-acts" aria-hidden="true">
      <G.Archive className="w-5 h-5" /><G.Trash className="w-5 h-5" /><G.Mail className="w-5 h-5" /><G.Clock className="w-5 h-5" />
    </span>
  </div>
);

const Tabs = () => (
  <div className="gm-tabs" role="tablist">
    <button type="button" role="tab" aria-selected="true" className="is-on"><G.Inbox className="w-5 h-5" /> Primary</button>
    <button type="button" role="tab" aria-selected="false"><G.Tag className="w-5 h-5" /> Promotions <span className="gm-tab-badge is-green">3 new</span></button>
    <button type="button" role="tab" aria-selected="false"><G.People className="w-5 h-5" /> Social</button>
    <button type="button" role="tab" aria-selected="false"><G.InfoO className="w-5 h-5" /> Updates <span className="gm-tab-badge is-orange">4 new</span></button>
  </div>
);

const ListView = ({ ctx, inbox, fresh, onOpen, onOther }) => {
  const last = inbox.thread[inbox.thread.length - 1];
  const lastSnippet = last ? (last.from === 'me' ? last.text : messageFor(last.kind, ctx).snippet) : '';
  const meIn = inbox.thread.some((t) => t.from === 'me');
  const from = !meIn ? BRAND.name : last.from === 'me' ? 'AAdvantage, me' : 'me, AAdvantage Concierge';
  return (
    <div>
      <div className="gm-toolbar">
        <span className="gm-ib"><G.Checkbox className="w-[18px] h-[18px]" /></span>
        <IconBtn label="Refresh" icon={G.Refresh} />
        <IconBtn label="More" icon={G.More} />
        <span className="flex-1" />
        <span className="text-xs text-[#5f6368] mr-2">1–50 of 2,184</span>
        <IconBtn label="Newer" icon={G.ChevL} />
        <IconBtn label="Older" icon={G.ChevR} />
      </div>
      <Tabs />
      <div className="gm-rows">
        {last && (
          <Row
            from={from}
            count={inbox.thread.length}
            subject={SUBJECT}
            snippet={lastSnippet}
            time={clock(last.at)}
            unread={!inbox.read}
            fresh={fresh}
            onOpen={onOpen}
          />
        )}
        {OTHER_ROWS.map((r) => <Row key={r.id} {...r} onOpen={() => onOther(r)} />)}
      </div>
    </div>
  );
};

/* ---------------- desktop notification ---------------- */

const Notification = ({ note, onOpen, onClose }) => (
  <div className="gm-notif" role="status" onClick={onOpen}>
    <div className="gm-notif-app"><G.GmailM className="w-4 h-3" /><span>Gmail</span><span className="ml-auto">now</span></div>
    <div className="flex gap-3">
      <img src="/irop/aa-logo.png" alt="" className="gm-notif-av" />
      <div className="min-w-0">
        <p className="gm-notif-t">{note.from}</p>
        <p className="gm-notif-s">{SUBJECT}</p>
        <p className="gm-notif-b">{note.snippet}</p>
      </div>
    </div>
    <button type="button" className="gm-notif-x" aria-label="Dismiss notification" onClick={(e) => { e.stopPropagation(); onClose(); }}>×</button>
  </div>
);

/* ---------------- page ---------------- */

const GmailSim = () => {
  const ctx = useMember();
  const { inbox, setInbox, requestCardEmail } = ctx;
  const [view, setView] = useState({ name: 'list' });
  const [expanded, setExpanded] = useState({});
  const [draft, setDraft] = useState(null);
  const [toast, setToast] = useState(null);
  const [notif, setNotif] = useState(null);
  const [fresh, setFresh] = useState(false);
  const [, setTick] = useState(0);
  const timers = useRef([]);
  const viewRef = useRef(view);
  viewRef.current = view;
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const showToast = (t) => {
    const id = Date.now() + Math.random();
    setToast({ id, ...t });
    later(() => setToast((x) => (x?.id === id ? null : x)), t.ms || 7000);
  };

  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 30000);
    return () => {
      clearInterval(iv);
      timers.current.forEach(clearTimeout);
      timers.current = [];
      document.title = 'American Airlines';
    };
  }, []);

  const unread = OTHER_ROWS.filter((r) => r.unread).length + (inbox.thread.length && !inbox.read ? 1 : 0);
  // Like a background Gmail tab: the title alternates with the new message for a few seconds.
  const [flash, setFlash] = useState(null);
  useEffect(() => {
    const base = `Inbox (${unread}) - ${ctx.member.email} - Gmail`;
    document.title = base;
    if (!flash) return undefined;
    let n = 0;
    const iv = setInterval(() => {
      n += 1;
      document.title = n % 2 ? `New message: ${SUBJECT}` : base;
      if (n >= 6) { clearInterval(iv); document.title = base; setFlash(null); }
    }, 1100);
    return () => clearInterval(iv);
  }, [unread, ctx.member.email, flash]);

  // The card offer arrives when Maya asks for it in the aa.com concierge. With the inbox already open in
  // another tab, MemberContext syncs `inbox.requested` across tabs and the email lands here a few seconds
  // later, with a notification. Opened cold after the request, it's simply waiting in the inbox.
  // /inbox?offer is the presenter fallback: deliver right away even if the chat step was skipped.
  const forceOffer = useRef(new URLSearchParams(window.location.search).has('offer'));
  const sawWaiting = useRef(!inbox.requested && !inbox.delivered);
  const deliverOffer = (at) => setInbox((b) => (b.delivered ? b : {
    ...b, requested: true, pending: null, delivered: true, read: false,
    thread: [{ id: `offer-${at}`, kind: 'offer', from: 'brand', at, unread: true }],
  }));
  useEffect(() => {
    if (inbox.delivered) return undefined;
    if (!inbox.requested && !forceOffer.current) {
      // Waiting (first open, or after a reset in either tab): plain inbox.
      sawWaiting.current = true;
      setView({ name: 'list' });
      setExpanded({});
      setDraft(null);
      setFresh(false);
      return undefined;
    }
    if (!sawWaiting.current || forceOffer.current) {
      forceOffer.current = false;
      if (!inbox.requested) requestCardEmail();
      setView({ name: 'list' });
      deliverOffer(Date.now() - 60000); // arrived a minute ago
      return undefined;
    }
    // Requested while this tab is open: arrive live.
    const id = setTimeout(() => {
      const at = Date.now();
      deliverOffer(at);
      setFresh(true);
      setNotif({ id: at, from: BRAND.name, snippet: offerMessage(ctxRef.current).snippet });
      setFlash(at);
      timers.current.push(setTimeout(() => setNotif((x) => (x?.id === at ? null : x)), 9000));
    }, OFFER_ARRIVAL_MS);
    return () => clearTimeout(id);
  }, [inbox.delivered, inbox.requested, requestCardEmail, setInbox]);

  // Deliver whatever is pending once it's due.
  const pending = inbox.pending;
  useEffect(() => {
    if (!pending) return undefined;
    const id = setTimeout(() => {
      const inThread = viewRef.current.name === 'thread';
      const entry = { id: `${pending.kind}-${pending.due}`, kind: pending.kind, from: 'agent', at: Date.now(), unread: true };
      setInbox((b) => (b.pending ? { ...b, pending: null, delivered: true, read: false, thread: [...b.thread, entry] } : b));
      const msg = messageFor(pending.kind, ctxRef.current);
      // Like a real Gmail tab: a desktop notification only when you're not already reading the thread.
      if (!inThread) {
        setFresh(true);
        const nid = Date.now();
        setNotif({ id: nid, from: msg.sender.name, snippet: msg.snippet });
        timers.current.push(setTimeout(() => setNotif((x) => (x?.id === nid ? null : x)), 8000));
      }
    }, Math.max(0, pending.due - Date.now()));
    return () => clearTimeout(id);
  }, [pending, setInbox]);

  // Bring each new message into view.
  const count = inbox.thread.length;
  const lastId = inbox.thread[count - 1]?.id;
  const lastFromMe = inbox.thread[count - 1]?.from === 'me';
  useEffect(() => {
    if (view.name !== 'thread' || count < 2 || !lastId) return;
    // Your sent reply scrolls to the top; a new incoming reply just slides into view below it.
    document.getElementById(`msg-${lastId}`)?.scrollIntoView({ behavior: 'smooth', block: lastFromMe ? 'start' : 'nearest' });
  }, [lastId, count, view.name, lastFromMe]);

  // Scroll the composer into view when a reply is started.
  const composing = draft !== null;
  useEffect(() => {
    if (composing) document.getElementById('gm-composer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [composing]);

  // Opening the conversation from the inbox marks it read and opens the new messages, like Gmail.
  const openThread = () => {
    if (!inbox.thread.length) return;
    setView({ name: 'thread' });
    setFresh(false);
    setNotif(null);
    const unreadIds = inbox.thread.filter((t) => t.unread).map((t) => t.id);
    if (unreadIds.length) setExpanded((x) => ({ ...x, ...Object.fromEntries(unreadIds.map((id) => [id, true])) }));
    setInbox((b) => ({ ...b, read: true, thread: b.thread.map((t) => (t.unread ? { ...t, unread: false } : t)) }));
    later(() => {
      const first = unreadIds[0] && unreadIds[0] !== inbox.thread[0].id;
      const el = first && document.getElementById(`msg-${unreadIds[0]}`);
      if (el) el.scrollIntoView({ block: 'start' });
      else document.querySelector('.gm-main')?.scrollTo({ top: 0 });
    }, 0);
  };
  const openMsg = (id) => setInbox((b) => {
    const thread = b.thread.map((t) => (t.id === id ? { ...t, unread: false } : t));
    return { ...b, thread, read: !thread.some((t) => t.unread) };
  });
  const markUnread = () => {
    setInbox({ read: false });
    setView({ name: 'list' });
  };
  const backToList = () => setView({ name: 'list' });

  const send = () => {
    const text = (draft || '').trim();
    if (!text || inbox.pending) return;
    const kind = nextAgentKind(text, inbox.thread);
    const meId = `me-${Date.now()}`;
    setDraft(null);
    showToast({ text: 'Sending…', ms: 1100 });
    later(() => {
      setInbox((b) => ({
        ...b,
        read: true,
        thread: [...b.thread, { id: meId, kind: 'me', from: 'me', text, at: Date.now() }],
        pending: { kind, due: Date.now() + REPLY_MS[kind] },
      }));
      showToast({
        text: 'Message sent',
        undo: () => {
          setInbox((b) => ({ ...b, pending: null, thread: b.thread.filter((t) => t.id !== meId) }));
          setDraft(text);
          setToast(null);
        },
      });
    }, 1100);
  };

  const inThread = view.name === 'thread' && inbox.thread.length > 0;

  return (
    <div className="gm">
      <header className="gm-head">
        <div className="gm-brand">
          <IconBtn label="Main menu" icon={G.Menu} />
          <G.GmailM className="w-[34px] h-[26px] ml-1" />
          <span className="gm-word">Gmail</span>
        </div>
        <label className="gm-search">
          <G.Search className="w-5 h-5 text-[#444746]" />
          <input placeholder="Search mail" aria-label="Search mail" />
          <G.Tune className="w-5 h-5 text-[#444746]" />
        </label>
        <div className="gm-head-r">
          <span className="gm-status"><i /> Active <G.Down className="w-4 h-4" /></span>
          <IconBtn label="Support" icon={G.Help} />
          <IconBtn label="Settings" icon={G.Settings} />
          <IconBtn label="Google apps" icon={G.Apps} />
          <span className="gm-me" title={`Google Account\n${ctx.member.firstName} ${ctx.member.lastName}\n${ctx.member.email}`}>
            <img src={MAYA_PHOTO} alt={`${ctx.member.firstName} ${ctx.member.lastName}`} />
          </span>
        </div>
      </header>

      <div className="gm-shell">
        <nav className="gm-nav" aria-label="Mailboxes">
          <button type="button" className="gm-compose-btn"><G.Pencil className="w-6 h-6" /> Compose</button>
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <button type="button" className={n.id === 'inbox' ? 'is-on' : ''} onClick={n.id === 'inbox' ? backToList : undefined}>
                  <n.icon className="w-5 h-5" />
                  <span className="flex-1 text-left">{n.label}</span>
                  {n.id === 'inbox' && unread > 0 && <b className="text-xs">{unread}</b>}
                  {n.count && <span className="text-xs">{n.count}</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className="gm-labels"><span>Labels</span><G.Plus className="w-5 h-5" /></div>
          <ul>
            {Object.entries(LABEL_COLORS).map(([name, color]) => (
              <li key={name}>
                <button type="button"><i style={{ color, display: 'contents' }}><G.Label className="w-5 h-5" /></i><span>{name}</span></button>
              </li>
            ))}
          </ul>
        </nav>

        <main className="gm-main">
          {inThread ? (
            <ThreadView
              ctx={ctx}
              thread={inbox.thread}
              expanded={expanded}
              setExpanded={setExpanded}
              draft={draft}
              setDraft={setDraft}
              onSend={send}
              waiting={!!inbox.pending}
              onBack={backToList}
              onUnread={markUnread}
              onOpenMsg={openMsg}
            />
          ) : view.name === 'simple' ? (
            <SimpleView row={view.row} onBack={backToList} />
          ) : (
            <ListView ctx={ctx} inbox={inbox} fresh={fresh} onOpen={openThread} onOther={(row) => setView({ name: 'simple', row })} />
          )}
        </main>

        <aside className="gm-rail" aria-label="Side panel">
          <span className="is-cal" title="Calendar">31</span>
          <span className="is-keep" title="Keep" />
          <span className="is-tasks" title="Tasks" />
          <span className="is-contacts" title="Contacts" />
          <hr />
          <G.Plus className="w-5 h-5 text-[#444746]" />
        </aside>
      </div>

      {notif && <Notification note={notif} onOpen={openThread} onClose={() => setNotif(null)} />}
      {toast && (
        <div className="gm-toast" role="status" key={toast.id}>
          <span>{toast.text}</span>
          {toast.undo && <button type="button" onClick={toast.undo}>Undo</button>}
          {toast.undo && !inThread && <button type="button" onClick={openThread}>View message</button>}
          {toast.undo && <button type="button" className="gm-toast-x" aria-label="Close" onClick={() => setToast(null)}>×</button>}
        </div>
      )}
    </div>
  );
};

export default GmailSim;
