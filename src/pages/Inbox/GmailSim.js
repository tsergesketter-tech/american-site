import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';
import CitiCardArt from '../../components/CitiCardArt/CitiCardArt';
import CardOfferEmail from './CardOfferEmail';
import { CARD_OFFER, fmt } from '../AAdvantage/data';
import { SUBJECT, AGENT, messageFor, nextAgentMessage, arrivalSteps, STEP_MS } from './emailAgent';
import * as G from './GmailIcons';
import './gmail.css';

// Gmail simulator: Maya's inbox after she asks the aa.com concierge to email her about the card.
// The concierge keeps the conversation going over email; replies are scripted (emailAgent.js) and the
// "Agentforce" overlay shows what would happen in Salesforce behind each message.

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
  { id: 'trip', from: 'American Airlines', subject: 'Your trip confirmation (KXPQ7M)', snippet: 'Chicago to Austin · Fri, Dec 4 · AA 2307 departs ORD 7:05 AM. Check in opens 24 hours before…', time: '8:02 AM', unread: true },
  { id: 'cal', from: 'Google Calendar', subject: 'Reminder: AA 2307 ORD → DFW', snippet: 'Fri Dec 4, 2026 7:05am – 9:40am (CST) · Maya Torres', time: '7:30 AM' },
  { id: 'priya', from: 'Priya Shah', subject: 'Re: Austin dinner Friday?', snippet: 'Yes! Let’s do 8pm on South Congress. I’ll grab a table for four, text me when you land', time: 'Dec 1', unread: true, star: true },
  { id: 'path', from: 'American Airlines AAdvantage', subject: 'Maya, your path to Platinum', snippet: 'You’re 3,500 Loyalty Points from AAdvantage Platinum®. Here are a few ways to get there before Feb 28…', time: 'Dec 1' },
  { id: 'hotel', from: 'Hotel San Jacinto', subject: 'Your South Congress stay is almost here', snippet: 'We can’t wait to welcome you, Maya. Early check-in requests can be made…', time: 'Dec 1' },
  { id: 'lib', from: 'Chicago Public Library', subject: 'Your hold is ready for pickup', snippet: 'An item you requested is ready at the Lincoln Park branch through Dec 8', time: 'Nov 30' },
  { id: 'kim', from: 'Kim Alvarez', subject: 'Q4 offsite deck, final', snippet: 'Attached the final version. Thanks everyone for the edits this week, see you in Austin', time: 'Nov 30', attach: true },
  { id: 'ventra', from: 'Ventra', subject: 'Your Ventra receipt', snippet: 'Thanks for your purchase. Transit value added: $20.00', time: 'Nov 29' },
  { id: 'morning', from: 'The Morning Brief', subject: 'Five things to know this week', snippet: 'Good morning. Here’s what we’re watching as December begins…', time: 'Nov 29' },
  { id: 'run', from: 'Lakefront Runners Club', subject: 'Saturday 10K moved to 8 AM', snippet: 'Heads up, the start time moved up an hour because of the forecast…', time: 'Nov 28' },
  { id: 'li', from: 'LinkedIn', subject: 'You appeared in 14 searches this week', snippet: 'See who’s looking at your profile and how you compare…', time: 'Nov 27' },
];

const NAV = [
  { id: 'inbox', label: 'Inbox', icon: G.Inbox },
  { id: 'starred', label: 'Starred', icon: G.StarO },
  { id: 'snoozed', label: 'Snoozed', icon: G.Clock },
  { id: 'sent', label: 'Sent', icon: G.SendO },
  { id: 'drafts', label: 'Drafts', icon: G.Draft, count: 2 },
  { id: 'purchases', label: 'Purchases', icon: G.Bag },
  { id: 'more', label: 'More', icon: G.Down },
];
const LABELS = [{ name: 'Travel', color: '#16a765' }, { name: 'Receipts', color: '#4986e7' }, { name: 'Work', color: '#f691b2' }];

const Avatar = ({ who, size = 40 }) =>
  who === 'me' ? (
    <span className="gm-av is-me" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">M</span>
  ) : (
    <img src="/irop/aa-logo.png" alt="" className="gm-av" style={{ width: size, height: size }} />
  );

