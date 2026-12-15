import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DelayTrigger from '../RcsSend/DelayTrigger';
import ReplayPhone from './ReplayPhone';
import { ACTS, BEATS, actStart } from './script';
import './replay.css';

/*
 * /replay: the whole demo, screen for screen, with no network calls and no real sends.
 * → / Space / PageDown / click: next   ← / PageUp: back   1–4: jump to an act   G: jump list
 * N: notes   P: presenter window (synced)   F: fullscreen   Home: start   Esc: close overlays
 */

const CHANNEL = 'aa-replay';
const AA_LOGO = '/logos/logo-american-short-header.png';
const OPS_SENT = 'Sent to Maya’s phone over RCS: the delay, the waiver, and a held flight, with one-tap options. Amy picks up from her first reply.';

const indexFromHash = () => {
  const id = decodeURIComponent((window.location.hash || '').slice(1));
  const i = BEATS.findIndex((b) => b.id === id);
  return i >= 0 ? i : 0;
};

export const useBeatSync = () => {
  const [index, setIndex] = useState(indexFromHash);
  const [animate, setAnimate] = useState(false);
  const chan = useRef(null);
  const idxRef = useRef(index);
  idxRef.current = index;

  const go = useCallback((next, { broadcast = true } = {}) => {
    const n = Math.max(0, Math.min(BEATS.length - 1, next));
    if (n === idxRef.current) return;
    setAnimate(n === idxRef.current + 1);
    setIndex(n);
    if (broadcast && chan.current) chan.current.postMessage({ type: 'go', index: n });
  }, []);

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return undefined;
    const c = new BroadcastChannel(CHANNEL);
    chan.current = c;
    c.onmessage = (e) => {
      if (e.data?.type === 'go') go(e.data.index, { broadcast: false });
      if (e.data?.type === 'hello') c.postMessage({ type: 'state', index: idxRef.current });
      if (e.data?.type === 'state') go(e.data.index, { broadcast: false });
    };
    c.postMessage({ type: 'hello' });
    return () => c.close();
  }, [go]);

  return { index, animate, go };
};

const keyHandler = (go, index, extra = {}) => (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); go(index + 1); }
  else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); go(index - 1); }
  else if (k === 'Home') go(0);
  else if (k === 'End') go(BEATS.length - 1);
  else if (/^[1-4]$/.test(k)) go(actStart(Number(k)));
  else if (extra[k.toLowerCase()]) extra[k.toLowerCase()](e);
};

/* ---------------- views ---------------- */

const Desktop = ({ beat }) => {
  // Cross-fade: the previous frame stays underneath while the new one fades in.
  const [layers, setLayers] = useState([beat.shot]);
  useEffect(() => {
    setLayers((l) => (l[l.length - 1] === beat.shot ? l : [l[l.length - 1], beat.shot]));
  }, [beat.shot]);
  return (
    <div className="rp-desktop" style={{ background: beat.bg || '#fff' }}>
      {layers.map((src, i) => (
        <img key={src} src={src} alt={beat.title} className={`rp-desktop-img ${i === layers.length - 1 ? 'is-top' : ''}`} draggable="false" />
      ))}
    </div>
  );
};

const Ops = ({ beat }) => {
  const host = useRef(null);
  const [gen, setGen] = useState(0);
  const lastRun = useRef(false);
  useEffect(() => {
    if (!beat.run) {
      if (lastRun.current) setGen((g) => g + 1); // back to an idle board
      lastRun.current = false;
      return undefined;
    }
    lastRun.current = true;
    const t = setTimeout(() => host.current?.querySelector('.dt-btn')?.click(), 250);
    return () => clearTimeout(t);
  }, [beat.run, beat.id]);
  const onTrigger = useCallback(() => new Promise((r) => setTimeout(() => r({ ok: true, text: OPS_SENT }), 4900)), []);
  return (
    <div className="rp-ops" ref={host}>
      <DelayTrigger key={gen} ready onTrigger={onTrigger} statusNote="" />
    </div>
  );
};

const SHADE = 'linear-gradient(100deg, rgba(6,26,46,.96) 0%, rgba(11,43,76,.86) 46%, rgba(11,43,76,.4) 100%)';
const BG = {
  cover: '/rp/cards/american-plane.jpg',
  friday: 'https://images.unsplash.com/photo-1542296332-2e4473faf563?w=1800&q=70',
  close: '/rp/cards/rebooked-a-777-takeoff.jpg',
  stack: '/rp/cards/american-plane.jpg',
};
const bgStyle = (id) => ({ backgroundImage: `${SHADE}, url('${BG[id] || BG.cover}')` });

