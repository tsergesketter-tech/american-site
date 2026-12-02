import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { fmt } from '../data';
import { Plane, Check, Flightsymbol } from '../icons';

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

export const CardOffer = ({ offer, onSelect }) => (
  <article className="cg-offer cg-enter p-4" aria-label="Credit card offer">
    <span className="aa-tag black text-[0.8rem]">NEW CARDMEMBER OFFER</span>
    <div className="mt-3 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 items-start">
      <div className="cg-card-art p-2 flex flex-col justify-between">
        <span className="text-[0.55rem] tracking-wide opacity-80">AAdvantage®</span>
        <span className="w-5 h-4 rounded-[2px] bg-gradient-to-br from-[#e9d18c] to-[#b8954a]" />
        <span className="text-[0.55rem] italic font-semibold self-end">citi</span>
      </div>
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
    <p className="mt-3 text-[0.8rem] text-[color:var(--aa-muted)]">After spending {offer.spend}. {offer.annualFee}. Terms apply.</p>
    <Link to="/credit-cards/aadvantage-citi" onClick={() => onSelect?.(offer)} className="aa-btn-outline w-full justify-center mt-3 !text-[1rem] !py-2">
      See card details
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