const IconBtn = ({ label, icon: Ico, onClick, className = '' }) => (
  <button type="button" className={`gm-ib ${className}`} aria-label={label} title={label} onClick={onClick}>
    <Ico />
  </button>
);

/* ---------------- message bodies ---------------- */

const Signature = () => (
  <div className="gm-sig">
    <img src="/irop/aa-logo.png" alt="" className="w-9 h-9 rounded" />
    <div>
      <p className="font-semibold text-[#00205b]">AAdvantage<sup>®</sup> Concierge</p>
      <p>American Airlines · Reply to this email any time</p>
      <p className="gm-powered">
        <SfCloud className="w-4 h-3" /> Powered by Salesforce Agentforce
      </p>
    </div>
  </div>
);

const IntroBody = ({ ctx }) => (
  <div className="gm-body">
    <p>Hi {ctx.member.firstName},</p>
    <p>As promised, here’s the card I mentioned while we were looking at your Austin trip on aa.com.</p>
    <div className="gm-snap">
      <CitiCardArt name={`${ctx.member.firstName} ${ctx.member.lastName}`} className="w-[150px] shrink-0 rounded-[8px] shadow-md" />
      <div className="min-w-0">
        <p className="gm-snap-k">Picked for you</p>
        <p className="gm-snap-t">{CARD_OFFER.product}</p>
        <ul>
          <li><b>{fmt(CARD_OFFER.bonusMiles)} bonus miles</b> after {CARD_OFFER.spendShort}</li>
          <li>First checked bag free on domestic American trips</li>
          <li>1 Loyalty Point for every eligible mile you earn</li>
          <li>{CARD_OFFER.annualFee}</li>
        </ul>
      </div>
    </div>
    <p>It fits how you travel: short domestic trips, a checked bag most of the time, and you’re working toward Platinum.</p>
    <p>Have a question? Just reply. I can run the numbers on your account, like what it would take to keep Platinum next year.</p>
    <Signature />
  </div>
);

const ParaBody = ({ msg }) => (
  <div className="gm-body">
    {msg.paragraphs.map((p) => <p key={p}>{rich(p)}</p>)}
    <Signature />
  </div>
);

const MeBody = ({ text }) => (
  <div className="gm-body">
    {text.split('\n').map((p, i) => <p key={i}>{p}</p>)}
    <p className="text-[#5f6368]">Maya</p>
    <p className="gm-sent-from">Sent from my iPhone</p>
  </div>
);

const SfCloud = ({ className = 'w-6 h-4' }) => (
  <svg viewBox="0 0 92 64" className={className} aria-hidden="true">
    <path fill="#00a1e0" d="M38 7a16 16 0 0 1 25 3 19 19 0 0 1 8-2 21 21 0 0 1 0 42 20 20 0 0 1-4-.4A15 15 0 0 1 47 56a15 15 0 0 1-6-1.3A17 17 0 0 1 10 51a16 16 0 0 1-2-1A15 15 0 0 1 14 22a18 18 0 0 1 24-15z" />
  </svg>
);

/* ---------------- Agentforce overlay ---------------- */

const AgentRun = ({ run, onToggle }) => {
  if (!run) return null;
  if (!run.open) {
    return (
      <button type="button" className="gm-af-pill" onClick={onToggle}>
        <SfCloud className="w-5 h-3.5" /> Agentforce · {run.done ? 'Sent' : 'Working…'}
      </button>
    );
  }
  return (
    <aside className="gm-af" aria-live="polite" aria-label="Behind the scenes in Salesforce">
      <header>
        <SfCloud />
        <div className="flex-1 min-w-0">
          <p className="gm-af-k">Behind the scenes · Agentforce</p>
          <p className="gm-af-t">{run.title}</p>
        </div>
        <button type="button" className="gm-af-x" onClick={onToggle} aria-label="Minimize">
          <G.Down className="w-4 h-4" />
        </button>
      </header>
      <ol>
        {run.steps.map((s, i) => {
          const state = i < run.n ? 'done' : i === run.n && !run.done ? 'now' : 'todo';
          return (
            <li key={s} className={`is-${state}`}>
              <span className="gm-af-dot">{state === 'done' ? <G.Check className="w-3 h-3" /> : null}</span>
              {s}
            </li>
          );
        })}
      </ol>
      <footer>
        <span>Email channel · Marketing Cloud</span>
        <span>{run.done ? 'Delivered' : 'Running'}</span>
      </footer>
    </aside>
  );
};