const Title = ({ beat }) => (
  <div className={`rp-title rp-title-${beat.id}`}>
    <div className="rp-title-bg" style={bgStyle(beat.id)} />
    <img src={AA_LOGO} alt="American Airlines" className="rp-title-logo" />
    <div className="rp-title-in">
      {beat.kicker && <p className="rp-kicker">{beat.kicker}</p>}
      <h1 className="rp-h1">{beat.title}</h1>
      {beat.lines && <div className="rp-lines">{beat.lines.map((l) => <p key={l}>{l}</p>)}</div>}
    </div>
    {beat.id === 'cover' && (
      <div className="rp-chan">
        {['aa.com', 'Email', 'RCS Messages', 'American app'].map((c, i) => (
          <React.Fragment key={c}>{i > 0 && <span className="rp-chan-sep" />}<span>{c}</span></React.Fragment>
        ))}
      </div>
    )}
    <div className="rp-title-foot">
      <span>Data 360</span><span>Agentforce</span><span>Marketing Cloud</span>
    </div>
  </div>
);

const STACK = [
  { h: 'Data 360', b: 'One profile for Maya: her trip, Gold status and points gap, the hotel she saved, what she bought on aa.com, her email activity.' },
  { h: 'Agentforce', b: 'The concierge on aa.com and in email, and Amy in Messages. The waiver, seat rules and goodwill table are written once; the agent reasons over them.' },
  { h: 'Marketing Cloud', b: 'Direct Send over RCS Business Messaging. The delay alert and every card Amy sends go through the same messaging API.' },
  { h: 'American app', b: 'Card buttons deep-link into trip KXPQ7M. Confirming in the app sends the update straight back to the thread.' },
];

const Stack = () => (
  <div className="rp-stack">
    <div className="rp-title-bg rp-stack-bg" style={bgStyle('stack')} />
    <img src={AA_LOGO} alt="American Airlines" className="rp-title-logo" />
    <div className="rp-stack-in">
      <p className="rp-kicker">Behind the curtain</p>
      <h1 className="rp-h1 rp-h1-sm">Three channels, one memory</h1>
      <div className="rp-stack-grid">
        {STACK.map((s, i) => (
          <div key={s.h} className="rp-stack-col" style={{ animationDelay: `${0.12 * i}s` }}>
            <span className="rp-stack-n">{i + 1}</span>
            <h3>{s.h}</h3>
            <p>{s.b}</p>
          </div>
        ))}
      </div>
      <div className="rp-stack-flow">
        <span>aa.com concierge</span><i /><span>Concierge email thread</span><i /><span>Delay alert over RCS</span><i /><span>Amy in Messages</span><i /><span>American app</span>
      </div>
    </div>
  </div>
);

