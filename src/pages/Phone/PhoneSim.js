import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import IosKeyboard from '../IropDemo/IosKeyboard';
import {
  BatteryIcon, ChevronLeft, ChevronRightSmall, MessagesAppIcon, MicIcon, PlusIcon,
  SendArrow, SignalIcon, VerifiedSeal, WifiIcon,
} from '../IropDemo/icons';
import '../IropDemo/iosSim.css';
import '../Replay/replay.css';
import './phone.css';
import { CARDS } from '../Replay/script';
import { initialCtx, respond, tripFrom } from './amy';

// Interactive stand-in for Maya's phone. The Delay button on /rcs-send (Simulator mode) delivers the
// IROP card here over a BroadcastChannel; after that, whatever you type or tap, scripted Amy answers.

export const PHONE_CHANNEL = 'aa-phone-sim';
const LOGO = '/rp/aa-rcs-logo.png';
const SENDER = 'American Airlines';
const PHONE_W = 430;
const PHONE_H = 902;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The American app is the live Teddy Air web app (the same pages the RCS links open), framed in the phone.
// ?app=<origin> points it somewhere else (e.g. a local teddy-air) for testing.
const APP_ORIGIN = (() => {
  try {
    const q = new URLSearchParams(window.location.search).get('app');
    if (q) return new URL(q).origin;
  } catch (e) { /* fall through */ }
  return 'https://teddy-air-demo-f3d771e8353d.herokuapp.com';
})();

// Card buttons: `app` deep-links into the American app; anything else is sent as Maya's reply (as RCS does).
const BUTTON = {
  'Review your options': { app: '/rebook?trip=KXPQ7M&option=NONSTOP' },
  'View trip': { app: '/trip/KXPQ7M' },
  'See your miles': { app: '/aadvantage/miles' },
  'Track my bag': { app: '/trip/KXPQ7M' },
  'Add to calendar': { toast: 'Added to Calendar' },
  Directions: { toast: 'Opening Maps…' },
};

// Typing pause that grows with the reply, so Amy reads like a person, not a macro.
const typingMs = (m, first) => {
  const len = m.card ? 160 : (m.text || '').length;
  return Math.min(first ? 4200 : 3600, (first ? 1900 : 1300) + len * 12);
};

// "You're on …" card for whichever flight Maya picked in the app.
const confirmedCard = (r) => {
  if (!r || r.optionId === 'NONSTOP' || !r.flight) return CARDS.confirmed;
  return {
    ...CARDS.confirmed,
    title: `You’re on ${r.flight}`,
    body: `Done, Maya. You’re on ${r.flight}${r.stops ? ' out of Dallas' : ''}, departing ${r.depart}${r.gate ? ` from gate ${r.gate}` : ''}, seat ${r.seat}. Your bag has been re-tagged and your updated boarding pass is in the app.`,
  };
};

const OTHERS = [
  { name: 'Friendsmas 🎄', av: '🎄', time: '6:12 AM', unread: true, preview: 'Priya: Dinner’s at 8 on South Congress!! Who’s landing when?' },
  { name: 'Mom', av: 'M', time: '5:58 AM', unread: true, preview: 'Text me when you land. Love you ❤️' },
  { name: 'Jordan Lee', av: 'JL', time: 'Yesterday', preview: 'lol you are NOT ready for the white elephant this year' },
  { name: '+1 (512) 555-0143', av: null, time: 'Yesterday', preview: 'Hi Maya, we’re looking forward to your stay at The Lady Bird Lake House, Dec 18–20! Check-in is at 3 PM.' },
  { name: 'Erin Walsh', av: 'EW', time: 'Wed', preview: 'Can you send me the deck before you head out?' },
  { name: '+1 (833) 555-0127', av: null, time: 'Tue', preview: 'Your package was delivered. Reply STOP to opt out.' },
];