/* ---------------- thread view ---------------- */

const MessageHead = ({ entry, msg, open, onToggle, ctx }) => {
  const me = entry.from === 'me';
  const sender = me ? { name: `${ctx.member.firstName} ${ctx.member.lastName}`, email: ctx.member.email } : msg.sender || AGENT;
  return (
    <div className={`gm-mh ${open ? '' : 'is-collapsed'}`} onClick={onToggle} role="button" tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle())}
      aria-expanded={open}>
      <Avatar who={me ? 'me' : 'agent'} />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="gm-mh-name">{me ? 'me' : sender.name}</span>
          {open && <span className="gm-mh-mail">&lt;{sender.email}&gt;</span>}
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
            <IconBtn label="Star" icon={G.StarO} />
            <IconBtn label="React" icon={G.Smile} />
            <IconBtn label="Reply" icon={G.Reply} />
            <IconBtn label="More" icon={G.More} />
          </span>
        )}
      </div>
    </div>
  );
};

const Composer = ({ value, onChange, onSend, onDiscard, ctx }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  return (
    <div className="gm-compose">
      <div className="flex gap-3">
        <Avatar who="me" size={40} />
        <div className="gm-compose-box">
          <div className="gm-compose-to">
            <G.Reply className="w-4 h-4" /> <G.Down className="w-4 h-4 -ml-1" />
            <span className="gm-chip-to">{AGENT.name}</span>
            <span className="text-[#5f6368] text-xs ml-1">&lt;{AGENT.email}&gt;</span>
          </div>
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onSend(); } }}
            rows={4}
            aria-label={`Reply to ${AGENT.name}`}
            placeholder=""
          />
          <div className="gm-compose-bar">
            <span className="gm-send">
              <button type="button" onClick={onSend} disabled={!value.trim()}>Send</button>
              <span className="gm-send-dd"><G.Down className="w-4 h-4" /></span>
            </span>
            <span className="flex items-center text-[#444746] ml-2">
              <IconBtn label="Formatting options" icon={G.Format} />
              <IconBtn label="Attach files" icon={G.Attach} />
              <IconBtn label="Insert link" icon={G.Link} />
              <IconBtn label="Insert emoji" icon={G.Smile} />
            </span>
            <span className="flex-1" />
            <IconBtn label="Discard draft" icon={G.Trash} onClick={onDiscard} />
          </div>
          <p className="gm-compose-hint">{ctx.member.firstName} replies to the concierge · ⌘/Ctrl + Enter to send</p>
        </div>
      </div>
    </div>
  );
};