const PhoneStage = ({ beat, animate }) => {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const f = () => setScale(Math.max(0.45, Math.min(1.08, (window.innerHeight - 64) / 902, (window.innerWidth * 0.5) / 430)));
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const [eyebrow, line] = beat.caption || [];
  return (
    <div className="rp-stage">
      <div className="rp-stage-bg" />
      <img src={AA_LOGO} alt="American Airlines" className="rp-title-logo rp-stage-logo" />
      <div className="rp-stage-phone" style={{ width: 430 * scale, height: 902 * scale }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          <ReplayPhone beat={beat} animate={animate} />
        </div>
      </div>
      <div className="rp-stage-side">
        <div key={beat.id} className="rp-cap">
          {eyebrow && <p className="rp-cap-eyebrow">{eyebrow}</p>}
          {line && <p className="rp-cap-line">{line}</p>}
        </div>
        <div className="rp-surface">
          <span className={beat.scene !== 'app' ? 'is-on' : ''}>Messages · RCS</span>
          <span className={beat.scene === 'app' ? 'is-on' : ''}>American app</span>
        </div>
      </div>
    </div>
  );
};

/* ---------------- overlays ---------------- */

export const Notes = ({ index, compact }) => {
  const b = BEATS[index];
  const next = BEATS[index + 1];
  const act = ACTS.find((a) => a.n === b.act);
  return (
    <div className={`rp-notes ${compact ? 'is-compact' : ''}`}>
      <div className="rp-notes-head">
        <span>{act ? `Act ${act.n} · ${act.label}` : 'Opening'}</span>
        <span>{index + 1} / {BEATS.length}</span>
      </div>
      <h4>{b.title}</h4>
      {b.do && <p><b className="rp-tag rp-tag-do">Do</b>{b.do}</p>}
      {b.say && <p><b className="rp-tag rp-tag-say">Say</b>{b.say}</p>}
      {!b.do && !b.say && <p className="rp-notes-dim">Let it land.</p>}
      {next && <p className="rp-notes-next">Next: {next.title}</p>}
    </div>
  );
};

export const JumpList = ({ index, go, onClose }) => (
  <div className="rp-jump" onClick={onClose} role="presentation">
    <div className="rp-jump-in" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Jump to a screen">
      {[{ n: 0, label: 'Opening' }, ...ACTS].map((a) => (
        <div key={a.n} className="rp-jump-act">
          <h5>{a.n ? `Act ${a.n} · ${a.label}` : a.label}</h5>
          {BEATS.map((b, i) => (b.act === a.n ? (
            <button key={b.id} type="button" className={i === index ? 'is-on' : ''} onClick={() => { go(i); onClose(); }}>
              <span>{i + 1}</span>{b.title}
            </button>
          ) : null))}
        </div>
      ))}
    </div>
  </div>
);

/* ---------------- page ---------------- */

export default function Replay() {
  const { index, animate, go } = useBeatSync();
  const [notes, setNotes] = useState(false);
  const [jump, setJump] = useState(false);
  const [idle, setIdle] = useState(true);
  const beat = BEATS[index];

  useEffect(() => {
    window.history.replaceState(null, '', `#${beat.id}`);
    const act = ACTS.find((a) => a.n === beat.act);
    document.title = act ? `${act.label} · American Airlines` : 'American Airlines';
  }, [beat]);

  // Preload every frame once so steps never flash.
  useEffect(() => {
    BEATS.forEach((b) => { [b.shot, b.app].filter(Boolean).forEach((s) => { const im = new Image(); im.src = s; }); });
    ['american-plane', 'rebooked-a-777-takeoff', 'recovery-a-admirals-club', 'wait-food-tortas', 'flex-plane']
      .forEach((n) => { const im = new Image(); im.src = `/rp/cards/${n}.jpg`; });
  }, []);

  useEffect(() => {
    const extra = {
      n: () => setNotes((v) => !v),
      g: () => setJump((v) => !v),
      f: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()),
      p: () => window.open('/replay/notes', 'aa-replay-notes', 'width=520,height=760'),
      escape: () => { setJump(false); setNotes(false); },
    };
    const h = keyHandler(go, index, extra);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [go, index]);

  // The step counter shows only while the mouse moves.
  const idleTimer = useRef(null);
  const onMove = () => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 1800);
  };

  const view = useMemo(() => {
    if (beat.view === 'desktop') return <Desktop beat={beat} />;
    if (beat.view === 'ops') return <Ops beat={beat} />;
    if (beat.view === 'phone') return <PhoneStage beat={beat} animate={animate} />;
    if (beat.view === 'stack') return <Stack />;
    return <Title beat={beat} />;
  }, [beat, animate]);

  return (
    <div className={`rp ${idle ? 'is-idle' : ''}`} onMouseMove={onMove}>
      <div
        className="rp-view"
        onClick={(e) => { if (!e.target.closest('button')) go(index + 1); }}
        role="presentation"
      >
        {view}
      </div>
      <div className="rp-progress" style={{ width: `${((index + 1) / BEATS.length) * 100}%` }} />
      <div className="rp-hud">
        <button type="button" onClick={() => go(index - 1)} aria-label="Back">‹</button>
        <button type="button" onClick={() => setJump(true)}>{index + 1} / {BEATS.length} · {beat.title}</button>
        <button type="button" onClick={() => go(index + 1)} aria-label="Next">›</button>
      </div>
      {notes && <Notes index={index} />}
      {jump && <JumpList index={index} go={go} onClose={() => setJump(false)} />}
    </div>
  );
}

/* ---------------- /replay/notes: presenter window ---------------- */

export function ReplayNotes() {
  const { index, go } = useBeatSync();
  const [jump, setJump] = useState(false);
  useEffect(() => {
    const h = keyHandler(go, index, { g: () => setJump((v) => !v), escape: () => setJump(false) });
    window.addEventListener('keydown', h);
    document.title = 'Presenter notes';
    return () => window.removeEventListener('keydown', h);
  }, [go, index]);
  return (
    <div className="rp-presenter">
      <Notes index={index} compact />
      <div className="rp-presenter-ctl">
        <button type="button" onClick={() => go(index - 1)}>‹ Back</button>
        <button type="button" onClick={() => setJump(true)}>Jump…</button>
        <button type="button" className="is-primary" onClick={() => go(index + 1)}>Next ›</button>
      </div>
      <p className="rp-presenter-keys">→ / Space next · ← back · 1–4 acts · G jump. The stage window follows along.</p>
      {jump && <JumpList index={index} go={go} onClose={() => setJump(false)} />}
    </div>
  );
}
