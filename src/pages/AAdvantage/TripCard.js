import React from 'react';
import { useMember } from '../../context/MemberContext';
import { TRIP, UPGRADE_OFFER, HOTEL_NIGHTS, HOTEL_LP_PER_DOLLAR, AUSTIN_STAYS, fmt } from './data';
import { Plane, Sparkle, Seat, Bed, Check } from './icons';

export const PLATINUM_PROMPT = 'How do I hit Platinum on this trip?';

// Manage Trip summary. Works fully without the concierge; the concierge only adds focus and paths.
const TripCard = () => {
  const { segments, pageFocus, openConcierge, upgradeSegment, bookHotel, hotelBooked, viewedStay, loyaltyPoints } = useMember();
  const ordDfw = segments.find((s) => s.id === UPGRADE_OFFER.segmentId);
  const stay = viewedStay || AUSTIN_STAYS[0];
  const hotelLp = stay.nightly * HOTEL_NIGHTS * HOTEL_LP_PER_DOLLAR;

  return (
    <section id="trip" aria-labelledby="trip-h" className="border border-[color:var(--aa-line)] rounded-[4px] bg-white overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-4 px-7 pt-6 pb-5">
        <div>
          <p className="text-[1rem] text-[color:var(--aa-muted)]">
            {TRIP.countdown}. Record locator{' '}
            <span className="font-semibold text-[color:var(--aa-ink)] tracking-wide">{TRIP.locator}</span>
          </p>
          <h3 id="trip-h" className="mt-1 text-[1.75rem] font-semibold text-[color:var(--aa-ink)]">{TRIP.title}</h3>
          <p className="text-[1.05rem]">{TRIP.date}</p>
        </div>
        <div className="flex md:flex-col md:items-end gap-3">
          <button type="button" className="aa-btn-solid">Manage trip</button>
          <button type="button" className="aa-link text-[1rem] font-semibold">Check-in opens Thursday</button>
        </div>
      </div>

      <ol className="border-t border-[color:var(--aa-line)]">
        {segments.map((s, i) => (
          <li
            key={s.id}
            className={`aa-seg grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,11rem)] gap-x-5 gap-y-2 px-7 py-5 ${i ? 'border-t border-[color:var(--aa-line)]' : ''} ${pageFocus.highlight === s.id ? 'is-focus' : ''}`}
          >
            <div className="text-[1rem] text-[color:var(--aa-muted)] sm:pt-1">{s.flight}</div>
            <div className="flex items-center gap-4 col-span-2 sm:col-span-1 order-first sm:order-none">
              <div>
                <div className="text-[1.65rem] font-light text-[color:var(--aa-ink)] leading-none">{s.from}</div>
                <div className="text-[0.95rem] mt-1">{s.depart}</div>
              </div>
              <div className="flex-1 flex items-center gap-2 text-[color:var(--aa-muted)] max-w-[10rem]" aria-hidden="true">
                <span className="flex-1 border-t border-dashed border-[#9aa6b1]" />
                <Plane className="w-4 h-4 rotate-90" />
                <span className="flex-1 border-t border-dashed border-[#9aa6b1]" />
              </div>
              <div>
                <div className="text-[1.65rem] font-light text-[color:var(--aa-ink)] leading-none">{s.to}</div>
                <div className="text-[0.95rem] mt-1">{s.arrive}</div>
              </div>
              <span className="sr-only">{s.fromCity} to {s.toCity}, {s.duration}</span>
            </div>
            <div className="text-[1rem] sm:text-right">
              <div className={`font-semibold ${s.upgraded ? 'text-[color:var(--aa-red)]' : 'text-[color:var(--aa-ink)]'}`}>
                {s.upgraded && <Check className="w-4 h-4 inline -mt-0.5 mr-1" />}
                {s.cabin}
              </div>
              <div>Seat {s.seat}</div>
              {!s.upgraded && <div className="text-[0.92rem] text-[color:var(--aa-muted)]">Upgrade list #{s.upgradeList}</div>}
            </div>
          </li>
        ))}
      </ol>

      {/* Agent-driven: the ways this trip closes the status gap. Plain page UI, usable without the panel. */}
      {pageFocus.paths && (
        <div className="aa-paths border-t border-[color:var(--aa-line)] bg-[color:var(--aa-wash)] px-7 py-6">
          <h4 className="text-[1.2rem] font-semibold text-[color:var(--aa-ink)]">Ways this trip gets you to Platinum</h4>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <PathOption
              icon={<Seat className="w-6 h-6" />}
              title={`First on ${ordDfw.flight}, ORD to DFW`}
              lp={UPGRADE_OFFER.lp}
              detail={`$${UPGRADE_OFFER.price}, seat ${UPGRADE_OFFER.seat}, ${ordDfw.firstSeatsLeft} seats left`}
              done={ordDfw.upgraded}
              doneLabel="Upgraded to First"
              cta={`Upgrade for $${UPGRADE_OFFER.price}`}
              onClick={() => upgradeSegment(ordDfw.id, { seat: UPGRADE_OFFER.seat, lp: UPGRADE_OFFER.lp })}
              closes={!ordDfw.upgraded && loyaltyPoints + UPGRADE_OFFER.lp >= 75000}
            />
            <PathOption
              icon={<Bed className="w-6 h-6" />}
              title={`${stay.name}, ${HOTEL_NIGHTS} nights`}
              lp={hotelLp}
              detail={`$${stay.nightly * HOTEL_NIGHTS} total with AAdvantage Hotels℠`}
              done={hotelBooked === stay.id}
              doneLabel="Hotel booked"
              cta="Book hotel"
              onClick={() => bookHotel(stay, hotelLp)}
              closes={hotelBooked !== stay.id && loyaltyPoints + hotelLp >= 75000}
            />
          </div>
        </div>
      )}

      <div className="border-t border-[color:var(--aa-line)] px-7 py-4 flex flex-wrap items-center gap-x-8 gap-y-2">
        <button type="button" className="aa-prompt text-[1.05rem]" onClick={() => openConcierge(PLATINUM_PROMPT)}>
          <Sparkle className="w-5 h-5" />
          {PLATINUM_PROMPT}
        </button>
        <span className="text-[0.95rem] text-[color:var(--aa-muted)]">Bags, seats and trip extras</span>
      </div>
    </section>
  );
};

const PathOption = ({ icon, title, lp, detail, cta, onClick, done, doneLabel, closes }) => (
  <div className="bg-white border border-[color:var(--aa-line)] rounded-[4px] p-5 flex flex-col">
    <div className="flex items-start gap-3">
      <span className="text-[color:var(--aa-navy)] mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p className="font-semibold text-[1.08rem] text-[color:var(--aa-ink)]">{title}</p>
        <p className="text-[0.95rem] text-[color:var(--aa-muted)]">{detail}</p>
      </div>
    </div>
    <p className="mt-3 text-[1.05rem]">
      <span className="font-bold text-[color:var(--aa-red)]">+{fmt(lp)}</span> Loyalty Points
      {closes && <span className="text-[color:var(--aa-ink)]">, enough for Platinum</span>}
    </p>
    <div className="mt-4">
      {done ? (
        <p className="inline-flex items-center gap-1.5 font-semibold text-[#1c6b33]"><Check className="w-5 h-5" />{doneLabel}</p>
      ) : (
        <button type="button" onClick={onClick} className="aa-btn-outline !text-[1rem] !py-2">{cta}</button>
      )}
    </div>
  </div>
);

export default TripCard;
