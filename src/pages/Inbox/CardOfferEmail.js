import React from 'react';
import CitiCardArt from '../../components/CitiCardArt/CitiCardArt';
import { CARD_OFFER, AUSTIN_IMAGE, fmt } from '../AAdvantage/data';
import { math, PLATINUM } from './emailAgent';

// AAdvantage co-brand acquisition email, modelled on the production Citi template (650px, table-like
// rhythm, #ebeff0 frame), personalized for Maya and carrying a note from the concierge.

const Sup = ({ children = '®' }) => <sup className="aae-sup">{children}</sup>;
const R = () => <Sup />;

const BENEFITS = [
  { icon: 'fork', text: <>Earn 2 miles for every $1 spent at restaurants and gas stations*</> },
  { icon: 'plane', text: <>Earn 2 miles for every $1 spent on eligible American Airlines purchases*</> },
  { icon: 'bag', text: <>First checked bag free on American Airlines domestic itineraries*††</>, mine: 'Covers the $99 fee on your Austin trips' },
  { icon: 'board', text: <>Preferred boarding on American Airlines flights*</> },
  { icon: 'globe', text: <>No foreign transaction fees†</> },
  { icon: 'tag', text: <>American Airlines flight discount opportunity*</> },
];

const Icon = ({ name }) => {
  const p = { fill: 'none', stroke: '#0078d2', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    fork: <><path d="M8 3v8a2 2 0 002 2v8M6 3v5M10 3v5M16 21V3c-2 1-3 4-3 7h3" {...p} /></>,
    plane: <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" {...p} />,
    bag: <><rect x="5" y="7" width="14" height="13" rx="2" {...p} /><path d="M9 7V4h6v3M9 11v5M15 11v5" {...p} /></>,
    board: <><path d="M4 20h16M7 20V9l5-5 5 5v11" {...p} /><path d="M10 20v-5h4v5" {...p} /></>,
    globe: <><circle cx="12" cy="12" r="9" {...p} /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" {...p} /></>,
    tag: <><path d="M3 12l9-9h7v7l-9 9z" {...p} /><circle cx="15.5" cy="8.5" r="1.3" {...p} /></>,
  };
  return <svg viewBox="0 0 24 24" className="w-9 h-9" aria-hidden="true">{paths[name]}</svg>;
};

const ApplyButton = ({ big }) => (
  <a href={CARD_OFFER.applyUrl} target="_blank" rel="noreferrer" className={`aae-cta ${big ? 'is-big' : ''}`}>Apply now</a>
);

