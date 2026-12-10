import React from 'react';
import CitiCardArt from '../../components/CitiCardArt/CitiCardArt';
import { CARD_OFFER, CARD_PROFILE, AUSTIN_IMAGE, fmt } from '../AAdvantage/data';
import { math, PLATINUM, QUESTIONS } from './emailAgent';

// AAdvantage co-brand acquisition email, modelled on the production Citi template (650px, #ebeff0 frame,
// navy member band, miles table), personalized for Maya. It's an outbound marketing email that invites
// a reply: the concierge note up top and the "Ask me" links hand off to a real conversation in the thread.

const Sup = ({ children = '®' }) => <sup className="aae-sup">{children}</sup>;
const R = () => <Sup />;

const BENEFITS = [
  { icon: 'bag', title: 'First checked bag free', text: <>On domestic American Airlines itineraries for you and up to 4 companions*††</>, mine: `You paid $${CARD_PROFILE.paidBagTotal} in bag fees this year` },
  { icon: 'fork', title: '2X miles on dining & gas', text: <>Earn 2 miles per $1 at restaurants and gas stations*</> },
  { icon: 'plane', title: '2X miles on American', text: <>Earn 2 miles per $1 on eligible American Airlines purchases*</> },
  { icon: 'board', title: 'Preferred boarding', text: <>Settle in sooner on American Airlines flights*</> },
  { icon: 'globe', title: 'No foreign transaction fees', text: <>On purchases made outside the U.S.†</> },
  { icon: 'tag', title: 'Flight discount', text: <>Earn a $125 American Airlines flight discount after $20,000 in purchases*</> },
];

const Icon = ({ name, className = 'w-8 h-8' }) => {
  const p = { fill: 'none', stroke: '#0078d2', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    fork: <path d="M8 3v8a2 2 0 002 2v8M6 3v5M10 3v5M16 21V3c-2 1-3 4-3 7h3" {...p} />,
    plane: <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" {...p} />,
    bag: <><rect x="5" y="7" width="14" height="13" rx="2" {...p} /><path d="M9 7V4h6v3M9 11v5M15 11v5" {...p} /></>,
    board: <><path d="M4 20h16M7 20V9l5-5 5 5v11" {...p} /><path d="M10 20v-5h4v5" {...p} /></>,
    globe: <><circle cx="12" cy="12" r="9" {...p} /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" {...p} /></>,
    tag: <><path d="M3 12l9-9h7v7l-9 9z" {...p} /><circle cx="15.5" cy="8.5" r="1.3" {...p} /></>,
    reply: <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" fill="#0078d2" />,
  };
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true">{paths[name]}</svg>;
};

const ApplyButton = ({ big, label = 'Apply now' }) => (
  <a href={CARD_OFFER.applyUrl} target="_blank" rel="noreferrer" className={`aae-cta ${big ? 'is-big' : ''}`}>{label}</a>
);

// "Ask me" link: in a real email this is a mailto: reply with the question prefilled.
const Ask = ({ q, onAsk }) => (
  <button type="button" className="aae-ask" onClick={() => onAsk?.(q.text)}>
    <Icon name="reply" className="w-4 h-4" /> {q.label}
  </button>
);

const ConciergeMark = ({ size = 44 }) => (
  <span className="aae-mark" style={{ width: size, height: size }} aria-hidden="true">
    <img src="/irop/aa-logo.png" alt="" />
  </span>
);

