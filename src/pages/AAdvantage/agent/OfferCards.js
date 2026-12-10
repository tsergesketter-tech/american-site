import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { fmt } from '../data';
import { Plane, Check, Flightsymbol, External } from '../icons';
import CitiCardArt from '../../../components/CitiCardArt/CitiCardArt';

// Upgrade offer styled as a boarding pass: the most characteristic object in an airline's world.
export const UpgradePass = ({ offer, onAccept, accepted }) => {
  const [payWith, setPayWith] = useState(offer.payWith || 'cash');
  const seg = offer.segment;
  const cash = payWith === 'cash';

  return (
    <article className="cg-pass cg-enter" aria-label={`First class upgrade offer, ${seg.flight}`}>
      <div className="cg-pass-top px-5 pt-4 pb-5">
        <div className="flex items-center justify-between text-[0.9rem] text-white/80">
          <span>{seg.flight} · Fri, Dec 4</span>
          <span className="font-semibold text-white">First</span>
        </div>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <div className="cg-code">{seg.from}</div>
            <div className="text-[0.85rem] text-white/75 mt-1">{seg.depart}</div>
          </div>
          <div className="flex-1 mx-4 mb-4 flex items-center gap-2 text-white/60" aria-hidden="true">
            <span className="flex-1 border-t border-dashed border-white/40" />
            <Plane className="w-4 h-4 rotate-90 text-white" />
            <span className="flex-1 border-t border-dashed border-white/40" />
          </div>
          <div className="text-right">
            <div className="cg-code">{seg.to}</div>
            <div className="text-[0.85rem] text-white/75 mt-1">{seg.arrive}</div>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 pb-3 grid grid-cols-3 gap-2 text-[0.85rem]">
        <div>
          <div className="text-[color:var(--aa-muted)]">Seat</div>
          <div className="text-[1.15rem] font-semibold text-[color:var(--aa-ink)]">{seg.seat} → {offer.seat}</div>
        </div>
        <div>
          <div className="text-[color:var(--aa-muted)]">Seats left</div>
          <div className="text-[1.15rem] font-semibold text-[color:var(--aa-ink)]">{offer.seatsLeft}</div>
        </div>
        <div>
          <div className="text-[color:var(--aa-muted)]">Earns</div>
          <div className="text-[1.15rem] font-semibold">
            {cash ? <span className="cg-lp">+{fmt(offer.lp || 3710)} <span className="text-[0.75rem] font-semibold">LP</span></span> : <span className="text-[color:var(--aa-muted)]">0 LP</span>}
          </div>
        </div>
      </div>

      <div className="cg-pass-perf" aria-hidden="true" />

      <div className="px-5 pt-4 pb-5">
        {accepted ? (
          <p className="flex items-center gap-2 font-semibold text-[#1c6b33]"><Check className="w-5 h-5" />You’re in First, seat {offer.seat}</p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="cg-toggle" role="group" aria-label="Pay with">
                <button type="button" aria-pressed={cash} onClick={() => setPayWith('cash')}>${offer.price}</button>
                <button type="button" aria-pressed={!cash} onClick={() => setPayWith('miles')}>{fmt(offer.miles)} miles</button>
              </div>
              <span className="text-[0.85rem] text-[color:var(--aa-muted)]">Per person, one way</span>
            </div>
            <button type="button" className="aa-btn-solid w-full mt-4" onClick={() => onAccept({ ...offer, payWith })}>
              {cash ? `Upgrade for $${offer.price}` : `Upgrade for ${fmt(offer.miles)} miles`}
            </button>
            <p className="mt-2 text-[0.8rem] text-[color:var(--aa-muted)]">Charged to Visa ending 4417. Refundable if your flight changes.</p>
          </>
        )}
      </div>
    </article>
  );
};

export const HotelOffer = ({ offer, onAccept, accepted }) => (
  <article className="cg-offer cg-enter" aria-label={`Hotel offer, ${offer.stay.name}`}>
    <div className="relative h-32">
      <img src={offer.stay.image} alt="" className="w-full h-full object-cover" />
      {offer.fromSignal && (
        <span className="absolute left-3 top-3 bg-white/95 text-[color:var(--aa-ink)] text-[0.8rem] font-semibold px-2 py-0.5 rounded-[3px]">
          You viewed this stay
        </span>
      )}
    </div>
    <div className="p-4">
      <p className="text-[0.85rem] text-[color:var(--aa-muted)]">AAdvantage Hotels℠ · {offer.stay.area}, Austin</p>
      <h4 className="text-[1.1rem] font-semibold text-[color:var(--aa-ink)]">{offer.stay.name}</h4>
      <p className="text-[0.95rem]">{offer.dates} · {offer.nights} nights · ${fmt(offer.total)} total</p>
      <p className="mt-2"><span className="cg-lp">+{fmt(offer.lp)}</span> Loyalty Points</p>
      {accepted ? (
        <p className="mt-3 flex items-center gap-2 font-semibold text-[#1c6b33]"><Check className="w-5 h-5" />Booked for Dec 4</p>
      ) : (
        <button type="button" className="aa-btn-outline w-full justify-center mt-3 !text-[1rem] !py-2" onClick={() => onAccept(offer)}>Book hotel</button>
      )}
    </div>
  </article>
);

const MailIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.5 6.5l8.5 6.5 8.5-6.5" /></svg>
);

// The concierge's main ask is "let me email this to you": the conversation continues in the inbox.
// Applying on citi.com is still there, as the quieter option.
export const CardOffer = ({ offer, onSelect, onEmail, emailed, busy, email }) => (
  <article className="cg-offer cg-enter p-4" aria-label="Credit card offer">
    <span className="aa-tag black text-[0.8rem]">NEW CARDMEMBER OFFER</span>
    <div className="mt-3 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 items-center">
      <CitiCardArt name="Maya Torres" className="w-full rounded-[7px] shadow-[0_10px_18px_-10px_rgba(0,0,0,.6)]" label="Citi AAdvantage Platinum Select card for Maya Torres" />
      <div className="min-w-0">
        <h4 className="text-[1.15rem] leading-snug font-semibold text-[color:var(--aa-ink)]">Earn {fmt(offer.bonusMiles)} bonus miles</h4>
        <p className="text-[0.85rem] text-[color:var(--aa-muted)] mt-1">{offer.product}</p>
      </div>
    </div>
    <ul className="mt-3 space-y-1.5">
      {offer.perks.map((p) => (
        <li key={p} className="flex gap-2 text-[0.92rem]"><Check className="w-4 h-4 mt-0.5 text-[color:var(--aa-link)] flex-shrink-0" />{p}</li>
      ))}
    </ul>
    <p className="mt-3 text-[0.8rem] text-[color:var(--aa-muted)]">After {offer.spend}. {offer.annualFee}. Terms apply.</p>

    {onEmail && (emailed ? (
      <Link to="/inbox" className="aa-btn-outline w-full justify-center mt-4 !text-[1rem] !py-2">
        <Check className="w-5 h-5" />Sent. Open inbox
      </Link>
    ) : (
      <div className="mt-4">
        <button type="button" className="aa-btn-solid w-full justify-center !text-[1rem] !py-2.5" disabled={busy} onClick={onEmail}>
          <MailIcon />Email me this offer
        </button>
        <p className="mt-1.5 text-[0.8rem] text-[color:var(--aa-muted)] text-center">
          With your numbers worked out{email ? `, to ${email}` : ''}. Reply with questions and I’ll answer there.
        </p>
      </div>
    ))}
    <a
      href={offer.applyUrl} target="_blank" rel="noreferrer" onClick={() => onSelect?.(offer)}
      className={onEmail
        ? 'mt-3 flex items-center justify-center gap-1.5 text-[0.92rem] font-semibold text-[color:var(--aa-link)] hover:underline'
        : 'aa-btn-outline w-full justify-center mt-3 !text-[1rem] !py-2'}
    >
      {onEmail ? 'Or apply now at citi.com' : 'See card details'}<External className="w-4 h-4" /><span className="sr-only"> (opens in a new tab)</span>
    </a>
  </article>
);

// Confirmation that the concierge moved the conversation to email.
export const EmailSent = ({ offer }) => (
  <article className="cg-offer cg-enter" aria-label="Email sent">
    <div className="flex items-start gap-3 p-4">
      <span className="w-9 h-9 rounded-full bg-[#eef6fc] text-[color:var(--aa-link)] flex items-center justify-center shrink-0" aria-hidden="true">
        <MailIcon />
      </span>
      <div className="min-w-0">
        <p className="text-[0.8rem] text-[color:var(--aa-muted)]">Email to {offer.to}</p>
        <p className="font-semibold text-[color:var(--aa-ink)] leading-snug">{offer.subject}</p>
        <p className="mt-1 flex items-center gap-1.5 text-[0.85rem] text-[#1c6b33]"><Check className="w-4 h-4" />Delivered</p>
      </div>
    </div>
    <Link to="/inbox" className="block border-t border-[color:var(--aa-line)] px-4 py-2.5 text-[0.92rem] font-semibold text-[color:var(--aa-link)] hover:bg-[#f5f9fd]">
      Open inbox
    </Link>
  </article>
);

export const BenefitsTable = ({ offer }) => (
  <article className="cg-offer cg-enter" aria-label="Platinum compared with Gold">
    <div className="flex items-center gap-3 px-4 py-3 border-b border-[color:var(--aa-line)]">
      <Flightsymbol className="w-8 h-8" tone="#7d8a96" />
      <h4 className="font-semibold text-[color:var(--aa-ink)]">{offer.tier}</h4>
    </div>
    <table className="w-full text-[0.92rem]">
      <thead>
        <tr className="text-left text-[color:var(--aa-muted)]">
          <th className="font-normal px-4 py-2"><span className="sr-only">Benefit</span></th>
          <th className="font-semibold px-2 py-2 text-[color:var(--aa-ink)]">Platinum</th>
          <th className="font-normal px-4 py-2">Gold</th>
        </tr>
      </thead>
      <tbody>
        {offer.rows.map(([label, plat, gold]) => (
          <tr key={label} className="border-t border-[color:var(--aa-line)]">
            <th scope="row" className="text-left font-normal px-4 py-2">{label}</th>
            <td className="px-2 py-2 font-semibold text-[color:var(--aa-ink)]">{plat}</td>
            <td className="px-4 py-2 text-[color:var(--aa-muted)]">{gold}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </article>
);