const CardOfferEmail = ({ ctx, note }) => {
  const m = math(ctx);
  const masked = `${ctx.member.number.slice(0, 3)}****`;
  return (
    <div className="aae">
      {/* preheader */}
      <div className="aae-pre">
        <span>Your personal link, plus first checked bag free on American Airlines domestic itineraries</span>
        <a href={CARD_OFFER.applyUrl} target="_blank" rel="noreferrer">View on the web</a>
      </div>

      <div className="aae-sheet">
        <div className="aae-logo-row">
          <img src="/logos/logo-american-short-header.png" alt="American Airlines" className="h-[34px] w-auto" />
          <img src="/logos/Oneworld_logo.svg.png" alt="oneworld" className="h-10 w-10" />
        </div>

        {/* note from the concierge */}
        <section className="aae-note" aria-label="A note from your AAdvantage Concierge">
          <div className="flex items-center gap-3">
            <span className="aae-note-avatar" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></svg>
            </span>
            <div>
              <p className="aae-note-kicker">A note from your AAdvantage<R /> Concierge</p>
              <p className="aae-note-sub">Following up on our conversation on aa.com and by email</p>
            </div>
          </div>
          {note.map((p) => <p key={p} className="aae-note-p">{p}</p>)}
        </section>

        {/* hero */}
        <div className="aae-hero">
          <img src={AUSTIN_IMAGE} alt="" className="aae-hero-img" />
          <div className="aae-hero-shade" />
          <div className="aae-hero-copy">
            <p className="aae-hero-h">Earn {fmt(CARD_OFFER.bonusMiles)} AAdvantage<R /><br />bonus miles</p>
            <p className="aae-hero-s">After qualifying purchases</p>
          </div>
          <CitiCardArt name={`${ctx.member.firstName} ${ctx.member.lastName}`} className="aae-hero-card" label={`Citi AAdvantage Platinum Select card for ${ctx.member.firstName} ${ctx.member.lastName}`} />
          <div className="aae-hero-btn"><ApplyButton /></div>
        </div>

        {/* member band */}
        <div className="aae-band">
          <span className="aae-band-tier">AADVANTAGE GOLD<R /> MEMBER</span>
          <svg viewBox="0 0 30 34" className="w-6 h-7" aria-hidden="true">
            <path d="M0 0 L10 0 L22 20 L16 22 Z" fill="#fff" />
            <path d="M14 23 L24 21 L30 32 L22 33 Z" fill="#fff" opacity=".85" />
          </svg>
          <span className="aae-band-num">{masked}</span>
        </div>

        <p className="aae-hello">Hello, {ctx.member.firstName}</p>

        <p className="aae-body">
          Earn <b><span className="text-[#009900]">{fmt(CARD_OFFER.bonusMiles)}</span> American Airlines AAdvantage<R /> bonus miles</b> after
          making {CARD_OFFER.spend} of account opening with the Citi<R /> / AAdvantage<R /> Platinum Select<R /> World
          Elite Mastercard<R />.* Plus, enjoy an introductory annual fee of $0 for the first year, then only $99.<Sup>†*</Sup>
          <br /><br />
          Apply today. Offer expires 02/28/2027.
        </p>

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
          <div className="aae-tr">
            <b>Total AAdvantage<R /> miles</b>
            <b className="tabular-nums">{fmt(m.total)}</b>
          </div>
        </div>

        {/* loyalty points math: the part the concierge personalized */}
        <div className="aae-table is-lp">
          <p className="aae-lp-h">Your road to keeping Platinum in 2027</p>
          <div className="aae-tr">
            <span><b>Loyalty Points from flights</b> <small>your last 12 months</small></span>
            <b className="tabular-nums">{fmt(m.flightLp)}</b>
          </div>
          <div className="aae-tr is-green is-rule">
            <span><b>Loyalty Points from the card</b> <small>about ${fmt(m.monthly)}/month in purchases</small></span>
            <span className="tabular-nums"><span className="aae-plus">+</span> <b>{fmt(m.gap)}</b>*</span>
          </div>
          <div className="aae-tr">
            <b>AAdvantage Platinum<R /></b>
            <b className="tabular-nums">{fmt(PLATINUM)}</b>
          </div>
        </div>

        <h2 className="aae-h2">Cardholders also enjoy these incredible travel benefits:</h2>
        <div className="aae-grid">
          {BENEFITS.map((b) => (
            <div key={b.icon} className="aae-tile">
              <Icon name={b.icon} />
              <p>{b.text}</p>
              {b.mine && <span className="aae-mine">{b.mine}</span>}
            </div>
          ))}
        </div>

        <div className="text-center py-8"><ApplyButton big /></div>

        {/* two ways to earn */}
        <div className="aae-ways">
          <p className="aae-ways-h">Citi<R /> / AAdvantage<R /> credit cards give you two great ways to earn with the AAdvantage<R /> program:</p>
          <div className="aae-ways-grid">
            <div className="aae-way">
              <p className="aae-way-t">AAdvantage<R /> Miles</p>
              <p><b>Earn miles from purchases</b></p>
              <p>Miles can be redeemed for travel on American Airlines, American Eagle<R />, <b>one</b>world<R /> airlines and partner airlines.</p>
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

        <div className="aae-yawwf">
          <span>You are why we fly</span>
        </div>

        <nav className="aae-nav" aria-label="Email footer">
          <span>Reservations</span><i>|</i><span>Redeem Miles</span><i>|</i><span>Deals</span><i>|</i><span>Your Account</span>
        </nav>
        <p className="aae-links">Update Email Preferences &nbsp;|&nbsp; Change Email Address &nbsp;|&nbsp; Unsubscribe &nbsp;|&nbsp; Privacy Policy</p>
      </div>

      <div className="aae-legal">
        <p>This email was sent to <span className="text-[#0078d2]">{ctx.member.email}</span> because you asked your AAdvantage<R /> Concierge for card details on aa.com.</p>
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

export default CardOfferEmail;