const CardOfferEmail = ({ ctx, note, onAsk }) => {
  const m = math(ctx);
  const masked = `${ctx.member.number.slice(0, 3)}****`;
  const name = `${ctx.member.firstName} ${ctx.member.lastName}`;
  const flightPct = (m.flightLp / PLATINUM) * 100;
  return (
    <div className="aae">
      <div className="aae-pre">
        <span>Your numbers inside, plus first checked bag free on domestic American itineraries</span>
        <a href={CARD_OFFER.applyUrl} target="_blank" rel="noreferrer">View on the web</a>
      </div>

      <div className="aae-sheet">
        <div className="aae-logo-row">
          <img src="/logos/logo-american-short-header.png" alt="American Airlines" className="h-[30px] w-auto" />
          <div className="flex items-center gap-4">
            <span className="aae-acct">{ctx.member.firstName} · <b>Gold</b> · {fmt(ctx.awardMiles)} miles</span>
            <img src="/logos/Oneworld_logo.svg.png" alt="oneworld" className="h-9 w-9" />
          </div>
        </div>

        {/* note from the concierge: the conversational hook */}
        <section className="aae-note" aria-label="A note from your AAdvantage Concierge">
          <div className="flex items-center gap-3">
            <ConciergeMark />
            <div>
              <p className="aae-note-kicker">Your AAdvantage<R /> Concierge</p>
              <p className="aae-note-sub">Following up on our chat on aa.com</p>
            </div>
          </div>
          {note.map((p) => <p key={p} className="aae-note-p">{p}</p>)}
          <div className="aae-note-reply">
            <p><b>Questions? Just reply to this email.</b> I’ll answer right here, with your account in front of me.</p>
            <div className="aae-asks">
              {QUESTIONS.map((q) => <Ask key={q.label} q={q} onAsk={onAsk} />)}
            </div>
          </div>
        </section>

        {/* hero */}
        <div className="aae-hero">
          <img src={AUSTIN_IMAGE} alt="" className="aae-hero-img" />
          <div className="aae-hero-shade" />
          <div className="aae-hero-copy">
            <span className="aae-hero-tag">Picked for {ctx.member.firstName}</span>
            <p className="aae-hero-h">Earn {fmt(CARD_OFFER.bonusMiles)}<br />AAdvantage<R /> bonus miles</p>
            <p className="aae-hero-s">After {CARD_OFFER.spendShort} in purchases</p>
            <div className="mt-6"><ApplyButton /></div>
          </div>
          <CitiCardArt name={name} className="aae-hero-card" label={`Citi AAdvantage Platinum Select card for ${name}`} />
        </div>

        <div className="aae-band">
          <span className="aae-band-tier">AADVANTAGE GOLD<R /> MEMBER</span>
          <span className="aae-band-num">{masked}</span>
        </div>

        {/* offer at a glance */}
        <div className="aae-glance">
          <div><b>{fmt(CARD_OFFER.bonusMiles)}</b><span>bonus miles</span></div>
          <div><b>$0</b><span>intro annual fee,<br />then $99</span></div>
          <div><b>1st bag</b><span>checked free on<br />domestic trips</span></div>
        </div>

        <p className="aae-hello">Hello, {ctx.member.firstName}</p>
        <p className="aae-body">
          Earn <b><span className="text-[#009900]">{fmt(CARD_OFFER.bonusMiles)}</span> American Airlines AAdvantage<R /> bonus miles</b> after
          making {CARD_OFFER.spend} of account opening with the Citi<R /> / AAdvantage<R /> Platinum Select<R /> World
          Elite Mastercard<R />.* Plus, enjoy an introductory annual fee of $0 for the first year, then only $99.<Sup>†</Sup>
        </p>
        <p className="aae-body pt-0">Apply today. Offer expires 02/28/2027.</p>

        {/* miles math */}
        <div className="aae-table">
          <div className="aae-tr">
            <span><b>Current AAdvantage<R /> miles</b> <small>as of 12/02/2026</small></span>
            <b className="tabular-nums">{fmt(m.miles)}</b>
          </div>
          <div className="aae-tr is-green is-rule">
            <span><b>AAdvantage<R /> bonus miles</b> <small>after qualifying purchases</small></span>
            <span className="tabular-nums"><span className="aae-plus">+</span> <b>{fmt(CARD_OFFER.bonusMiles)}</b>*</span>
          </div>
          <div className="aae-tr is-total">
            <b>Total AAdvantage<R /> miles</b>
            <b className="tabular-nums">{fmt(m.total)}</b>
          </div>
        </div>

        {/* loyalty points: the part the concierge personalized */}
        <div className="aae-lp">
          <p className="aae-lp-h">Your path to keeping Platinum in 2027</p>
          <p className="aae-lp-s">On this card, every eligible mile you earn is also a Loyalty Point.</p>
          <div className="aae-bar" role="img" aria-label={`${fmt(m.flightLp)} Loyalty Points from flights plus ${fmt(m.gap)} from the card reaches ${fmt(PLATINUM)}`}>
            <span className="is-fly" style={{ width: `${flightPct}%` }} />
            <span className="is-card" style={{ width: `${100 - flightPct}%` }} />
          </div>
          <div className="aae-lp-legend">
            <span><i className="is-fly" /> <b>{fmt(m.flightLp)}</b> from your flights, last 12 months</span>
            <span><i className="is-card" /> <b>+{fmt(m.gap)}</b> from about ${fmt(m.monthly)}/month on the card*</span>
          </div>
          <div className="aae-lp-goal">
            <span>AAdvantage Platinum<R /></span>
            <b>{fmt(PLATINUM)} Loyalty Points</b>
          </div>
        </div>

        <h2 className="aae-h2">Cardholders also enjoy these travel benefits</h2>
        <div className="aae-grid">
          {BENEFITS.map((b) => (
            <div key={b.icon} className={`aae-tile ${b.mine ? 'is-mine' : ''}`}>
              <Icon name={b.icon} />
              <p className="aae-tile-t">{b.title}</p>
              <p>{b.text}</p>
              {b.mine && <span className="aae-mine">{b.mine}</span>}
            </div>
          ))}
        </div>

        <div className="text-center pt-4 pb-9"><ApplyButton big /></div>

        {/* second conversational hook */}
        <section className="aae-talk">
          <ConciergeMark size={52} />
          <div>
            <p className="aae-talk-h">Not sure yet? Let’s talk it through.</p>
            <p>Reply to this email with any question. Your AAdvantage<R /> Concierge reads every reply and answers in this thread, using your AAdvantage<R /> account.</p>
            <div className="aae-asks">
              {QUESTIONS.map((q) => <Ask key={q.label} q={q} onAsk={onAsk} />)}
            </div>
          </div>
        </section>

        <div className="aae-ways">
          <p className="aae-ways-h">Citi<R /> / AAdvantage<R /> credit cards give you two great ways to earn with the AAdvantage<R /> program</p>
          <div className="aae-ways-grid">
            <div className="aae-way">
              <p className="aae-way-t">AAdvantage<R /> Miles</p>
              <p><b>Earn miles from purchases</b></p>
              <p>Redeem for travel on American Airlines, American Eagle<R />, <b>one</b>world<R /> airlines and partner airlines.</p>
              <p>More ways to redeem:<br />•&nbsp; Seat upgrades<br />•&nbsp; Car rentals, hotels and vacations<br />•&nbsp; Admirals Club<R /> access</p>
            </div>
            <div className="aae-way">
              <p className="aae-way-t">Loyalty Points</p>
              <p><b>Earn 1 Loyalty Point for every 1 eligible mile earned from purchases</b></p>
              <p>Reach AAdvantage<R /> status by earning Loyalty Points.</p>
              <p>Elevate your travel experience:<br />•&nbsp; Premium cabin upgrades<br />•&nbsp; Main Cabin Extra seats<br />•&nbsp; Preferred seats<br />•&nbsp; Same-day standby priority</p>
            </div>
          </div>
        </div>

        <div className="aae-yawwf"><span>You are why we fly</span></div>

        <nav className="aae-nav" aria-label="Email footer">
          <span>Reservations</span><i>|</i><span>Redeem Miles</span><i>|</i><span>Deals</span><i>|</i><span>Your Account</span>
        </nav>
        <p className="aae-links">Update Email Preferences &nbsp;|&nbsp; Change Email Address &nbsp;|&nbsp; Unsubscribe &nbsp;|&nbsp; Privacy Policy</p>
      </div>

      <div className="aae-legal">
        <p>This email was sent to <span className="text-[#0078d2]">{ctx.member.email}</span> because you asked your AAdvantage<R /> Concierge for card details on aa.com. Replies go to your AAdvantage<R /> Concierge.</p>
        <p><u>† Important Pricing Information</u></p>
        <p>* Important <span className="text-[#0078d2]">Terms and Conditions</span></p>
        <p><b>Offer Availability</b>: American Airlines AAdvantage<R /> bonus miles are not available if you have received a new account bonus for a Citi<R /> / AAdvantage<R /> Platinum Select<R /> account in the past 48 months. <b>The card offer referenced in this communication is only available to individuals who reside in the United States and its territories, excluding Puerto Rico and U.S. Virgin Islands.</b></p>
        <p>Loyalty Point estimates are illustrative, based on your recent AAdvantage<R /> activity, and are not a guarantee of status.</p>
        <p>†† Within current size and weight limits.</p>
        <p>© 2026 Citibank, N.A. Citi, Citi and Arc Design and other marks used herein are service marks of Citigroup Inc. or its affiliates, used and registered throughout the world. Mastercard, World Elite and the circles design are registered trademarks of Mastercard International Incorporated.</p>
        <p>This email has been sent on behalf of American Airlines. For all inquiries about American Airlines or the AAdvantage<R /> program, visit aa.com/contactaa or contact us in writing at American Airlines, 1 Skyview Dr., Fort Worth, TX 76155-2503.</p>
        <p><b className="text-[#666]">one</b>world<R /> is a registered trademark of <b className="text-[#666]">one</b>world Alliance, LLC. © 2026 American Airlines, Inc. All rights reserved.</p>
        <p className="text-[#9aa5ae]">CITIV6{masked}1226 · Demo content, all member data is fictional.</p>
      </div>
    </div>
  );
};

// Compact link block the concierge drops into its reply when Maya asks for her application link.
export const LinkCard = ({ ctx }) => {
  const name = `${ctx.member.firstName} ${ctx.member.lastName}`;
  return (
    <div className="aae-linkcard">
      <CitiCardArt name={name} className="w-[132px] shrink-0 rounded-[8px] shadow-md" />
      <div className="min-w-0">
        <p className="aae-linkcard-k">Your personal link</p>
        <p className="aae-linkcard-t">Citi<R /> / AAdvantage<R /> Platinum Select<R /></p>
        <p className="aae-linkcard-s">{fmt(CARD_OFFER.bonusMiles)} bonus miles · $0 intro annual fee · about 5 minutes</p>
        <a href={CARD_OFFER.applyUrl} target="_blank" rel="noreferrer" className="aae-cta is-sm">Start my application</a>
      </div>
    </div>
  );
};

export default CardOfferEmail;
