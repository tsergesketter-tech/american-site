import React from 'react';
import { TRIP, MAYA } from '../AAdvantage/data';

// "Things to know for Austin": the pre-trip email that opens the demo. Modeled on American's real
// "It's time to check in" template (blue banner, confirmation strip, "What you need to know" list,
// carry-on panel), tailored to a pre-trip nudge for Maya. Links land on the aa.com home page ("Your trip to Austin");
// the lodging links add focus=lodging, which opens the Places to stay tab with a lodging prompt. Links open in a new tab so this inbox stays put for the
// follow-up email later in the demo.

const BLUE = '#006dc0';
const INK = '#181e25';
const FONT = 'Roboto, Arial, sans-serif';
const LINK = { color: '#0860c4', textDecoration: 'none' };
const SITE = '/?src=things-to-know';
const LODGING = '/?src=things-to-know&focus=lodging';

const A = ({ children, style, to = SITE }) => (
  <a href={to} target="_blank" rel="noopener noreferrer" style={{ ...LINK, ...style }}>{children}</a>
);

const Item = ({ title, children }) => (
  <li style={{ marginBottom: 18, paddingRight: 24, fontSize: 14, lineHeight: '20px' }}>
    <b>{title}</b> {children}
  </li>
);

const Leg = ({ seg, first }) => (
  <div style={{ display: 'flex', gap: 12, padding: '10px 0', borderTop: first ? 0 : '1px solid #ebedef' }}>
    <div style={{ width: 70, fontWeight: 700, fontSize: 14, lineHeight: '20px' }}>{seg.flight.replace('AA ', 'AA ')}</div>
    <div style={{ flex: 1, fontSize: 14, lineHeight: '20px' }}>
      <b style={{ fontSize: 18 }}>{seg.from}</b> {seg.depart} <span style={{ color: '#627a88' }}>→</span> <b style={{ fontSize: 18 }}>{seg.to}</b> {seg.arrive}
      <div style={{ fontSize: 12, color: '#50657c' }}>{seg.fromCity} to {seg.toCity}</div>
    </div>
  </div>
);

const KnowEmail = () => {
  const [a, b] = TRIP.segments;
  return (
    <div style={{ maxWidth: 600, margin: '0 auto', fontFamily: FONT, color: INK, border: '1px solid #ebedef' }}>
      {/* masthead */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px' }}>
        <img src="/logos/logo-american-short-header.png" alt="American Airlines" style={{ height: 40 }} />
        <div style={{ textAlign: 'right', fontSize: 12, lineHeight: '16px' }}>
          <b>AAdvantage<sup>®</sup> Gold</b><br />
          <span style={{ textDecoration: 'underline' }}>{MAYA.number.slice(0, 3)}****</span>
        </div>
      </div>
      <div style={{ background: BLUE, color: '#fff', padding: '22px 24px 56px' }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 400, fontFamily: FONT }}>Things to know before Austin</h1>
      </div>

      {/* itinerary card, overlapping the banner */}
      <div style={{ margin: '-40px 16px 0', background: '#fff', border: '1px solid #ebedef' }}>
        <div style={{ background: '#e2effe', padding: '8px 24px', fontSize: 14 }}>
          Confirmation code: <b style={{ letterSpacing: 1 }}>{TRIP.locator}</b>
        </div>
        <div style={{ padding: '4px 24px 16px' }}>
          <p style={{ margin: '12px 0 6px', fontSize: 18, fontWeight: 700, color: BLUE }}>{TRIP.date}</p>
          <Leg seg={a} first />
          <Leg seg={b} />
          <div style={{ textAlign: 'right', marginTop: 8 }}>
            <A style={{ display: 'inline-block', background: BLUE, color: '#fff', fontWeight: 700, fontSize: 16, padding: '8px 18px' }}>View your trip</A>
          </div>
        </div>
      </div>

      {/* copy */}
      <div style={{ padding: '24px 24px 0', fontSize: 14, lineHeight: '20px' }}>
        <p style={{ margin: '0 0 12px' }}>Hi {MAYA.firstName},</p>
        <p style={{ margin: '0 0 12px' }}>
          Austin is almost here, and we’re glad to have you on board again. A few things to sort out now will make Friday easy.
        </p>

        <h2 style={{ margin: '24px 0 16px', fontSize: 22, fontFamily: FONT }}>Your Austin checklist</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <Item title="Check in on Thursday.">
            Check-in opens 24 hours before departure, at 7:05 AM on Dec 17. Add your bags, confirm your seats and get your boarding pass in one go.
          </Item>
          <Item title="Bring the right ID.">
            Starting Feb. 1, 2026, if you don’t have a REAL ID, you must complete TSA’s ConfirmID process to fly. <A>Learn more about ID requirements</A>
          </Item>
          <Item title="Leave extra time.">
            It’s a busy holiday week. Plan to be at O’Hare Terminal 3 two hours before departure, by 5:05 AM.
          </Item>
          <Item title="Pack your charger in your carry-on.">
            You can bring up to 2 portable chargers on board, 100Wh each. Keep them with you and visible when in use.
          </Item>
          <Item title="Sort out where you’re staying.">
            You land in Austin at 11:55 AM on Friday. If you haven’t booked a place yet, now is a good time. Hotels booked on aa.com earn Loyalty Points. <A to={LODGING}>Find a stay in Austin</A>
          </Item>
        </ul>
      </div>

      {/* manage trip */}
      <div style={{ margin: '4px 24px 24px', background: '#f3f5f7', borderRadius: 4, padding: 16 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 16, fontFamily: FONT }}>Need to manage your trip?</h2>
        <p style={{ margin: '0 0 12px', fontSize: 14, lineHeight: '20px' }}>Choose your seats, add upgrades and more with your confirmation code.</p>
        <A style={{ fontSize: 14 }}>Manage your American Airlines trip →</A>
      </div>

      {/* carry-on */}
      <div style={{ margin: '0 24px 24px' }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 22, fontFamily: FONT }}>Carry-on bags</h2>
        <div style={{ background: '#f3f5f7', padding: '14px 16px', fontSize: 14, lineHeight: '20px' }}>
          <p style={{ margin: '0 0 12px' }}><b>Personal item:</b> A small purse, briefcase, laptop bag or similar item that must fit under the seat in front of you.</p>
          <p style={{ margin: 0 }}><b>Carry-on:</b> Maximum dimensions must not exceed 22 x 14 x 9 inches (56 x 36 x 23 cm).</p>
        </div>
      </div>

      {/* booking links */}
      <div style={{ display: 'flex', textAlign: 'center', padding: '0 24px 24px' }}>
        {['Book a hotel', 'Book a car', 'Trip insurance', 'Vacations'].map((l) => (
          <div key={l} style={{ flex: 1, fontSize: 11 }}><A to={l === 'Book a hotel' ? LODGING : SITE}>{l} »</A></div>
        ))}
      </div>

      {/* footer */}
      <div style={{ background: '#f3f5f7', padding: '16px 24px', fontSize: 12, lineHeight: '18px', color: '#50657c' }}>
        <p style={{ margin: '0 0 8px' }}>Please do not reply to this email address as it is not monitored. This email was sent to {MAYA.email}.</p>
        <p style={{ margin: 0 }}>© 2026 American Airlines, Inc. All Rights Reserved.</p>
      </div>
    </div>
  );
};

export default KnowEmail;
