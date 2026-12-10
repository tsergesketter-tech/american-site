import React, { useState } from 'react';
import { fmt } from '../data';
import { Seat, Check, Flightsymbol, Sparkle } from '../icons';

const presenter = () => new URLSearchParams(window.location.search).has('presenter');

// What Platinum is worth to this member, in dollars, from her own travel pattern.
const VALUE_ROWS = [
  ['Upgrades that clear', 'About 9 more a year on your routes', '$1,080'],
  ['Bonus miles', '60% instead of 40% on about 41,000 base miles', '$165'],
  ['Free Main Cabin Extra', 'At booking, on every flight', '$420'],
  ['oneworld® Sapphire', 'Lounges when you fly internationally', 'Included'],
];

export const ValueCard = () => (
  <article className="cg-card cg-enter" aria-label="What Platinum is worth to you">
    <div className="cg-card-head">
      <Flightsymbol className="w-8 h-8" tone="#7d8a96" />
      <div>
        <p className="font-semibold text-[color:var(--aa-ink)] leading-tight">AAdvantage Platinum®, for you</p>
        <p className="text-[0.82rem] text-[color:var(--aa-muted)]">Based on 23 flights in the last 12 months</p>
      </div>
    </div>
    <dl>
      {VALUE_ROWS.map(([k, d, v]) => (
        <div key={k} className="cg-vrow">
          <dt>
            <span className="block font-semibold text-[color:var(--aa-ink)]">{k}</span>
            <span className="block text-[0.85rem] text-[color:var(--aa-muted)]">{d}</span>
          </dt>
          <dd className="tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
    <div className="cg-vtotal">
      <span>Estimated value a year</span>
      <span className="tabular-nums">about $1,665</span>
    </div>
  </article>
);

const ItemIcon = ({ item }) => (item.stay
  ? <img src={item.stay.image} alt="" className="cg-thumb" />
  : <span className="cg-ico"><Seat className="w-5 h-5" /></span>);

export const PathsCard = ({ offer, onChoose, chosen, disabled }) => {
  const [showWhy, setShowWhy] = useState(false);
  return (
    <div className="space-y-3 cg-enter">
      {offer.options.map((o) => (
        <article key={o.id} className={`cg-card cg-path ${o.recommended ? 'is-rec' : ''} ${chosen === o.id ? 'is-chosen' : ''}`}>
          {o.recommended && <p className="cg-rec"><Sparkle className="w-4 h-4" />Recommended for your trip</p>}
          <div className="px-4 pt-3 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-semibold text-[1.05rem] text-[color:var(--aa-ink)] leading-snug">{o.title}</h4>
                <p className="text-[0.85rem] text-[color:var(--aa-muted)]">{o.note}</p>
              </div>
              <p className="text-right shrink-0">
                <span className="block text-[1.15rem] font-semibold text-[color:var(--aa-ink)] tabular-nums">${fmt(o.price)}</span>
                <span className="block text-[0.78rem] text-[color:var(--aa-muted)]">total</span>
              </p>
            </div>
            {o.items.length > 1 && (
              <ul className="mt-3 space-y-2">
                {o.items.map((i) => (
                  <li key={i.key} className="flex items-center gap-3 text-[0.9rem]">
                    <ItemIcon item={i} />
                    <span className="min-w-0 flex-1 leading-snug">{i.title}<span className="block text-[0.8rem] text-[color:var(--aa-muted)]">{i.detail}</span></span>
                    <span className="tabular-nums text-[color:var(--aa-ink)]">${fmt(i.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[0.92rem]">
                <span className="cg-lp">+{fmt(o.lp)}</span> Loyalty Points
                {o.reaches && <span className="cg-reach"><Check className="w-3.5 h-3.5" />Platinum</span>}
              </p>
              {chosen === o.id
                ? <span className="text-[0.9rem] font-semibold text-[#1c6b33] flex items-center gap-1"><Check className="w-4 h-4" />Selected</span>
                : <button type="button" disabled={disabled} className={`${o.recommended ? 'aa-btn-solid' : 'aa-btn-outline'} !text-[0.95rem] !py-1.5 !px-4`} onClick={() => onChoose(o)}>Choose</button>}
            </div>
            {presenter() && <p className="cg-margin">Presenter: est. contribution margin ${fmt(o.margin)}</p>}
          </div>
        </article>
      ))}
      <div>
        <button type="button" className="aa-link text-[0.88rem] font-semibold" aria-expanded={showWhy} onClick={() => setShowWhy((v) => !v)}>
          {showWhy ? 'Hide' : 'Why'} these offers
        </button>
        {showWhy && (
          <ul className="mt-2 space-y-1 text-[0.85rem] text-[color:var(--aa-muted)]">
            {offer.why.map((w) => <li key={w} className="flex gap-2"><Check className="w-3.5 h-3.5 mt-1 shrink-0 text-[color:var(--aa-link)]" />{w}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
};

export const CheckoutCard = ({ offer, onPay, onCancel, state, loyaltyPoints }) => {
  const { option } = offer;
  const [items, setItems] = useState(option.items);
  const total = items.reduce((n, i) => n + i.price, 0);
  const lp = items.reduce((n, i) => n + i.lp, 0);
  const busy = state === 'paying';
  const paid = state === 'paid';
  return (
    <article className="cg-card cg-enter" aria-label="Checkout">
      <div className="cg-card-head justify-between">
        <p className="font-semibold text-[color:var(--aa-ink)]">Checkout</p>
        <p className="text-[0.82rem] text-[color:var(--aa-muted)]">Trip KXPQ7M</p>
      </div>
      <ul>
        {items.map((i) => (
          <li key={i.key} className="cg-line">
            <ItemIcon item={i} />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block font-semibold text-[color:var(--aa-ink)] text-[0.95rem]">{i.title}</span>
              <span className="block text-[0.8rem] text-[color:var(--aa-muted)]">{i.detail}</span>
              {!paid && items.length > 1 && (
                <button type="button" disabled={busy} className="aa-link text-[0.8rem]" onClick={() => setItems((xs) => xs.filter((x) => x.key !== i.key))}>Remove</button>
              )}
            </span>
            <span className="tabular-nums text-[color:var(--aa-ink)]">${fmt(i.price)}</span>
          </li>
        ))}
      </ul>
      <div className="px-4 py-3 space-y-1.5 text-[0.9rem] border-t border-[color:var(--aa-line)]">
        <p className="flex justify-between"><span>Taxes and fees</span><span className="tabular-nums">Included</span></p>
        <p className="flex justify-between text-[1.05rem] font-semibold text-[color:var(--aa-ink)]"><span>Total</span><span className="tabular-nums">${fmt(total)}.00</span></p>
        <p className="flex justify-between"><span>You earn</span><span><span className="cg-lp">+{fmt(lp)}</span> LP, {fmt((offer.baseLp ?? loyaltyPoints) + lp)} total</span></p>
      </div>
      <div className="px-4 pb-4">
        <div className="cg-pay">
          <span className="cg-visa" aria-hidden="true">VISA</span>
          <span className="flex-1 text-[0.92rem]">Visa ending 4417<span className="block text-[0.78rem] text-[color:var(--aa-muted)]">Maya Torres, exp 08/29</span></span>
          <Check className="w-5 h-5 text-[#1c6b33]" />
        </div>
        {paid ? (
          <p className="mt-3 flex items-center gap-2 font-semibold text-[#1c6b33]"><Check className="w-5 h-5" />Paid ${fmt(total)}.00</p>
        ) : (
          <>
            <button type="button" className="aa-btn-solid w-full justify-center mt-3" disabled={busy || !items.length} onClick={() => onPay(items)}>
              {busy ? <><span className="sp-spin" aria-hidden="true" />Paying</> : `Pay $${fmt(total)}.00`}
            </button>
            {!busy && <button type="button" className="aa-link text-[0.88rem] font-semibold mt-2" onClick={onCancel}>Back to offers</button>}
            <p className="mt-2 text-[0.78rem] text-[color:var(--aa-muted)]">Upgrade is refundable if your flight changes. Hotel cancels free until Dec 17, 6 PM CT.</p>
          </>
        )}
      </div>
    </article>
  );
};

export const ReceiptCard = ({ offer }) => (
  <article className="cg-card cg-enter" aria-label="Receipt">
    <div className="cg-plat">
      <Flightsymbol className="w-10 h-10" tone="#c9d1d8" />
      <div>
        <p className="text-[0.8rem] opacity-80">Projected status after Dec 18</p>
        <p className="text-[1.15rem] font-semibold">AAdvantage Platinum®</p>
        <p className="text-[0.82rem] opacity-80 tabular-nums">{fmt(offer.lpAfter)} of 75,000 Loyalty Points</p>
      </div>
    </div>
    <ul className="px-4 py-3 space-y-2 text-[0.9rem]">
      {offer.items.map((i) => (
        <li key={i.key} className="flex items-start gap-2">
          <Check className="w-4 h-4 mt-0.5 text-[#1c6b33] shrink-0" />
          <span>{i.key === 'hotel' ? `${i.stay.name}, Dec 18 – Dec 20. Confirmation HX7Q2L` : `First, seat 3A on AA 2245. Ticket stays on KXPQ7M`}</span>
        </li>
      ))}
      <li className="flex items-start gap-2 text-[color:var(--aa-muted)]">
        <Check className="w-4 h-4 mt-0.5 shrink-0" />Receipt sent to m•••••@example.com
      </li>
    </ul>
  </article>
);


