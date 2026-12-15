import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import IosKeyboard from '../IropDemo/IosKeyboard';
import {
  BatteryIcon, ChevronLeft, ChevronRightSmall, MessagesAppIcon, MicIcon, PlusIcon,
  SendArrow, SignalIcon, VerifiedSeal, WifiIcon,
} from '../IropDemo/icons';
import '../IropDemo/iosSim.css';
import { CARDS, THREAD } from './script';

const LOGO = '/rp/aa-rcs-logo.png';
const SENDER = 'American Airlines';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const indexOf = (id) => (id ? THREAD.findIndex((t) => t.id === id) + 1 : 0);

const StatusBar = ({ time }) => (
  <div className="ios-status-bar">
    <div className="ios-status-left"><span>{time}</span></div>
    <div className="ios-status-right"><SignalIcon /><WifiIcon /><BatteryIcon level={71} /></div>
  </div>
);

const Avatar = ({ size }) => (
  <div className="ios-avatar rp-avatar" style={{ width: size, height: size }}>
    <img src={LOGO} alt="American Airlines" />
  </div>
);

const Glyph = ({ type }) => {
  if (type === 'url') return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
  if (type === 'cal') return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  );
  if (type === 'map') return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15Z" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="8" cy="6.5" r="1.8" fill="currentColor" /></svg>
  );
  return null;
};