const clockAt = (startMs) => {
  const mins = 40 + (startMs ? Math.floor((Date.now() - startMs) / 60000) : 0);
  return `${6 + Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
};

const usePhoneScale = () => {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const update = () => setScale(Math.max(0.5, Math.min(1.15, (window.innerHeight - 40) / PHONE_H, (window.innerWidth - 32) / PHONE_W)));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return scale;
};

const StatusBar = ({ time, back, badge }) => (
  <div className="ios-status-bar">
    <div className="ios-status-left">
      {back ? (
        <button type="button" className="ps-crumb" onClick={back} title="Back to the RCS conversation">
          <svg width="9" height="14" viewBox="0 0 9 14" aria-hidden="true"><path d="M7.5 1.5 2 7l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Messages{badge && <span className="ps-crumb-dot" />}
        </button>
      ) : <span>{time}</span>}
    </div>
    <div className="ios-status-right"><SignalIcon /><WifiIcon /><BatteryIcon level={71} /></div>
  </div>
);

const Avatar = ({ size }) => (
  <div className="ios-avatar rp-avatar" style={{ width: size, height: size }}>
    <img src={LOGO} alt="American Airlines" />
  </div>
);

const Glyph = ({ type }) => {
  if (type === 'url') return <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  if (type === 'cal') return <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
  if (type === 'map') return <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15Z" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="8" cy="6.5" r="1.8" fill="currentColor" /></svg>;
  return null;
};

const RichCard = ({ id, data, onButton }) => {
  const c = data || CARDS[id];
  const [hit, setHit] = useState(null);
  const press = (label) => { setHit(label); setTimeout(() => setHit(null), 380); onButton(label); };
  return (
    <div className="ios-rich-card rp-card">
      <img className="rp-card-img" src={c.image} alt="" draggable="false" />
      <div className="rp-card-text">
        <div className="rp-card-title">{c.title}</div>
        <div className="rp-card-body">{c.body}</div>
      </div>
      <div className="rp-card-btns">
        {c.buttons.map((b) => (
          <button type="button" key={b.label} className={`rp-card-btn ps-btn ${hit === b.label ? 'is-pressed' : ''}`} onClick={() => press(b.label)}>
            <Glyph type={b.type} />{b.label}
            {hit === b.label && <span className="ios-touch" />}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- Lock screen (Maya's wallpaper) ---------------- */

const LockScreen = ({ time, notif, onNotif, onUnlock }) => (
  <div className="rp-lock ps-lock" style={{ backgroundImage: 'url(/rp/wallpaper.jpg)' }} onClick={onUnlock}>
    <StatusBar time={time} />
    <div className="rp-lock-date ps-lock-date">Friday, December 18</div>
    <div className="rp-lock-time ps-lock-time">{time}</div>
    <div className="ps-weather">❄︎ 27° Heavy Snow <span>· Chicago</span></div>
    <button
      type="button"
      className={`rp-lock-notif ps-notif ${notif ? 'is-in' : ''}`}
      onClick={(e) => { e.stopPropagation(); onNotif(); }}
      tabIndex={notif ? 0 : -1}
    >
      <div className="ios-notif-icon">
        <Avatar size={38} />
        <div className="ios-notif-badge"><MessagesAppIcon size={17} /></div>
      </div>
      <div className="ios-notif-text">
        <div className="ios-notif-title-row">
          <span className="ios-notif-title">{SENDER}</span>
          <span className="ios-notif-time">now</span>
        </div>
        <div className="ios-notif-body"><b>Your flight is delayed again</b> Maya, winter weather in Chicago has delayed AA 2245 again, now to 8:50 AM…</div>
      </div>
    </button>
    <div className="rp-lock-foot">
      <span className="rp-lock-btn" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24"><path d="M9 2h6l-1 5h-4L9 2Zm1 6h4v13a2 2 0 0 1-4 0V8Z" fill="#fff" /></svg>
      </span>
      <span className="rp-lock-btn" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4V8Z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.4" fill="none" stroke="#fff" strokeWidth="1.8" /></svg>
      </span>
    </div>
    <div className="rp-lock-home"><div className="ios-home-indicator" /></div>
  </div>
);

/* ---------------- Messages list ---------------- */

const ListRow = ({ name, av, logo, time, preview, unread, onClick }) => (
  <button type="button" className="ps-row" onClick={onClick}>
    <span className={`ps-dot ${unread ? 'is-on' : ''}`} />
    {logo ? (
      <span className="ps-av ps-av-logo"><img src={LOGO} alt="" /></span>
    ) : av ? (
      <span className={`ps-av ${av.length === 2 && /^\p{Extended_Pictographic}/u.test(av) ? 'ps-av-emoji' : ''}`}>{av}</span>
    ) : (
      <span className="ps-av ps-av-person"><svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="15" r="7" fill="#fff" /><path d="M6 35c2-8 8-11 14-11s12 3 14 11" fill="#fff" /></svg></span>
    )}
    <span className="ps-row-main">
      <span className="ps-row-top"><b>{name}</b><span className="ps-row-time">{time} <ChevronRightSmall /></span></span>
      <span className="ps-row-prev">{preview}</span>
    </span>
  </button>
);

const MessagesList = ({ time, aa, onOpen }) => (
  <div className="ps-list">
    <StatusBar time={time} />
    <div className="ps-list-bar">
      <span className="ps-pill">Edit</span>
      <span className="ps-pill ps-pill-round" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 6h14M6 10h8M8.5 14h3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </span>
    </div>
    <div className="ps-list-scroll">
      <h1 className="ps-list-h1">Messages</h1>
      <ListRow logo name={SENDER} time={aa.time} preview={aa.preview} unread={aa.unread} onClick={onOpen} />
      {OTHERS.map((r) => <ListRow key={r.name} {...r} onClick={() => {}} />)}
    </div>
    <div className="ps-list-foot">
      <span className="ps-search">
        <svg width="18" height="18" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="#9a9aa0" strokeWidth="2" /><path d="m13 13 4.5 4.5" stroke="#9a9aa0" strokeWidth="2" strokeLinecap="round" /></svg>
        Search
      </span>
      <span className="ps-compose" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24"><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /><path d="M17.5 3.5a2 2 0 0 1 3 3L12 15l-4 1 1-4 8.5-8.5Z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></svg>
      </span>
    </div>
    <div className="rp-lock-home"><div className="ios-home-indicator" /></div>
  </div>
);

/* ---------------- Page ---------------- */

export default function PhoneSim() {
  const scale = usePhoneScale();
  const [scene, setScene] = useState('lock'); // lock | list | thread | app
  const [notif, setNotif] = useState(false);
  const [banner, setBanner] = useState(null); // text, while showing
  const [msgs, setMsgs] = useState([]);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeKey, setActiveKey] = useState(null);
  const [app, setApp] = useState(null); // { src, n } — n remounts the frame for each deep link
  const [appReady, setAppReady] = useState(false);
  const [toast, setToast] = useState(null);
  const [startMs, setStartMs] = useState(null);
  const [, tick] = useState(0);
  const [unread, setUnread] = useState(false);
  const ctx = useRef(initialCtx());
  const queue = useRef(Promise.resolve());
  const epoch = useRef(0);
  const seq = useRef(0);
  const threadRef = useRef(null);
  const inputRef = useRef(null);
  const appFresh = useRef(true); // first app open after a reset clears the app's saved state
  const bannerTimer = useRef(null);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;

  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(id); }, []);
  const time = clockAt(startMs);

  const push = (m) => setMsgs((list) => [...list, { id: `m${++seq.current}`, ...m }]);

  // Amy's replies run one after another, each with its own typing pause.
  const amySays = useCallback((replies, firstPause) => {
    const mine = epoch.current;
    queue.current = queue.current.then(async () => {
      await wait(500); // "Read" lands before the dots start
      for (let i = 0; i < replies.length; i += 1) {
        if (epoch.current !== mine) return;
        setTyping(true);
        await wait(i === 0 && firstPause != null ? firstPause : typingMs(replies[i], i === 0));
        if (epoch.current !== mine) return;
        setTyping(false);
        push({ from: 'aa', ...replies[i] });
        await wait(replies[i].card ? 900 : 600);
      }
    });
  }, []);

  const showBanner = useCallback((text) => {
    clearTimeout(bannerTimer.current);
    setBanner(text);
    bannerTimer.current = setTimeout(() => setBanner(null), 5500);
  }, []);

  const deliver = useCallback(() => {
    if (ctx.current.delivered) return;
    ctx.current.delivered = true;
    setStartMs(Date.now());
    push({ from: 'aa', card: 'irop' });
    if (sceneRef.current !== 'thread') setUnread(true);
    if (sceneRef.current === 'lock') setNotif(true);
    else if (sceneRef.current !== 'thread') showBanner('Your flight is delayed again. Maya, winter weather in Chicago has delayed AA 2245…');
  }, [showBanner]);

  const reset = useCallback(() => {
    epoch.current += 1;
    queue.current = Promise.resolve();
    ctx.current = initialCtx();
    setMsgs([]); setTyping(false); setDraft(''); setNotif(false); setBanner(null); setApp(null); setAppReady(false);
    appFresh.current = true;
    setUnread(false); setStartMs(null); setScene('lock');
    if (inputRef.current) inputRef.current.blur();
  }, []);

  // Commands from the /rcs-send console.
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return undefined;
    const ch = new BroadcastChannel(PHONE_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === 'delay') deliver();
      if (e.data?.type === 'reset') reset();
    };
    return () => ch.close();
  }, [deliver, reset]);

  // Events from the framed American app: a confirmed rebook texts Maya, like the real Direct Send does.
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== APP_ORIGIN || e.data?.source !== 'aa-app') return;
      if (e.data.type !== 'rebooked' || ctx.current.rebooked || !ctx.current.delivered) return;
      ctx.current = { ...ctx.current, rebooked: true, trip: tripFrom(e.data) };
      const card = confirmedCard(e.data);
      const mine = epoch.current;
      queue.current = queue.current.then(async () => {
        await wait(2400);
        if (epoch.current !== mine) return;
        push({ from: 'aa', card: 'confirmed', cardData: card });
        if (sceneRef.current !== 'thread') { setUnread(true); showBanner(card.title); }
      });
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [showBanner]);

  // Presenter shortcuts when not typing: D delivers the delay, R resets.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'd' || e.key === 'D') deliver();
      if (e.key === 'r' || e.key === 'R') reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deliver, reset]);

  const say = (text) => {
    const clean = text.trim();
    if (!clean || !ctx.current.delivered) return;
    push({ from: 'me', text: clean });
    const { msgs: replies, ctx: next } = respond(clean, ctx.current);
    ctx.current = { ...next, delivered: true };
    amySays(replies);
  };

  const openThread = () => { setScene('thread'); setNotif(false); setBanner(null); setUnread(false); };

  const flash = (text) => { setToast(text); setTimeout(() => setToast(null), 1600); };

  const onButton = (label) => {
    const b = BUTTON[label];
    if (b?.app) { setTimeout(() => openApp(b.app), 260); return; }
    if (b?.toast) { flash(b.toast); return; }
    say(label);
  };

  const openApp = (path) => {
    const u = new URL(path, APP_ORIGIN);
    if (appFresh.current) { u.searchParams.set('reset', '1'); appFresh.current = false; }
    if (ctx.current.milesAdded) u.searchParams.set('goodwill', '1'); // miles accepted in chat show up in the app
    setAppReady(false);
    setApp((a) => ({ src: u.toString(), n: (a?.n || 0) + 1 }));
    setScene('app');
    if (inputRef.current) inputRef.current.blur();
  };

  const leaveApp = () => { setScene('thread'); setUnread(false); setBanner(null); };

  // Keep the newest message in view.
  useLayoutEffect(() => {
    const el = threadRef.current;
    if (!el) return undefined;
    const id = requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
    return () => cancelAnimationFrame(id);
  }, [msgs, typing, focused, scene]);

  const onKeyDown = (e) => {
    const k = e.key === 'Enter' ? '\n' : e.key.length === 1 ? e.key.toLowerCase() : null;
    if (k) { setActiveKey(k); setTimeout(() => setActiveKey((a) => (a === k ? null : a)), 110); }
    if (e.key === 'Enter') { e.preventDefault(); say(draft); setDraft(''); }
  };

  const lastMe = msgs.map((m) => m.from).lastIndexOf('me');
  const last = msgs[msgs.length - 1];
  const chips = !typing && last && last.from === 'aa' ? (last.chips || (last.card && (last.cardData || CARDS[last.card]).chips) || null) : null;
  const aaRow = msgs.length
    ? { time: '6:40 AM', unread, preview: (() => {
      const m = [...msgs].reverse().find((x) => x.text || x.card);
      return m.text || (m.cardData || CARDS[m.card]).title;
    })() }
    : { time: 'Wed', unread: false, preview: 'Maya, your upgrade to First on AA 2245 is confirmed. See you Friday!' };

  return (
    <div className="ps-page">
      <div className="ps-stage" style={{ transform: `scale(${scale})` }}>
        <div className="iphone rp-iphone">
          <div className="iphone-btn iphone-btn-action" />
          <div className="iphone-btn iphone-btn-vol-up" />
          <div className="iphone-btn iphone-btn-vol-down" />
          <div className="iphone-btn iphone-btn-power" />
          <div className="iphone-btn iphone-btn-camera" />
          <div className="iphone-screen ps-screen">
            <div className={`rp-layer ${scene === 'lock' ? 'is-on' : 'is-off-up'}`}>
              <LockScreen time={time} notif={notif} onNotif={openThread} onUnlock={() => setScene('list')} />
            </div>

            <div className={`ps-layer-list ${scene === 'list' ? 'is-on' : ''}`}>
              <MessagesList time={time} aa={aaRow} onOpen={openThread} />
            </div>

            <div className={`ios-messages rp-messages ${scene === 'thread' ? 'ios-messages-open' : ''}`}>
              <div className="ios-msg-header">
                <StatusBar time={time} />
                <div className="ios-nav">
                  <button type="button" className="ios-back ps-back" onClick={() => { setScene('list'); if (inputRef.current) inputRef.current.blur(); }}>
                    <ChevronLeft /><span className="ios-back-badge">2</span>
                  </button>
                  <div className="ios-nav-center">
                    <Avatar size={52} />
                    <div className="ios-nav-name">{SENDER}<VerifiedSeal size={12} /><ChevronRightSmall /></div>
                  </div>
                </div>
              </div>
              <div className="ios-thread" ref={threadRef} onMouseDown={(e) => {
                // Taps on chips and card buttons keep the keyboard up (no layout jump under the pointer).
                if (e.target.closest('button')) { e.preventDefault(); return; }
                if (inputRef.current) inputRef.current.blur();
              }}>
                <div className="ios-thread-inner">
                  <div className="ios-thread-meta">
                    <div>Text Message • RCS</div>
                    <div><b>Today</b> 6:40 AM</div>
                  </div>
                  {msgs.map((m, i) => {
                    const next = msgs[i + 1];
                    const tail = (!next || next.from !== m.from) && !(typing && m.from === 'aa' && !next);
                    const me = m.from === 'me';
                    return (
                      <React.Fragment key={m.id}>
                        <div className={`ios-msg-enter ${tail ? 'ios-group-end' : ''}`}>
                          <div className={`ios-row ${me ? 'ios-row-out' : 'ios-row-in'}`}>
                            {m.card ? <RichCard id={m.card} data={m.cardData} onButton={onButton} /> : (
                              <div className={`ios-bubble ${me ? 'ios-bubble-out' : 'ios-bubble-in'} ${tail ? (me ? 'ios-tail-out' : 'ios-tail-in') : ''}`}>{m.text}</div>
                            )}
                          </div>
                          {m === last && chips && (
                            <div className="ios-chips ps-chips">
                              {chips.map((c) => <button type="button" key={c} className="ios-chip ps-chip" onClick={() => say(c)}>{c}</button>)}
                            </div>
                          )}
                        </div>
                        {i === lastMe && <div className="ios-receipt">{i < msgs.length - 1 || typing ? 'Read' : 'Delivered'}</div>}
                      </React.Fragment>
                    );
                  })}
                  {typing && (
                    <div className="ios-row ios-row-in">
                      <div className="ios-bubble ios-bubble-in ios-typing ios-tail-in"><span /><span /><span /></div>
                    </div>
                  )}
                </div>
              </div>
              <form className="ios-composer" onSubmit={(e) => { e.preventDefault(); say(draft); setDraft(''); }}>
                <div className="ios-plus"><PlusIcon /></div>
                <label className="ios-field ps-field">
                  <input
                    ref={inputRef}
                    className="ps-input"
                    value={draft}
                    placeholder="Text Message • RCS"
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={onKeyDown}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    autoComplete="off"
                    spellCheck="false"
                  />
                  <button type="submit" className="ios-field-action ps-send" tabIndex={-1}>{draft ? <SendArrow /> : <MicIcon />}</button>
                </label>
              </form>
              <IosKeyboard visible={focused} activeKey={activeKey} shift={false} />
              <div className={`ios-home-area ${focused ? 'ios-home-area-hidden' : ''}`}><div className="ios-home-indicator" /></div>
            </div>

            <div className={`rp-app ps-app ${scene === 'app' ? 'is-on' : ''}`}>
              <div className="rp-app-bar"><StatusBar time={time} back={leaveApp} badge={unread} /></div>
              {app && (
                <iframe
                  key={app.n}
                  className="ps-app-frame"
                  src={app.src}
                  title="American Airlines app"
                  onLoad={() => setAppReady(true)}
                />
              )}
              <div className={`ps-app-splash ${appReady ? 'is-gone' : ''}`}><img src={LOGO} alt="" /></div>
              <button type="button" className="rp-app-home ps-app-home" onClick={leaveApp} aria-label="Back to Messages"><div className="ios-home-indicator" /></button>
            </div>

            <button type="button" className={`ps-banner ${banner ? 'is-in' : ''}`} onClick={() => { openThread(); setScene('thread'); }} tabIndex={banner ? 0 : -1}>
              <Avatar size={34} />
              <span className="ps-banner-text">
                <b>{SENDER}</b>
                <span>{banner}</span>
              </span>
            </button>

            {toast && <div className="ps-toast">{toast}</div>}
            <div className="dynamic-island" />
          </div>
        </div>
      </div>

      <div className="ps-ctl">
        <button type="button" onClick={deliver}>Send delay <kbd>D</kbd></button>
        <button type="button" onClick={reset}>Reset <kbd>R</kbd></button>
      </div>
    </div>
  );
}
