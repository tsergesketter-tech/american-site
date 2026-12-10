import React, { useEffect, useRef, useState } from 'react';
import './delay.css';

// Executive-facing view of the Direct Send moment: an operations event (the delay) fires,
// and the platform works out who's affected and texts them first. The real send runs on the click.

const FLIGHT = {
  number: 'AA 2245',
  from: 'ORD', fromCity: 'Chicago O’Hare',
  to: 'DFW', toCity: 'Dallas/Fort Worth',
  sched: '7:05 AM', newTime: '8:50 AM', gate: 'H10',
};

// Each step is what the platform did, in plain words. `ms` is when it appears after the click.
const STEPS = [
  { ms: 900, title: 'Delay posted by operations', body: 'AA 2245 now departs 8:50 AM, its second delay this morning. Winter weather at O’Hare.' },
  { ms: 2000, title: 'Connections checked', body: 'Maya Torres lands at DFW at 11:35 and misses AA 2318 to Austin at 10:45.' },
  { ms: 3100, title: 'Customer context pulled from Data 360', body: 'AAdvantage Gold, 3,500 Loyalty Points from Platinum. Flying First (3A), bought on aa.com Wednesday. Hotel in Austin tonight.' },
  { ms: 4200, title: 'Policy applied', body: 'Travel waiver W-1204 covers Chicago weather. No change fee, no fare difference. AA 1457 at 12:30 PM held for her.' },
  { ms: 5300, title: 'Text sent before she asks', body: null }, // body comes from the real send result
];

const clock = () => 'Fri, Dec 18 · 6:40 AM CT';

export default function DelayTrigger({ ready, onTrigger, statusNote }) {
  const [phase, setPhase] = useState('idle'); // idle | running | done
  const [shown, setShown] = useState(0);
  const [result, setResult] = useState(null); // { ok, text }
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const trigger = async () => {
    if (phase !== 'idle' || !ready) return;
    setPhase('running');
    setShown(0);
    setResult(null);
    STEPS.forEach((s, i) => timers.current.push(setTimeout(() => setShown(i + 1), s.ms)));
    const res = await onTrigger();
    setResult(res);
    timers.current.push(setTimeout(() => setPhase('done'), Math.max(0, STEPS[STEPS.length - 1].ms - 200)));
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase('idle'); setShown(0); setResult(null);
  };

  const delayed = shown >= 1;
  const texted = shown >= STEPS.length;

  return (
    <div className="dt">
      <header className="dt-top">
        <div className="dt-wrap dt-top-in">
          <img src="/logos/logo-american-short-header.png" alt="American Airlines" className="dt-logo" />
          <span className="dt-top-title">Customer Operations</span>
          <span className="dt-top-clock">{clock()}</span>
        </div>
      </header>

      <div className="dt-wrap dt-body">
        <section className="dt-left">
          <p className="dt-kicker">Chicago O’Hare · heavy snow · ground delays in effect</p>
          <h1 className="dt-h1">What happens when a flight slips?</h1>

          <div className={`dt-board ${delayed ? 'is-delayed' : ''}`} aria-live="polite">
            <div className="dt-board-row dt-board-head">
              <span>Flight</span><span>From</span><span>To</span><span>Scheduled</span><span>Gate</span><span>Status</span>
            </div>
            <div className="dt-board-row">
              <span className="dt-num">{FLIGHT.number}</span>
              <span><b>{FLIGHT.from}</b> <small>{FLIGHT.fromCity}</small></span>
              <span><b>{FLIGHT.to}</b> <small>{FLIGHT.toCity}</small></span>
              <span className="dt-num">{FLIGHT.sched}</span>
              <span className="dt-num">{FLIGHT.gate}</span>
              <span className="dt-status">
                {delayed ? <><em>Delayed</em> <span className="dt-num">{FLIGHT.newTime}</span></> : <i>On time</i>}
              </span>
            </div>
          </div>

          {phase === 'idle' ? (
            <div className="dt-cta">
              <button type="button" className="dt-btn" disabled={!ready} onClick={trigger}>
                Delay AA 2245 to 8:50 AM
              </button>
              <p className="dt-cta-note">{ready ? 'This sends a real text to the demo phone.' : statusNote}</p>
            </div>
          ) : (
            <ol className="dt-steps">
              {STEPS.slice(0, shown).map((s, i) => {
                const last = i === STEPS.length - 1;
                const fail = last && result && !result.ok;
                return (
                  <li key={s.title} className={`dt-step ${fail ? 'is-fail' : ''}`}>
                    <span className="dt-dot" aria-hidden="true" />
                    <div>
                      <p className="dt-step-t">{fail ? 'The text didn’t go out' : s.title}</p>
                      <p className="dt-step-b">
                        {last ? (result ? result.text : 'Sending…') : s.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {phase === 'done' && (
            <div className="dt-after">
              <p className="dt-after-big">No hold music. No rebooking line. Maya hears from us first.</p>
              <button type="button" className="dt-link" onClick={reset}>Reset the board</button>
            </div>
          )}
        </section>

        <aside className="dt-right" aria-label="What Maya sees">
          <div className={`dt-phone ${texted ? 'has-msg' : ''}`}>
            <div className="dt-phone-bar"><span>American Airlines</span><small>RCS · Verified</small></div>
            <div className="dt-phone-screen">
              {!texted && <p className="dt-phone-empty">Maya’s phone</p>}
              {texted && (
                <div className="dt-card">
                  <div className="dt-card-img" />
                  <div className="dt-card-in">
                    <p className="dt-card-t">Flight delayed</p>
                    <p className="dt-card-b">Maya, winter weather in Chicago has delayed AA 2245 again, now to 8:50 AM, so you’d miss your connection to Austin. Travel waiver W-1204 covers your trip, so changing flights costs nothing. I’ve held AA 1457 at 12:30 PM, and your bag will move with you.</p>
                  </div>
                  <div className="dt-chips">
                    <span>Keep the held flight</span><span>See other options</span><span>Am I owed anything?</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <p className="dt-phone-cap">Preview. The real card lands on the demo phone.</p>
        </aside>
      </div>
    </div>
  );
}
