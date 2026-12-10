import React from 'react';
import { useMember } from '../../context/MemberContext';
import { TRIP } from './data';
import { Plane, Check } from './icons';
import InlineConcierge from './agent/InlineConcierge';

// Manage Trip summary with the embedded status planner underneath.
const TripCard = () => {
  const { segments, pageFocus } = useMember();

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

      <InlineConcierge />
    </section>
  );
};

export default TripCard;