const ThreadView = ({ ctx, thread, expanded, setExpanded, draft, setDraft, onSend, replying, onBack }) => {
  const last = thread[thread.length - 1];
  const lastMsg = last?.from === 'agent' ? messageFor(last.kind, ctx) : null;
  const smart = !replying && draft === null && lastMsg?.smartReplies?.length ? lastMsg.smartReplies : [];
  return (
    <div className="flex flex-col min-h-full">
      <div className="gm-toolbar">
        <IconBtn label="Back to Inbox" icon={G.Back} onClick={onBack} />
        <IconBtn label="Archive" icon={G.Archive} />
        <IconBtn label="Report spam" icon={G.Report} />
        <IconBtn label="Delete" icon={G.Trash} />
        <span className="gm-sep" />
        <IconBtn label="Mark as unread" icon={G.Mail} />
        <IconBtn label="Snooze" icon={G.Clock} />
        <span className="gm-sep" />
        <IconBtn label="Move to" icon={G.Label} />
        <IconBtn label="More" icon={G.More} />
        <span className="flex-1" />
        <span className="text-xs text-[#5f6368] mr-2">1 of 214</span>
        <IconBtn label="Newer" icon={G.ChevL} />
        <IconBtn label="Older" icon={G.ChevR} />
      </div>

      <div className="gm-thread">
        <div className="gm-subject">
          <h1>{SUBJECT}</h1>
          <span className="gm-label">Inbox <span aria-hidden="true">×</span></span>
          <span className="flex-1" />
          <IconBtn label="Print all" icon={G.Print} />
          <IconBtn label="In new window" icon={G.Open} />
        </div>

        {thread.map((entry, i) => {
          const msg = entry.from === 'agent' ? messageFor(entry.kind, ctx) : null;
          const open = expanded[entry.id] ?? i === thread.length - 1;
          const toggle = () => setExpanded((x) => ({ ...x, [entry.id]: !open }));
          return (
            <article key={entry.id} id={`msg-${entry.id}`} className={`gm-msg ${open ? 'is-open' : ''}`}>
              <MessageHead entry={entry} msg={msg} open={open} onToggle={toggle} ctx={ctx} />
              {open && (
                <div className="gm-msg-body">
                  {entry.from === 'me' && <MeBody text={entry.text} />}
                  {entry.kind === 'intro' && <IntroBody ctx={ctx} />}
                  {msg?.paragraphs && <ParaBody msg={msg} />}
                  {entry.kind === 'offer' && <div className="gm-html"><CardOfferEmail ctx={ctx} note={msg.note} /></div>}
                </div>
              )}
            </article>
          );
        })}

        {replying && (
          <div className="gm-writing">
            <Avatar who="agent" size={28} />
            <span>{AGENT.name} is replying</span>
            <span className="gm-dots" aria-hidden="true"><i /><i /><i /></span>
          </div>
        )}

        {draft !== null ? (
          <Composer value={draft} onChange={setDraft} onSend={onSend} onDiscard={() => setDraft(null)} ctx={ctx} />
        ) : (
          <div className="gm-replies">
            {smart.length > 0 && (
              <div className="gm-smart">
                {smart.map((s) => (
                  <button key={s.label} type="button" onClick={() => setDraft(s.text)}>{s.label}</button>
                ))}
              </div>
            )}
            <div className="flex gap-3">
              <button type="button" className="gm-rf" onClick={() => setDraft('')} disabled={replying}><G.Reply className="w-5 h-5" /> Reply</button>
              <button type="button" className="gm-rf"><G.Forward className="w-5 h-5" /> Forward</button>
              <button type="button" className="gm-rf is-icon" aria-label="React with emoji"><G.Smile className="w-5 h-5" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- inbox list ---------------- */

const Row = ({ from, count, subject, snippet, time, unread, star, attach, fresh, onOpen }) => (
  <div className={`gm-row ${unread ? 'is-unread' : ''} ${fresh ? 'is-fresh' : ''}`} onClick={onOpen} role="button" tabIndex={0}
    onKeyDown={(e) => (e.key === 'Enter') && onOpen?.()}>
    <span className="gm-row-ic"><G.Checkbox className="w-[18px] h-[18px]" /></span>
    <span className={`gm-row-ic ${star ? 'text-[#f4b400]' : ''}`}><G.StarO className="w-[18px] h-[18px]" /></span>
    <span className="gm-row-from">{from}{count > 1 && <span className="gm-row-count">{count}</span>}</span>
    <span className="gm-row-main">
      <span className="gm-row-subj">{subject}</span>
      <span className="gm-row-snip"> - {snippet}</span>
      {attach && <span className="gm-row-att"><G.Attach className="w-3.5 h-3.5" /> Q4 offsite.pdf</span>}
    </span>
    <span className="gm-row-time">{time}</span>
  </div>
);

const Tabs = ({ newCount }) => (
  <div className="gm-tabs" role="tablist">
    <button type="button" role="tab" aria-selected="true" className="is-on"><G.Inbox className="w-5 h-5" /> Primary</button>
    <button type="button" role="tab" aria-selected="false"><G.Tag className="w-5 h-5" /> Promotions <span className="gm-tab-badge is-green">{newCount} new</span></button>
    <button type="button" role="tab" aria-selected="false"><G.People className="w-5 h-5" /> Social</button>
    <button type="button" role="tab" aria-selected="false"><G.InfoO className="w-5 h-5" /> Updates <span className="gm-tab-badge is-orange">4 new</span></button>
  </div>
);

const ListView = ({ ctx, inbox, fresh, onOpen, onOther }) => {
  const last = inbox.thread[inbox.thread.length - 1];
  const lastMsg = last ? (last.from === 'me' ? { snippet: last.text } : messageFor(last.kind, ctx)) : null;
  const unreadCount = OTHER_ROWS.filter((r) => r.unread).length + (inbox.delivered && !inbox.read ? 1 : 0);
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
      <Tabs newCount={3} />
      <div className="gm-rows" aria-label={`Primary, ${unreadCount} unread`}>
        {inbox.delivered && last && (
          <Row
            from={inbox.thread.some((t) => t.from === 'me') ? 'Concierge, me' : AGENT.name}
            count={inbox.thread.length}
            subject={SUBJECT}
            snippet={lastMsg?.snippet || ''}
            time={clock(last.at)}
            unread={!inbox.read}
            fresh={fresh}
            onOpen={onOpen}
          />
        )}
        {OTHER_ROWS.map((r) => <Row key={r.id} {...r} onOpen={onOther} />)}
      </div>
    </div>
  );
};

/* ---------------- page ---------------- */

const GmailSim = () => {
  const ctx = useMember();
  const { inbox, setInbox, requestCardEmail } = ctx;
  const [view, setView] = useState('list');
  const [expanded, setExpanded] = useState({});
  const [draft, setDraft] = useState(null);
  const [run, setRun] = useState(null);
  const [replying, setReplying] = useState(false);
  const [toast, setToast] = useState(null);
  const [fresh, setFresh] = useState(false);
  const [, setTick] = useState(0);
  const timers = useRef([]);
  const started = useRef(false);
  const scroller = useRef(null);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const showToast = (text) => {
    const id = Date.now();
    setToast({ id, text });
    later(() => setToast((t) => (t?.id === id ? null : t)), 4200);
  };
  const startRun = (title, steps, onDone) => {
    setRun({ title, steps, n: 0, done: false, open: true });
    steps.forEach((_, i) => later(() => setRun((r) => r && { ...r, n: i + 1 }), STEP_MS * (i + 1)));
    later(() => { setRun((r) => r && { ...r, done: true }); onDone(); }, STEP_MS * steps.length + 300);
  };

  useEffect(() => {
    document.title = `Inbox (${OTHER_ROWS.filter((r) => r.unread).length + 1}) - maya.torres@example.com - Gmail`;
    const iv = setInterval(() => setTick((t) => t + 1), 30000);
    return () => {
      clearInterval(iv);
      timers.current.forEach(clearTimeout);
      timers.current = [];
      started.current = false;
      document.title = 'American Airlines';
    };
  }, []);

  // Arriving from the aa.com chat (or a cold open / reset): deliver the concierge's follow-up.
  useEffect(() => {
    if (!inbox.requested) requestCardEmail();
    if (inbox.delivered || started.current) return;
    started.current = true;
    setView('list');
    setExpanded({});
    setDraft(null);
    setReplying(false);
    later(() => startRun('Follow-up from the aa.com conversation', arrivalSteps(ctxRef.current), () => {
      started.current = false;
      setInbox((b) => (b.delivered ? b : { ...b, delivered: true, read: false, thread: [{ id: 'm1', kind: 'intro', from: 'agent', at: Date.now() }] }));
      setFresh(true);
      showToast(`New email from ${AGENT.name}`);
      later(() => setRun((r) => r && { ...r, open: false }), 2600);
    }), 900);
  }, [inbox.delivered, inbox.requested]);

  // Keep the newest message in view.
  const count = inbox.thread.length;
  useEffect(() => {
    if (view !== 'thread' || !count) return;
    const id = inbox.thread[count - 1].id;
    const el = document.getElementById(`msg-${id}`);
    if (el && count > 1) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [count, view]);

  const openThread = () => {
    setView('thread');
    setFresh(false);
    setInbox({ read: true });
    scroller.current?.scrollTo({ top: 0 });
  };

  const send = () => {
    const text = (draft || '').trim();
    if (!text || replying) return;
    const next = nextAgentMessage(text, inbox.thread, ctx);
    setInbox((b) => ({ ...b, thread: [...b.thread, { id: `me${Date.now()}`, kind: 'me', from: 'me', text, at: Date.now() }] }));
    setDraft(null);
    setReplying(true);
    showToast('Message sent');
    const title = { answer: 'Answering Maya’s question', offer: 'Sending the application link', decline: 'Closing the loop', thanks: 'Closing the loop' }[next.kind] || 'Replying';
    later(() => startRun(title, next.steps, () => {
      setInbox((b) => ({ ...b, read: true, thread: [...b.thread, { id: `ag${Date.now()}`, kind: next.kind, from: 'agent', at: Date.now() }] }));
      setReplying(false);
      showToast(next.kind === 'offer' ? 'New email from American Airlines AAdvantage' : `New reply from ${AGENT.name}`);
      later(() => setRun((r) => r && { ...r, open: false }), 2600);
    }), 700);
  };

  const inThread = view === 'thread' && inbox.thread.length > 0;
  const unread = OTHER_ROWS.filter((r) => r.unread).length + (inbox.delivered && !inbox.read ? 1 : 0);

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
          <span className="gm-av is-me ml-2" style={{ width: 32, height: 32, fontSize: 14 }} title={`${ctx.member.firstName} ${ctx.member.lastName}\n${ctx.member.email}`}>M</span>
        </div>
      </header>

      <div className="gm-shell">
        <nav className="gm-nav" aria-label="Mailboxes">
          <button type="button" className="gm-compose-btn" onClick={() => inbox.delivered && (openThread(), setDraft(''))}>
            <G.Pencil className="w-6 h-6" /> Compose
          </button>
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <button type="button" className={n.id === 'inbox' ? 'is-on' : ''} onClick={n.id === 'inbox' ? () => setView('list') : undefined}>
                  <n.icon className="w-5 h-5" />
                  <span className="flex-1 text-left">{n.label}</span>
                  {n.id === 'inbox' && unread > 0 && <b className="text-xs">{unread}</b>}
                  {n.count && <span className="text-xs">{n.count}</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className="gm-labels">
            <span>Labels</span>
            <G.Plus className="w-5 h-5" />
          </div>
          <ul>
            {LABELS.map((l) => (
              <li key={l.name}>
                <button type="button"><span style={{ color: l.color }}><G.Label className="w-5 h-5" /></span><span>{l.name}</span></button>
              </li>
            ))}
          </ul>
          <Link to="/aadvantage" className="gm-back">← Back to aa.com</Link>
        </nav>

        <main className="gm-main" ref={scroller}>
          {inThread ? (
            <ThreadView
              ctx={ctx}
              thread={inbox.thread}
              expanded={expanded}
              setExpanded={setExpanded}
              draft={draft}
              setDraft={setDraft}
              onSend={send}
              replying={replying}
              onBack={() => setView('list')}
            />
          ) : (
            <ListView ctx={ctx} inbox={inbox} fresh={fresh} onOpen={openThread} onOther={() => showToast('Demo: the AAdvantage Concierge thread is the live one')} />
          )}
        </main>

        <aside className="gm-rail" aria-label="Side panel">
          <span style={{ background: '#1a73e8' }} title="Calendar">31</span>
          <span style={{ background: '#fbbc04' }} title="Keep" />
          <span style={{ background: '#1a73e8', borderRadius: '50%' }} title="Tasks" />
          <span style={{ background: '#1e8e3e' }} title="Contacts" />
          <hr />
          <G.Plus className="w-5 h-5 text-[#444746]" />
        </aside>
      </div>

      <AgentRun run={run} onToggle={() => setRun((r) => r && { ...r, open: !r.open })} />
      {toast && (
        <div className="gm-toast" role="status" key={toast.id}>
          <span>{toast.text}</span>
          {!inThread && inbox.delivered && toast.text.startsWith('New') && (
            <button type="button" onClick={openThread}>View message</button>
          )}
        </div>
      )}
    </div>
  );
};

export default GmailSim;