const RichCard = ({ id, pressed }) => {
  const c = CARDS[id];
  return (
    <div className="ios-rich-card rp-card">
      <img className="rp-card-img" src={c.image} alt="" draggable="false" />
      <div className="rp-card-text">
        <div className="rp-card-title">{c.title}</div>
        <div className="rp-card-body">{c.body}</div>
      </div>
      <div className="rp-card-btns">
        {c.buttons.map((b) => {
          const on = pressed === b.label;
          return (
            <div key={b.label} className={`rp-card-btn ${on ? 'is-pressed' : ''}`}>
              <Glyph type={b.type} />{b.label}
              {on && <span className="ios-touch" />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Thread = ({ shown, typing, pressed }) => {
  const items = THREAD.slice(0, shown);
  const lastMe = items.map((m) => m.from).lastIndexOf('me');
  // Suggested replies stay on the newest card until Maya replies.
  const chipOwner = [...items].reverse().find((m) => m.card && CARDS[m.card].chips);
  const chipIdx = chipOwner ? items.indexOf(chipOwner) : -1;
  const showChips = chipIdx > lastMe && !typing;
  return (
    <>
      {items.map((m, i) => {
        const next = items[i + 1];
        const tail = (!next || next.from !== m.from) && !(typing && m.from === 'aa' && !next);
        const me = m.from === 'me';
        const press = pressed && pressed.item === m.id ? pressed.label : null;
        return (
          <React.Fragment key={m.id}>
            <div className={`ios-msg-enter ${tail ? 'ios-group-end' : ''}`} data-msg={m.id}>
              <div className={`ios-row ${me ? 'ios-row-out' : 'ios-row-in'}`}>
                {m.card ? <RichCard id={m.card} pressed={press} /> : (
                  <div className={`ios-bubble ${me ? 'ios-bubble-out' : 'ios-bubble-in'} ${tail ? (me ? 'ios-tail-out' : 'ios-tail-in') : ''}`}>{m.text}</div>
                )}
              </div>
              {i === chipIdx && showChips && (
                <div className="ios-chips">
                  {CARDS[m.card].chips.map((c) => (
                    <div key={c} className={`ios-chip ${press === c ? 'ios-chip-pressed' : ''}`}>{c}{press === c && <span className="ios-touch" />}</div>
                  ))}
                </div>
              )}
            </div>
            {i === lastMe && <div className="ios-receipt">{i < items.length - 1 || typing ? 'Read' : 'Delivered'}</div>}
          </React.Fragment>
        );
      })}
      {typing && (
        <div className="ios-row ios-row-in">
          <div className="ios-bubble ios-bubble-in ios-typing ios-tail-in"><span /><span /><span /></div>
        </div>
      )}
    </>
  );
};

const LockScreen = ({ time, show, pressed }) => (
  <div className="rp-lock">
    <StatusBar time={time} />
    <div className="rp-lock-date">Friday, December 18</div>
    <div className="rp-lock-time">{time}</div>
    <div className={`rp-lock-notif ${show ? 'is-in' : ''} ${pressed ? 'is-pressed' : ''}`}>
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
    </div>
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

/**
 * The phone for Act 3. `beat` describes the target state; when `animate` is true (one step forward)
 * the phone plays its way there: taps, typing, Amy's typing dots, cards arriving, app flips.
 * Any other move (back, jump) snaps straight to the target state.
 */
export default function ReplayPhone({ beat, animate }) {
  const [scene, setScene] = useState(beat.scene);
  const [appSrc, setAppSrc] = useState(beat.app || null);
  const [shown, setShown] = useState(indexOf(beat.upto));
  const [typing, setTyping] = useState(false);
  const [composer, setComposer] = useState('');
  const [keyboard, setKeyboard] = useState(false);
  const [activeKey, setActiveKey] = useState(null);
  const [pressed, setPressed] = useState(null);
  const [notif, setNotif] = useState(beat.scene !== 'lock' || !animate);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const run = useRef(0);
  const threadRef = useRef(null);

  useEffect(() => {
    const id = ++run.current;
    const alive = () => run.current === id;
    const target = indexOf(beat.upto);
    const snap = () => {
      setScene(beat.scene); if (beat.app) setAppSrc(beat.app);
      setShown(target); setTyping(false); setComposer(''); setKeyboard(false); setActiveKey(null); setPressed(null); setNotif(true);
    };
    if (!animate) { snap(); return undefined; }

    (async () => {
      const from = sceneRef.current;
      if (beat.scene === 'lock') {
        setScene('lock'); setShown(0); setNotif(false);
        await wait(900); if (!alive()) return;
        setNotif(true);
        return;
      }
      if (from === 'lock') {
        setPressed({ notif: true }); await wait(420); if (!alive()) return;
        setPressed(null); setShown(target); setScene('thread');
        return;
      }
      if (beat.press) {
        setPressed(beat.press); await wait(520); if (!alive()) return;
        setPressed(null);
      }
      if (beat.app && beat.app !== appSrc) setAppSrc(beat.app);
      if (beat.scene !== from) {
        setScene(beat.scene); await wait(650); if (!alive()) return;
      }
      if (beat.scene !== 'thread') { setShown(target); return; }
      for (let i = shownRef.current; i < target; i += 1) {
        const m = THREAD[i];
        if (m.from === 'me' && m.typed) {
          setKeyboard(true); await wait(420); if (!alive()) return;
          for (let k = 1; k <= m.text.length; k += 1) {
            const ch = m.text[k - 1];
            setComposer(m.text.slice(0, k)); setActiveKey(ch === ' ' ? ' ' : ch.toLowerCase());
            await wait(ch === ' ' ? 42 : 30); if (!alive()) return;
          }
          setActiveKey(null); await wait(320); if (!alive()) return;
          setComposer(''); setShown(i + 1); setKeyboard(false);
          await wait(700);
        } else if (m.from === 'me') {
          const card = [...THREAD.slice(0, i)].reverse().find((t) => t.card);
          setPressed({ item: card && card.id, label: m.text }); await wait(460); if (!alive()) return;
          setPressed(null); setShown(i + 1);
          await wait(650);
        } else {
          const prevAa = i > 0 && THREAD[i - 1].from === 'aa';
          setTyping(true); await wait(prevAa ? 900 : 1500); if (!alive()) return;
          setTyping(false); setShown(i + 1);
          await wait(m.card ? 700 : 450);
        }
        if (!alive()) return;
      }
    })();
    return () => { run.current += 1; };
  }, [beat.id]);

  // Keep the newest message in view.
  useLayoutEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    if (!animate) { el.scrollTop = el.scrollHeight; return; }
    const id = requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
    return () => cancelAnimationFrame(id);
  }, [shown, typing, keyboard, scene, animate]);

  const appPress = pressed && pressed.app;

  return (
    <div className="iphone rp-iphone">
      <div className="iphone-btn iphone-btn-action" />
      <div className="iphone-btn iphone-btn-vol-up" />
      <div className="iphone-btn iphone-btn-vol-down" />
      <div className="iphone-btn iphone-btn-power" />
      <div className="iphone-btn iphone-btn-camera" />
      <div className="iphone-screen">
        <div className={`rp-layer ${scene === 'lock' ? 'is-on' : 'is-off-up'}`}>
          <LockScreen time={beat.time || '6:40'} show={notif} pressed={pressed && pressed.notif} />
        </div>

        <div className={`ios-messages rp-messages ${scene === 'thread' ? 'ios-messages-open' : ''}`}>
          <div className="ios-msg-header">
            <StatusBar time={beat.time || '6:40'} />
            <div className="ios-nav">
              <div className="ios-back"><ChevronLeft /><span className="ios-back-badge">3</span></div>
              <div className="ios-nav-center">
                <Avatar size={52} />
                <div className="ios-nav-name">{SENDER}<VerifiedSeal size={12} /><ChevronRightSmall /></div>
              </div>
            </div>
          </div>
          <div className="ios-thread" ref={threadRef}>
            <div className="ios-thread-inner">
              <div className="ios-thread-meta">
                <div>Text Message • RCS</div>
                <div><b>Today</b> 6:40 AM</div>
              </div>
              <Thread shown={shown} typing={typing} pressed={pressed} />
            </div>
          </div>
          <div className="ios-composer">
            <div className="ios-plus"><PlusIcon /></div>
            <div className="ios-field">
              {composer ? (
                <span className="ios-field-text">{composer}<span className="ios-caret" /></span>
              ) : (
                <span className="ios-field-placeholder">{keyboard && <span className="ios-caret ios-caret-start" />}Text Message • RCS</span>
              )}
              <div className="ios-field-action">{composer ? <SendArrow /> : <MicIcon />}</div>
            </div>
          </div>
          <IosKeyboard visible={keyboard} activeKey={activeKey} shift={false} />
          <div className={`ios-home-area ${keyboard ? 'ios-home-area-hidden' : ''}`}><div className="ios-home-indicator" /></div>
        </div>

        <div className={`rp-app ${scene === 'app' ? 'is-on' : ''}`}>
          <div className="rp-app-bar"><StatusBar time={beat.time || '6:40'} /></div>
          {appSrc && <img key={appSrc} className="rp-app-shot" src={appSrc} alt="American Airlines app" draggable="false" />}
          {appPress && <span className="ios-touch rp-app-touch" style={{ left: `${appPress[0] * 100}%`, top: `${appPress[1] * 100}%` }} />}
          <div className="rp-app-home"><div className="ios-home-indicator" /></div>
        </div>

        <div className="dynamic-island" />
      </div>
    </div>
  );
}
